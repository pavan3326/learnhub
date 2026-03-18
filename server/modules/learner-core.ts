import type { Express, Request, Response } from "express";
import path from "path";
import { storage } from "../storage";
import { db } from "../db";
import { sql, eq, and, desc, asc, inArray, gte, count } from "drizzle-orm";
import { cmsLearningPaths, users, activityEvents, cmsProductEnrollments, assessmentAttempts, cmsProductTopics, cmsUnitProgress, cmsModuleUnits, cmsProductModules, issuedCertifications, cmsPathProgress } from "@shared/schema";
import { createNotificationWithEmail, getWeekNumber } from "../helpers";
import { logAudit, logActivity } from "../audit";
import { emailService } from "../email-service";

async function enrichWithThumbnails(products: any[]) {
  const assetIds = products.map(p => p.thumbnailAssetId).filter(Boolean);
  const assetMap = await storage.getCMSAssetsByIds(assetIds);
  return products.map(p => ({
    ...p,
    thumbnailUrl: p.thumbnailAssetId ? (assetMap.get(p.thumbnailAssetId)?.url || null) : null,
  }));
}

export function registerLearnerCoreRoutes(app: Express) {

  // =============================================
  // Aggregated Dashboard Summary — reduces initial API calls
  // =============================================
  app.get("/api/learner/dashboard-summary", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) return res.status(401).json({ error: "Not authenticated" });

      // Run critical above-fold queries in parallel
      const [enrollments, profile, points] = await Promise.all([
        storage.getUserProductsWithProgress(userId).catch(() => []),
        storage.getUser(userId).catch(() => null),
        storage.getUserPoints(userId).catch(() => ({
          totalPoints: 0, level: 1, currentStreak: 0, longestStreak: 0,
          coursesCompleted: 0, lessonsCompleted: 0, badgesEarned: 0, totalTimeSpentMins: 0,
        })),
      ]);

      // Enrich enrollments with thumbnails
      const enriched = await enrichWithThumbnails(enrollments as any[]);

      // Set cache headers for 30 seconds
      res.set("Cache-Control", "private, max-age=30");
      res.json({
        enrollments: enriched,
        profile: profile ? {
          id: profile.id,
          username: profile.username,
          firstName: profile.firstName,
          lastName: profile.lastName,
          email: profile.email,
          role: profile.role,
          avatarUrl: (profile as any).avatarUrl || null,
        } : null,
        points: points || { totalPoints: 0, level: 1, currentStreak: 0 },
      });
    } catch (error) {
      console.error("Dashboard summary error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Learner routes
  app.get("/api/learner/stats", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        const users = await storage.getUsers();
        const learner = users.find(u => u.role === "learner");
        if (learner) {
          const stats = await storage.getLearnerStats(learner.id);
          return res.json(stats);
        }
      }
      const stats = await storage.getLearnerStats(userId);
      res.json(stats);
    } catch (error) {
      console.error("Stats error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.get("/api/learner/courses", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      let targetUserId = userId;
      
      if (!targetUserId) {
        const users = await storage.getUsers();
        const learner = users.find(u => u.role === "learner");
        if (learner) targetUserId = learner.id;
      }
      
      if (!targetUserId) {
        return res.json([]);
      }
      
      const courses = await storage.getCoursesWithProgress(targetUserId);
      res.json(courses);
    } catch (error) {
      console.error("Courses error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.get("/api/learner/last-accessed", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      let targetUserId = userId;
      
      if (!targetUserId) {
        const users = await storage.getUsers();
        const learner = users.find(u => u.role === "learner");
        if (learner) targetUserId = learner.id;
      }
      
      if (!targetUserId) {
        return res.json(null);
      }
      
      const courses = await storage.getCoursesWithProgress(targetUserId);
      const lastAccessed = courses
        .filter(c => c.lastAccessedAt && c.status !== "completed")
        .sort((a, b) => {
          const aDate = a.lastAccessedAt ? new Date(a.lastAccessedAt).getTime() : 0;
          const bDate = b.lastAccessedAt ? new Date(b.lastAccessedAt).getTime() : 0;
          return bDate - aDate;
        })[0];
      
      res.json(lastAccessed || null);
    } catch (error) {
      console.error("Last accessed error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.get("/api/learner/history", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      let targetUserId = userId;
      
      if (!targetUserId) {
        const users = await storage.getUsers();
        const learner = users.find(u => u.role === "learner");
        if (learner) targetUserId = learner.id;
      }
      
      if (!targetUserId) {
        return res.json({ products: [], paths: [] });
      }
      
      // ── Products with enriched data ──
      const productsWithProgress = await storage.getUserProductsWithProgress(targetUserId);
      const enrichedProducts = await enrichWithThumbnails(productsWithProgress);

      // Batch-fetch time spent per product: sum cmsUnitProgress.timeSpentSecs for units in each product
      const allUnitProgress = await storage.getUserUnitProgress(targetUserId);
      const unitTimeMap = new Map<string, number>();
      for (const up of allUnitProgress) {
        unitTimeMap.set(up.unitId, (up as any).timeSpentSecs || 0);
      }

      // Build product → units mapping
      const productIds = enrichedProducts.map((p: any) => p.productId);
      const allProdModLinks = productIds.length > 0
        ? await db.select().from(cmsProductModules).where(inArray(cmsProductModules.productId, productIds))
        : [];
      const allModuleIds = Array.from(new Set(allProdModLinks.map(l => l.moduleId)));
      const allModUnitLinks = allModuleIds.length > 0
        ? await db.select().from(cmsModuleUnits).where(inArray(cmsModuleUnits.moduleId, allModuleIds))
        : [];

      // Index by module → units
      const unitsByModule = new Map<string, string[]>();
      for (const mu of allModUnitLinks) {
        const arr = unitsByModule.get(mu.moduleId) || [];
        arr.push(mu.unitId);
        unitsByModule.set(mu.moduleId, arr);
      }
      // Index by product → unit ids
      const unitsByProduct = new Map<string, string[]>();
      for (const pm of allProdModLinks) {
        const moduleUnits = unitsByModule.get(pm.moduleId) || [];
        const existing = unitsByProduct.get(pm.productId) || [];
        unitsByProduct.set(pm.productId, [...existing, ...moduleUnits]);
      }

      // Certificates per user
      const certs = await storage.getIssuedCertifications(targetUserId);
      const certProductIds = new Set<string>();
      // Certifications are per cert not per product, so just count total
      const totalCerts = certs.length;

      // Build final enriched products
      const products = enrichedProducts
        .filter((e: any) => e.enrollmentStatus === "completed" || e.lastAccessedAt)
        .map((e: any) => {
          const prodUnits = unitsByProduct.get(e.productId) || [];
          const timeSpentSecs = prodUnits.reduce((sum, uid) => sum + (unitTimeMap.get(uid) || 0), 0);
          return {
            ...e,
            status: e.enrollmentStatus,
            progress: e.progress || 0,
            timeSpentSecs,
          };
        });

      // ── Learning Paths with progress ──
      const pathProgressList = await storage.getUserPathProgress(targetUserId);
      const allPaths = await storage.getCMSLearningPaths();
      const pathMap = new Map(allPaths.map((p: any) => [p.pathId, p]));
      const paths = pathProgressList
        .filter((pp: any) => pathMap.has(pp.pathId))
        .map((pp: any) => {
          const path = pathMap.get(pp.pathId)!;
          return {
            pathId: pp.pathId,
            title: (path as any).title,
            description: (path as any).description,
            difficulty: (path as any).difficulty,
            status: pp.status,
            unitsCompleted: pp.unitsCompleted,
            totalUnits: pp.totalUnits,
            progressPercent: pp.progressPercent,
            startedAt: pp.startedAt,
            completedAt: pp.completedAt,
            lastAccessedAt: pp.lastAccessedAt,
          };
        });

      res.json({ products, paths, totalCerts });
    } catch (error) {
      console.error("History error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Course routes
  app.get("/api/courses/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const userId = req.headers["x-user-id"] as string;
      let targetUserId = userId;
      
      if (!targetUserId) {
        const users = await storage.getUsers();
        const learner = users.find(u => u.role === "learner");
        if (learner) targetUserId = learner.id;
      }
      
      if (!targetUserId) {
        const course = await storage.getCourse(id);
        return res.json(course);
      }
      
      const course = await storage.getCourseWithProgress(id, targetUserId);
      if (!course) {
        return res.status(404).json({ error: "Course not found" });
      }
      res.json(course);
    } catch (error) {
      console.error("Course error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.get("/api/catalog", async (req, res) => {
    try {
      const courses = await storage.getPublishedCourses();
      res.json(courses);
    } catch (error) {
      console.error("Catalog error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.get("/api/catalog/trending", async (req, res) => {
    try {
      const trendingCourses = await storage.getTrendingCourses(8);
      res.json(trendingCourses);
    } catch (error) {
      console.error("Trending courses error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/enrollments", async (req, res) => {
    try {
      const { courseId } = req.body;
      let userId = req.headers["x-user-id"] as string;
      
      if (!userId) {
        const users = await storage.getUsers();
        const learner = users.find(u => u.role === "learner");
        if (learner) userId = learner.id;
      }
      
      if (!userId) {
        return res.status(401).json({ error: "Unauthorized" });
      }

      if (!courseId) {
        return res.status(400).json({ error: "Course ID is required" });
      }

      const existingEnrollments = await storage.getEnrollmentsByUser(userId);
      if (existingEnrollments.some(e => e.courseId === courseId)) {
        return res.status(400).json({ error: "Already enrolled in this course" });
      }

      const dueDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
      const enrollment = await storage.createEnrollment({
        userId,
        courseId,
        enrolledAt: new Date(),
        dueDate: dueDate.toISOString().split('T')[0],
      });

      logAudit({ req, userId, action: "create_enrollment", entityType: "enrollment", entityId: enrollment.id?.toString(), details: { courseId } });
      const course = await storage.getCourse(courseId);
      logActivity({ userId, eventType: "enroll_course", entityType: "course", entityId: courseId, entityName: course?.title || courseId });
      res.status(201).json(enrollment);
    } catch (error) {
      console.error("Enrollment error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.get("/api/enrollments/check/:courseId", async (req, res) => {
    try {
      const { courseId } = req.params;
      let userId = req.headers["x-user-id"] as string;
      
      if (!userId) {
        const users = await storage.getUsers();
        const learner = users.find(u => u.role === "learner");
        if (learner) userId = learner.id;
      }
      
      if (!userId) {
        return res.json({ enrolled: false });
      }

      const enrollments = await storage.getEnrollmentsByUser(userId);
      const isEnrolled = enrollments.some(e => e.courseId === courseId);
      res.json({ enrolled: isEnrolled });
    } catch (error) {
      console.error("Check enrollment error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Lesson routes
  app.get("/api/lessons/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const lesson = await storage.getLesson(id);
      
      if (!lesson) {
        return res.status(404).json({ error: "Lesson not found" });
      }

      const modules = Array.from((await storage.getCourses()))
        .map(async (course) => {
          const courseModules = await storage.getModulesByCourse(course.id);
          return courseModules.map(m => ({ ...m, courseId: course.id, courseTitle: course.title }));
        });

      const allModules = (await Promise.all(modules)).flat();
      const module = allModules.find(m => m.id === lesson.moduleId);
      
      if (!module) {
        return res.json({ ...lesson, courseId: "", courseTitle: "", moduleTitle: "" });
      }

      const moduleLessons = await storage.getLessonsByModule(lesson.moduleId);
      const lessonIndex = moduleLessons.findIndex(l => l.id === id);
      
      const prevLessonId = lessonIndex > 0 ? moduleLessons[lessonIndex - 1].id : undefined;
      const nextLessonId = lessonIndex < moduleLessons.length - 1 ? moduleLessons[lessonIndex + 1].id : undefined;

      const userId = req.headers["x-user-id"] as string;
      let status: "not_started" | "in_progress" | "completed" = "not_started";
      
      if (userId) {
        const progress = await storage.getLessonProgress(userId, id);
        status = progress?.status as any || "not_started";
      } else {
        const users = await storage.getUsers();
        const learner = users.find(u => u.role === "learner");
        if (learner) {
          const progress = await storage.getLessonProgress(learner.id, id);
          status = progress?.status as any || "not_started";
        }
      }

      res.json({
        ...lesson,
        courseId: module.courseId,
        courseTitle: module.courseTitle,
        moduleTitle: module.title,
        prevLessonId,
        nextLessonId,
        status,
      });
    } catch (error) {
      console.error("Lesson error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/lessons/:id/complete", async (req, res) => {
    try {
      const { id } = req.params;
      let userId = req.headers["x-user-id"] as string;
      
      if (!userId) {
        const users = await storage.getUsers();
        const learner = users.find(u => u.role === "learner");
        if (learner) userId = learner.id;
      }
      
      if (!userId) {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const progress = await storage.updateLessonProgress(userId, id, {
        status: "completed",
        completedAt: new Date(),
      });

      res.json(progress);
    } catch (error) {
      console.error("Complete lesson error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Get all published CMS products for catalog
  app.get("/api/learner/cms-products", async (req, res) => {
    try {
      const products = await storage.getPublishedCMSProducts();
      res.json(await enrichWithThumbnails(products));
    } catch (error) {
      console.error("Published CMS products error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // New Arrivals — recently published products and learning paths (last 30 days)
  app.get("/api/learner/new-arrivals", async (req, res) => {
    try {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      // Recently published products
      const products = await storage.getPublishedCMSProducts();
      const recentProducts = products
        .filter((p: any) => p.publishedAt && new Date(p.publishedAt) >= thirtyDaysAgo)
        .slice(0, 6);
      const enrichedProducts = await enrichWithThumbnails(recentProducts);

      // Recently published learning paths
      const allPaths = await db.select().from(cmsLearningPaths)
        .where(eq(cmsLearningPaths.status, "published"))
        .orderBy(desc(cmsLearningPaths.publishedAt));
      const recentPaths = allPaths
        .filter((p: any) => p.publishedAt && new Date(p.publishedAt) >= thirtyDaysAgo)
        .slice(0, 4);

      // Merge into a single timeline sorted by publishedAt
      const arrivals = [
        ...enrichedProducts.map((p: any) => ({
          id: p.productId,
          type: "product" as const,
          title: p.title,
          description: p.shortDescription,
          thumbnailUrl: p.thumbnailUrl,
          difficulty: p.difficulty,
          estimatedDurationMins: p.estimatedDurationMins,
          publishedAt: p.publishedAt,
          link: `/catalog`,
        })),
        ...recentPaths.map((p: any) => ({
          id: p.pathId,
          type: "path" as const,
          title: p.title,
          description: p.description,
          thumbnailUrl: null,
          difficulty: p.difficulty,
          estimatedDurationMins: p.estimatedDurationMins,
          publishedAt: p.publishedAt,
          link: `/paths`,
        })),
      ].sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())
       .slice(0, 8);

      res.json(arrivals);
    } catch (error) {
      console.error("New arrivals error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Smart Recommended products (Feature #4) - multi-signal scoring
  app.get("/api/learner/recommended-products", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "Authentication required" });
      }
      
      const allProducts = await storage.getPublishedCMSProducts();
      const enrollments = await storage.getCMSProductEnrollments(userId);
      const enrolledIds = new Set(enrollments.map((e: any) => e.productId));
      
      const unenrolled = allProducts.filter((p: any) => !enrolledIds.has(p.productId));

      // Get learner profile for personalized scoring
      const profile = await storage.getLearnerProfile(userId);
      
      // Get topics user has completed (via enrolled product topics)
      const completedProductIds = enrollments
        .filter((e: any) => e.status === "completed")
        .map((e: any) => e.productId);

      let completedTopicIds = new Set<string>();
      if (completedProductIds.length > 0) {
        const completedTopics = await db.select({ topicId: cmsProductTopics.topicId })
          .from(cmsProductTopics)
          .where(inArray(cmsProductTopics.productId, completedProductIds));
        completedTopicIds = new Set(completedTopics.map(t => t.topicId));
      }

      // Score each product
      const scored = await Promise.all(unenrolled.map(async (product: any) => {
        let score = 0;

        // Signal 1: Difficulty match to experience level
        if (profile?.experienceLevel) {
          const difficultyMap: Record<string, string[]> = {
            beginner: ["beginner"],
            intermediate: ["beginner", "intermediate"],
            advanced: ["intermediate", "advanced"],
          };
          const preferred = difficultyMap[profile.experienceLevel] || [];
          if (preferred.includes(product.difficulty || "beginner")) score += 30;
          else score += 10;
        }

        // Signal 2: Topic continuity (products sharing topics with completed ones)
        const productTopics = await db.select({ topicId: cmsProductTopics.topicId })
          .from(cmsProductTopics)
          .where(eq(cmsProductTopics.productId, product.productId));
        
        const topicOverlap = productTopics.filter(t => completedTopicIds.has(t.topicId)).length;
        score += Math.min(topicOverlap * 10, 30);

        // Signal 3: Popularity (enrollment count by others)
        const [popResult] = await db.select({ count: count() })
          .from(cmsProductEnrollments)
          .where(eq(cmsProductEnrollments.productId, product.productId));
        score += Math.min((popResult?.count || 0) * 2, 20);

        // Signal 4: Recency boost (newer products get a small boost)
        if (product.publishedAt) {
          const daysSincePublish = (Date.now() - new Date(product.publishedAt).getTime()) / (1000 * 60 * 60 * 24);
          if (daysSincePublish < 30) score += 15;
          else if (daysSincePublish < 90) score += 5;
        }

        return { ...product, _score: score };
      }));

      // Sort by score descending, take top 6
      scored.sort((a, b) => b._score - a._score);
      const recommended = scored.slice(0, 6).map(({ _score, ...p }) => p);
      
      res.json(await enrichWithThumbnails(recommended));
    } catch (error) {
      console.error("Recommended products error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // ========================================
  // CMS PRODUCT ENROLLMENTS
  // ========================================

  // Get user's enrolled CMS products with progress
  app.get("/api/learner/product-enrollments", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "Authentication required" });
      }
      const enrollments = await storage.getUserProductsWithProgress(userId);
      
      res.json(await enrichWithThumbnails(enrollments));
    } catch (error) {
      console.error("Get product enrollments error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Enroll in a CMS product
  app.post("/api/learner/product-enrollments", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "Authentication required" });
      }
      const { productId } = req.body;
      if (!productId) {
        return res.status(400).json({ error: "productId is required" });
      }

      // Verify product exists and is published
      const product = await storage.getCMSProduct(productId);
      if (!product || product.status !== "published") {
        return res.status(404).json({ error: "Product not found" });
      }

      const enrollment = await storage.enrollUserInProduct(userId, productId);
      logActivity({ userId, eventType: "enroll_product", entityType: "product", entityId: productId, entityName: product.title });

      // Notify learner about enrollment
      const user = await storage.getUser(userId);
      if (user) {
        const emailTpl = emailService.generateEnrollmentEmail(user, product.title);
        createNotificationWithEmail({
          userId,
          type: "enrollment",
          title: `Enrolled: ${product.title}`,
          message: `You've been enrolled in ${product.title}. Start learning now!`,
          link: `/learn/product/${productId}`,
          metadata: { productId, productTitle: product.title },
          emailTemplate: emailTpl,
        });
      }

      res.status(201).json(enrollment);
    } catch (error) {
      console.error("Enroll in product error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Get specific enrollment status
  app.get("/api/learner/product-enrollments/:productId", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "Authentication required" });
      }
      const enrollment = await storage.getCMSProductEnrollment(userId, req.params.productId);
      if (!enrollment) {
        return res.status(404).json({ error: "Enrollment not found" });
      }
      res.json(enrollment);
    } catch (error) {
      console.error("Get product enrollment error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Update enrollment progress (start, update progress, complete)
  app.patch("/api/learner/product-enrollments/:enrollmentId", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "Authentication required" });
      }
      
      const { status, progress } = req.body;
      const updates: any = {};
      
      if (status) {
        updates.status = status;
        if (status === "in_progress" && !req.body.startedAt) {
          updates.startedAt = new Date();
        }
        if (status === "completed") {
          updates.completedAt = new Date();
          updates.progress = 100;
        }
      }
      
      if (typeof progress === "number") {
        updates.progress = progress;
      }
      
      updates.lastAccessedAt = new Date();
      
      const enrollment = await storage.updateCMSProductEnrollment(req.params.enrollmentId, updates);
      if (!enrollment) {
        return res.status(404).json({ error: "Enrollment not found" });
      }
      const prod = await storage.getCMSProduct(enrollment.productId);
      logActivity({ userId, eventType: status === "completed" ? "complete_product" : "update_enrollment", entityType: "product", entityId: enrollment.productId, entityName: prod?.title || enrollment.productId, metadata: { status, progress } });
      res.json(enrollment);
    } catch (error) {
      console.error("Update product enrollment error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Get a specific published product with modules and units
  app.get("/api/learner/cms-products/:id", async (req, res) => {
    try {
      const product = await storage.getPublishedCMSProductWithModules(req.params.id);
      if (!product) {
        return res.status(404).json({ error: "Product not found" });
      }
      
      // Enrich with FAQs, Features, Topics, Personas, and linked Paths
      const [faqs, features, topics, personas, paths] = await Promise.all([
        storage.getProductFaqs(req.params.id),
        storage.getProductFeatures(req.params.id),
        storage.getProductTopics(req.params.id),
        storage.getProductPersonas(req.params.id),
        storage.getProductPaths(req.params.id),
      ]);
      
      res.json({ ...product, faqs, features, topics, personas, linkedPaths: paths });
    } catch (error) {
      console.error("Get CMS product error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Get published learning paths
  app.get("/api/learner/cms-paths", async (req, res) => {
    try {
      const paths = await storage.getPublishedCMSPaths();
      // Enrich with unit counts
      const { db } = await import("../db");
      const { eq, sql } = await import("drizzle-orm");
      const { cmsLearningPathUnits } = await import("@shared/schema");
      
      const enriched = await Promise.all(paths.map(async (p) => {
        const [countResult] = await db.select({ count: sql<number>`count(*)::int` })
          .from(cmsLearningPathUnits)
          .where(eq(cmsLearningPathUnits.pathId, p.pathId));
        return { ...p, unitCount: countResult?.count || 0 };
      }));
      res.json(enriched);
    } catch (error) {
      console.error("Published CMS paths error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Get learning path details with products
  app.get("/api/learner/cms-paths/:id", async (req, res) => {
    try {
      const path = await storage.getCMSPathWithProducts(req.params.id);
      if (!path || path.status !== "published") {
        return res.status(404).json({ error: "Learning path not found" });
      }
      
      // Include path assessments for gate markers
      const pathAssessments = await storage.getPathAssessments(req.params.id);
      
      // For authenticated users, check which assessments they've passed
      const userId = req.headers["x-user-id"] as string;
      let assessmentResults: Record<string, { passed: boolean; attemptId?: string }> = {};
      if (userId && pathAssessments.length > 0) {
        for (const pa of pathAssessments) {
          const attempts = await storage.getAssessmentAttempts(userId, pa.assessmentId);
          const passedAttempt = attempts.find((a: any) => a.passed === true);
          assessmentResults[pa.assessmentId] = {
            passed: !!passedAttempt,
            attemptId: passedAttempt?.attemptId || attempts[0]?.attemptId,
          };
        }
      }
      
      res.json({ ...path, pathAssessments, assessmentResults });
    } catch (error) {
      console.error("Get CMS path error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Get unit content for learners (published units only)
  app.get("/api/learner/cms-units/:id", async (req, res) => {
    try {
      const unit = await storage.getCMSLearningUnit(req.params.id);
      if (!unit || unit.status !== "published") {
        return res.status(404).json({ error: "Unit not found" });
      }
      const blocks = await storage.getCMSUnitBlocks(req.params.id);
      res.json({ ...unit, blocks });
    } catch (error) {
      console.error("Get CMS unit for learner error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // =============================================
  // Course Prerequisites
  // =============================================

  app.get("/api/courses/:courseId/prerequisites", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      const { courseId } = req.params;
      const prerequisites = await storage.getCoursePrerequisites(courseId);
      
      const prereqsWithStatus = await Promise.all(prerequisites.map(async (prereq) => {
        const course = await storage.getCourse(prereq.prerequisiteCourseId);
        let userStatus = "not_started";
        if (userId) {
          const enrollment = await storage.getEnrollmentByUserAndCourse(userId, prereq.prerequisiteCourseId);
          userStatus = enrollment?.status || "not_enrolled";
        }
        return {
          ...prereq,
          course,
          userStatus,
        };
      }));
      
      res.json(prereqsWithStatus);
    } catch (error) {
      console.error("Get course prerequisites error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // =============================================
  // Course/Module/Lesson Counts
  // =============================================

  app.get("/api/courses/:courseId/stats", async (req, res) => {
    try {
      const { courseId } = req.params;
      const stats = await storage.getCourseStats(courseId);
      res.json(stats);
    } catch (error) {
      console.error("Get course stats error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // =============================================
  // Course Content Format Breakdown
  // =============================================

  app.get("/api/courses/:courseId/content-breakdown", async (req, res) => {
    try {
      const { courseId } = req.params;
      const breakdown = await storage.getCourseContentBreakdown(courseId);
      res.json(breakdown);
    } catch (error) {
      console.error("Get content breakdown error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // =============================================
  // Module Time Estimates
  // =============================================

  app.get("/api/courses/:courseId/module-times", async (req, res) => {
    try {
      const { courseId } = req.params;
      const moduleTimes = await storage.getCourseModuleTimes(courseId);
      res.json(moduleTimes);
    } catch (error) {
      console.error("Get module times error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // =============================================
  // Dashboard Insight Widgets
  // =============================================

  // Smart "What's Next" nudges — context-aware actionable suggestions
  app.get("/api/learner/whats-next", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) return res.status(401).json({ error: "Authentication required" });

      const nudges: Array<{ type: string; icon: string; title: string; description: string; link?: string; priority: number }> = [];

      let enrollments: Awaited<ReturnType<typeof storage.getUserProductsWithProgress>> = [];
      try {
        enrollments = await storage.getUserProductsWithProgress(userId);
      } catch (err) {
        console.error("whats-next: failed to fetch enrollments", err);
      }

      const now = new Date();

      // 1. Overdue items — highest priority
      const overdue = enrollments.filter((e: any) => e.dueDate && new Date(e.dueDate) < now && e.enrollmentStatus !== "completed");
      for (const item of overdue.slice(0, 2)) {
        nudges.push({
          type: "overdue",
          icon: "AlertTriangle",
          title: `Overdue: ${item.title}`,
          description: `This was due ${Math.ceil((now.getTime() - new Date(item.dueDate!).getTime()) / 86400000)} days ago. Resume to get back on track.`,
          link: `/learn/product/${item.productId}`,
          priority: 100,
        });
      }

      // 2. Upcoming deadlines (next 3 days)
      const upcoming = enrollments.filter((e: any) => {
        if (!e.dueDate || e.enrollmentStatus === "completed") return false;
        const diff = (new Date(e.dueDate).getTime() - now.getTime()) / 86400000;
        return diff >= 0 && diff <= 3;
      });
      for (const item of upcoming.slice(0, 2)) {
        const hoursLeft = Math.round((new Date(item.dueDate!).getTime() - now.getTime()) / 3600000);
        nudges.push({
          type: "deadline",
          icon: "Clock",
          title: `Due soon: ${item.title}`,
          description: hoursLeft < 24 ? `Due in ${hoursLeft} hours — ${100 - (item.progress || 0)}% remaining.` : `Due in ${Math.ceil(hoursLeft / 24)} days — you're at ${item.progress || 0}%.`,
          link: `/learn/product/${item.productId}`,
          priority: 90,
        });
      }

      // 3. Almost done — products near completion (>75%)
      const almostDone = enrollments.filter((e: any) => e.enrollmentStatus === "in_progress" && (e.progress || 0) >= 75 && (e.progress || 0) < 100);
      for (const item of almostDone.slice(0, 2)) {
        const unitsLeft = (item.unitCount || 0) - (item.completedUnits || 0);
        nudges.push({
          type: "almost_done",
          icon: "Target",
          title: `Almost there: ${item.title}`,
          description: unitsLeft > 0 ? `Just ${unitsLeft} unit${unitsLeft > 1 ? "s" : ""} left to complete this product!` : `You're at ${item.progress}% — finish up to earn your completion!`,
          link: `/learn/product/${item.productId}`,
          priority: 80,
        });
      }

      // 4. Assessment retry suggestion — check recent failed attempts
      try {
        const recentAttempts = await db.select({
          assessmentId: assessmentAttempts.assessmentId,
          percentScore: assessmentAttempts.percentScore,
          passed: assessmentAttempts.passed,
          submittedAt: assessmentAttempts.submittedAt,
        }).from(assessmentAttempts)
          .where(and(
            eq(assessmentAttempts.userId, userId),
            eq(assessmentAttempts.status, "graded"),
            eq(assessmentAttempts.passed, false),
          ))
          .orderBy(desc(assessmentAttempts.submittedAt))
          .limit(2);

        for (const attempt of recentAttempts) {
          const assessment = await storage.getCMSAssessment(attempt.assessmentId);
          if (assessment) {
            nudges.push({
              type: "retry_assessment",
              icon: "RefreshCw",
              title: `Retry: ${assessment.title}`,
              description: `You scored ${attempt.percentScore}% — review the material and try again.`,
              priority: 60,
            });
          }
        }
      } catch (_) { /* assessment table may not have data */ }

      // 5. Idle nudge — haven't accessed anything in 3+ days
      const lastAccessed = enrollments
        .filter((e: any) => e.lastAccessedAt && e.enrollmentStatus === "in_progress")
        .sort((a: any, b: any) => new Date(b.lastAccessedAt!).getTime() - new Date(a.lastAccessedAt!).getTime())[0];
      if (lastAccessed) {
        const daysSince = Math.floor((now.getTime() - new Date(lastAccessed.lastAccessedAt!).getTime()) / 86400000);
        if (daysSince >= 3) {
          nudges.push({
            type: "idle",
            icon: "Zap",
            title: `Welcome back!`,
            description: `It's been ${daysSince} days. Pick up "${lastAccessed.title}" where you left off.`,
            link: `/learn/product/${lastAccessed.productId}`,
            priority: 50,
          });
        }
      }

      // 6. Not started — enrolled but never accessed
      const notStarted = enrollments.filter((e: any) => e.enrollmentStatus === "not_started");
      if (notStarted.length > 0) {
        nudges.push({
          type: "start",
          icon: "Play",
          title: `Get started: ${notStarted[0].title}`,
          description: notStarted.length > 1 ? `You have ${notStarted.length} products waiting — start with this one!` : `You enrolled but haven't started yet. Dive in!`,
          link: `/learn/product/${notStarted[0].productId}`,
          priority: 40,
        });
      }

      // If no specific nudges were generated but user has enrollments, add a generic one
      if (nudges.length === 0 && enrollments.length > 0) {
        const first = enrollments[0];
        nudges.push({
          type: "start",
          icon: "Play",
          title: `Continue: ${first.title}`,
          description: first.progress && first.progress > 0
            ? `You're at ${first.progress}% — keep going!`
            : "You have enrolled products waiting. Dive in!",
          link: `/learn/product/${first.productId}`,
          priority: 40,
        });
      }

      // Sort by priority and return top 4
      nudges.sort((a, b) => b.priority - a.priority);
      res.json(nudges.slice(0, 4));
    } catch (error) {
      console.error("What's next error:", error);
      // Return a helpful fallback nudge instead of empty array
      res.json([{
        type: "start",
        icon: "Sparkles",
        title: "Explore your learning",
        description: "Check your enrolled products and start learning!",
        link: "/my-learning",
        priority: 10,
      }]);
    }
  });


  // Weekly goals & velocity — progress toward weekly time/unit targets
  app.get("/api/learner/weekly-goals", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) return res.status(401).json({ error: "Authentication required" });

      const profile = await storage.getLearnerProfile(userId);
      const weeklyGoalHours = profile?.weeklyTimeHours || 4;

      // Current week boundaries (Mon-Sun)
      const today = new Date();
      const dayOfWeek = today.getDay() || 7; // convert Sun=0 to 7
      const weekStart = new Date(today);
      weekStart.setDate(today.getDate() - dayOfWeek + 1);
      weekStart.setHours(0, 0, 0, 0);

      // Get this week's activity events
      const weekEvents = await db.select({ count: count() })
        .from(activityEvents)
        .where(and(
          eq(activityEvents.userId, userId),
          gte(activityEvents.createdAt, weekStart),
        ));

      // Get this week's unit completions
      const weekUnitsResult = await db.execute(sql`
        SELECT COUNT(*)::int as units_completed,
               COALESCE(SUM(time_spent_secs), 0)::int as total_secs
        FROM learnhub.cms_unit_progress
        WHERE user_id = ${userId}
          AND completed_at >= ${weekStart}
          AND status = 'completed'
      `);
      const weekRow = (weekUnitsResult.rows || weekUnitsResult)[0] as any || {};
      const weekUnitsCompleted = parseInt(weekRow.units_completed) || 0;
      const weekTimeSecs = parseInt(weekRow.total_secs) || 0;

      // Last 4 weeks velocity (units per week)
      const fourWeeksAgo = new Date(weekStart);
      fourWeeksAgo.setDate(fourWeeksAgo.getDate() - 28);
      const velocityResult = await db.execute(sql`
        SELECT
          EXTRACT(WEEK FROM completed_at)::int as week_num,
          COUNT(*)::int as units_completed,
          COALESCE(SUM(time_spent_secs), 0)::int as total_secs
        FROM learnhub.cms_unit_progress
        WHERE user_id = ${userId}
          AND completed_at >= ${fourWeeksAgo}
          AND status = 'completed'
        GROUP BY EXTRACT(WEEK FROM completed_at)
        ORDER BY week_num ASC
      `);
      const weeklyHistory = ((velocityResult.rows || velocityResult) as any[]).map((r: any) => ({
        weekNum: parseInt(r.week_num),
        unitsCompleted: parseInt(r.units_completed) || 0,
        timeSecs: parseInt(r.total_secs) || 0,
      }));

      // Calculate averages from previous weeks
      const prevWeeks = weeklyHistory.filter(w => w.weekNum !== getWeekNumber(today));
      const avgUnitsPerWeek = prevWeeks.length > 0 ? Math.round(prevWeeks.reduce((s, w) => s + w.unitsCompleted, 0) / prevWeeks.length * 10) / 10 : 0;
      const avgTimeSecsPerWeek = prevWeeks.length > 0 ? Math.round(prevWeeks.reduce((s, w) => s + w.timeSecs, 0) / prevWeeks.length) : 0;

      res.json({
        weeklyGoalHours,
        thisWeek: {
          timeSpentMins: Math.round(weekTimeSecs / 60),
          unitsCompleted: weekUnitsCompleted,
          activeDays: weekEvents[0]?.count || 0,
        },
        velocity: {
          avgUnitsPerWeek,
          avgTimePerWeekMins: Math.round(avgTimeSecsPerWeek / 60),
          weeklyHistory,
          trend: weekUnitsCompleted > avgUnitsPerWeek ? "up" : weekUnitsCompleted < avgUnitsPerWeek ? "down" : "flat",
        },
      });
    } catch (error) {
      console.error("Weekly goals error:", error);
      res.json({
        weeklyGoalHours: 4,
        thisWeek: { timeSpentMins: 0, unitsCompleted: 0, activeDays: 0 },
        velocity: { avgUnitsPerWeek: 0, avgTimePerWeekMins: 0, weeklyHistory: [], trend: "flat" },
      });
    }
  });


  // Assessment performance trend
  app.get("/api/learner/assessment-trend", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) return res.status(401).json({ error: "Authentication required" });

      // Get all graded/submitted attempts ordered by date
      const attempts = await db.select({
        attemptId: assessmentAttempts.attemptId,
        assessmentId: assessmentAttempts.assessmentId,
        percentScore: assessmentAttempts.percentScore,
        passed: assessmentAttempts.passed,
        submittedAt: assessmentAttempts.submittedAt,
      }).from(assessmentAttempts)
        .where(and(
          eq(assessmentAttempts.userId, userId),
          eq(assessmentAttempts.status, "graded"),
        ))
        .orderBy(asc(assessmentAttempts.submittedAt))
        .limit(30);

      // Enrich with assessment titles
      const enriched = await Promise.all(attempts.map(async (a) => {
        const assessment = await storage.getCMSAssessment(a.assessmentId);
        return {
          attemptId: a.attemptId,
          assessmentTitle: assessment?.title || "Assessment",
          percentScore: a.percentScore || 0,
          passed: a.passed,
          submittedAt: a.submittedAt,
        };
      }));

      // Summary stats
      const scores = enriched.map(a => a.percentScore);
      const avgScore = scores.length > 0 ? Math.round(scores.reduce((s, v) => s + v, 0) / scores.length) : 0;
      const passRate = enriched.length > 0 ? Math.round(enriched.filter(a => a.passed).length / enriched.length * 100) : 0;
      const recent5 = enriched.slice(-5);
      const recentPassRate = recent5.length > 0 ? Math.round(recent5.filter(a => a.passed).length / recent5.length * 100) : 0;

      // Score trend (comparing first half vs second half)
      let trend: "improving" | "declining" | "steady" = "steady";
      if (scores.length >= 4) {
        const mid = Math.floor(scores.length / 2);
        const firstHalf = scores.slice(0, mid).reduce((s, v) => s + v, 0) / mid;
        const secondHalf = scores.slice(mid).reduce((s, v) => s + v, 0) / (scores.length - mid);
        if (secondHalf - firstHalf > 5) trend = "improving";
        else if (firstHalf - secondHalf > 5) trend = "declining";
      }

      res.json({
        attempts: enriched,
        summary: {
          totalAttempts: enriched.length,
          avgScore,
          passRate,
          recentPassRate,
          trend,
          bestScore: scores.length > 0 ? Math.max(...scores) : 0,
        },
      });
    } catch (error) {
      console.error("Assessment trend error:", error);
      res.json({ attempts: [], summary: { totalAttempts: 0, avgScore: 0, passRate: 0, recentPassRate: 0, trend: "steady", bestScore: 0 } });
    }
  });
}
