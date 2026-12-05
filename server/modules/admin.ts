import type { Express, Request, Response } from "express";
import bcrypt from "bcrypt";
import express from "express";
import path from "path";
import * as fs from "fs";
import { storage } from "../storage";
import { db } from "../db";
import { sql, and, gte, count, eq, desc } from "drizzle-orm";
import { users, assessmentAttempts, activityEvents, cmsBadges, cmsBadgeRules, cmsCertifications, cmsCertificationRules, cmsUnitProgress, cmsPathProgress, issuedBadges, issuedCertifications } from "@shared/schema";
import { requireSystemRole, createNotificationWithEmail } from "../helpers";
import { logAudit } from "../audit";
import { emailService } from "../email-service";

export function registerAdminRoutes(app: Express) {

  // Admin routes
  app.get("/api/admin/stats", async (req, res) => {
    try {
      const stats = await storage.getAdminStats();
      res.json(stats);
    } catch (error) {
      console.error("Admin stats error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // User counts per role (for Roles & Permissions page)
  app.get("/api/admin/role-counts", async (req, res) => {
    try {
      const [result] = await db.select({
        admin: sql<number>`count(*) filter (where ${users.role} = 'admin')`,
        instructor: sql<number>`count(*) filter (where ${users.role} = 'instructor')`,
        learner: sql<number>`count(*) filter (where ${users.role} = 'learner')`,
      }).from(users);
      res.json({
        admin: Number(result.admin),
        instructor: Number(result.instructor),
        learner: Number(result.learner),
      });
    } catch (error) {
      console.error("Role counts error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/admin/health", async (req, res) => {
    type Status = "healthy" | "degraded" | "down";
    const check = async (fn: () => Promise<void>): Promise<Status> => {
      try { await fn(); return "healthy"; } catch { return "down"; }
    };

    const storageProvider = process.env.STORAGE_PROVIDER || "replit";

    const [database, fileStorage, email, ai, sessionStore] = await Promise.all([
      // PostgreSQL connectivity
      check(() => db.execute(sql`SELECT 1`).then(() => {})),
      // File storage — verify the provider directory or bucket is reachable
      check(async () => {
        if (storageProvider === "local") {
          const fs = await import("fs");
          const dir = process.env.LOCAL_STORAGE_PATH || "./storage";
          if (!fs.existsSync(dir)) throw new Error("Storage directory missing");
        } else {
          // GCS/S3/Replit — try listing products (uses object storage indirectly)
          await storage.getCMSAssets(undefined, undefined, true);
        }
      }),
      // Email service — configured = healthy, unconfigured = degraded
      Promise.resolve<Status>(emailService.isConfigured ? "healthy" : "degraded"),
      // OpenAI API — check if key is set
      Promise.resolve<Status>(process.env.OPENAI_API_KEY ? "healthy" : "degraded"),
      // Session store — query the session table
      check(() => db.execute(sql`SELECT count(*) FROM "session"`).then(() => {})),
    ]);

    res.json({
      database,
      fileStorage,
      email,
      ai,
      sessionStore,
      storageProvider,
    });
  });


  // Admin analytics endpoint with comprehensive aggregations
  app.get("/api/admin/analytics", async (req, res) => {
    try {
      const timeRange = req.query.timeRange as string || "30days";
      
      // Calculate date filter based on timeRange
      const now = new Date();
      let startDate: Date;
      switch (timeRange) {
        case "7days":
          startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          break;
        case "90days":
          startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
          break;
        case "year":
          startDate = new Date(now.getFullYear(), 0, 1);
          break;
        default:
          startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      }
      
      const allUsers = await storage.getUsers();
      const courses = await storage.getCourses();
      const allEnrollments = await storage.getEnrollments();
      const cohorts = await storage.getCohorts();
      
      // Filter users and enrollments by time range where applicable
      const users = allUsers.filter(u => {
        const created = u.createdAt ? new Date(u.createdAt) : null;
        return !created || created >= startDate;
      });
      
      const enrollments = allEnrollments.filter(e => {
        const enrolled = e.enrolledAt ? new Date(e.enrolledAt) : null;
        return !enrolled || enrolled >= startDate;
      });
      
      // User stats by role (all time totals)
      const usersByRole = {
        learners: allUsers.filter(u => u.role === "learner").length,
        instructors: allUsers.filter(u => u.role === "instructor").length,
        admins: allUsers.filter(u => u.role === "admin").length,
      };
      
      // Enrollment stats (filtered by time range)
      const completedEnrollments = enrollments.filter(e => e.status === "completed").length;
      const inProgressEnrollments = enrollments.filter(e => e.status === "in_progress").length;
      const notStartedEnrollments = enrollments.filter(e => e.status === "not_started").length;
      const overdueEnrollments = enrollments.filter(e => e.status === "overdue").length;
      
      const avgProgress = enrollments.length > 0 
        ? Math.round(enrollments.reduce((sum, e) => sum + (e.progress || 0), 0) / enrollments.length)
        : 0;
      
      // Enrollment status distribution for pie chart
      const enrollmentDistribution = [
        { name: "Completed", value: completedEnrollments, color: "hsl(var(--chart-2))" },
        { name: "In Progress", value: inProgressEnrollments, color: "hsl(var(--chart-1))" },
        { name: "Not Started", value: notStartedEnrollments, color: "hsl(var(--chart-4))" },
        { name: "Overdue", value: overdueEnrollments, color: "hsl(var(--chart-5))" },
      ];
      
      // Course performance data
      const coursePerformance = await Promise.all(courses.slice(0, 6).map(async (course) => {
        const courseEnrollments = enrollments.filter(e => e.courseId === course.id);
        const completedCount = courseEnrollments.filter(e => e.status === "completed").length;
        const avgCourseProgress = courseEnrollments.length > 0
          ? Math.round(courseEnrollments.reduce((sum, e) => sum + (e.progress || 0), 0) / courseEnrollments.length)
          : 0;
        
        return {
          name: course.title.length > 20 ? course.title.substring(0, 20) + "..." : course.title,
          enrollments: courseEnrollments.length,
          completed: completedCount,
          progress: avgCourseProgress,
        };
      }));
      
      // Cohort stats
      const cohortStats = await Promise.all(cohorts.slice(0, 6).map(async (cohort) => {
        const stats = await storage.getCohortWithStats(cohort.id);
        return {
          name: cohort.name.length > 20 ? cohort.name.substring(0, 20) + "..." : cohort.name,
          learners: stats?.learnerCount || 0,
          completion: stats?.completionRate || 0,
        };
      }));
      
      // User growth based on actual creation dates
      const userGrowth: { month: string; users: number }[] = [];
      const rangeMs = now.getTime() - startDate.getTime();
      const weekMs = 7 * 24 * 60 * 60 * 1000;
      const numWeeks = Math.min(4, Math.ceil(rangeMs / weekMs));
      
      for (let i = 0; i < numWeeks; i++) {
        const weekEnd = new Date(startDate.getTime() + (i + 1) * (rangeMs / numWeeks));
        const usersUpToWeek = allUsers.filter(u => {
          const created = u.createdAt ? new Date(u.createdAt) : new Date(0);
          return created <= weekEnd;
        }).length;
        userGrowth.push({
          month: `Week ${i + 1}`,
          users: usersUpToWeek,
        });
      }
      
      res.json({
        totals: {
          users: users.length,
          courses: courses.length,
          enrollments: enrollments.length,
          cohorts: cohorts.length,
        },
        usersByRole,
        enrollmentStats: {
          avgProgress,
          completed: completedEnrollments,
          inProgress: inProgressEnrollments,
          notStarted: notStartedEnrollments,
          overdue: overdueEnrollments,
        },
        enrollmentDistribution,
        coursePerformance,
        cohortStats,
        userGrowth,
      });
    } catch (error) {
      console.error("Admin analytics error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Admin Users - requires authentication and filters by BU based on entitlements
  app.get("/api/admin/users", async (req, res) => {
    try {
      // Require authentication for admin routes
      const authResult = await requireSystemRole(req, res, ['admin', 'bu_admin']);
      if (!authResult) return;
      
      const { accessContext } = authResult;
      const dataScope = accessContext.entitlements?.data?.scope || "own";
      
      let users = await storage.getUsers();
      
      // Super admins see all users
      if (dataScope === "global") {
        // Return all users
      } 
      // BU-scoped admins only see users in their BU
      else if (dataScope === "bu" && accessContext.orgAssignment?.businessUnitId) {
        const buId = accessContext.orgAssignment.businessUnitId;
        const buUsers = await storage.getUsersByBusinessUnit(buId);
        const buUserIds = new Set(buUsers.map((u: any) => u.userId));
        users = users.filter(u => buUserIds.has(u.id));
      }
      // Others cannot manage users
      else if (!accessContext.entitlements?.data?.canManageUsers) {
        return res.status(403).json({ error: "Not authorized to manage users" });
      }
      
      res.json(users.map(({ passwordHash, ...u }) => u));
    } catch (error) {
      console.error("Users error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/admin/users", async (req, res) => {
    try {
      const { name, email, username, password, role } = req.body;
      
      if (!name || !email || !username || !password) {
        return res.status(400).json({ error: "All fields required" });
      }

      const existing = await storage.getUserByUsername(username);
      if (existing) {
        return res.status(400).json({ error: "Username already exists" });
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      const user = await storage.createUser({
        name,
        email,
        username,
        passwordHash: hashedPassword,
        role: role || "learner",
      });

      const { passwordHash: _, ...userWithoutPassword } = user;
      logAudit({ req, userId: userWithoutPassword.id, userName: name, action: "create_user", entityType: "user", entityId: user.id, entityName: name, details: { email, username, role: role || "learner" } });

      // Send welcome notification + email
      const emailTpl = emailService.generateWelcomeEmail(user);
      createNotificationWithEmail({
        userId: user.id,
        type: "announcement",
        title: "Welcome to LearnHub!",
        message: "Your account has been created. Explore our course catalog to start learning.",
        link: "/catalog",
        metadata: { type: "welcome" },
        emailTemplate: emailTpl,
      });

      res.status(201).json(userWithoutPassword);
    } catch (error) {
      console.error("Create user error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.put("/api/admin/users/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const { name, email, role, isActive } = req.body;
      
      const user = await storage.updateUser(id, { name, email, role, isActive });
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      const { passwordHash: _, ...userWithoutPassword } = user;
      logAudit({ req, userId: id, userName: user.name, action: "update_user", entityType: "user", entityId: id, entityName: user.name, details: { name, email, role, isActive } });
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Update user error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/admin/users/:id/reset-password", async (req, res) => {
    try {
      const { id } = req.params;
      const { newPassword } = req.body;
      
      if (!newPassword || newPassword.length < 6) {
        return res.status(400).json({ error: "Password must be at least 6 characters" });
      }

      const hashedPassword = await bcrypt.hash(newPassword, 10);
      const user = await storage.updateUser(id, { passwordHash: hashedPassword });
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      logAudit({ req, userId: id, userName: user.name, action: "reset_password", entityType: "user", entityId: id, entityName: user.name, severity: "warning" });
      res.json({ message: "Password reset successfully" });
    } catch (error) {
      console.error("Reset password error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/admin/users/:id/deactivate", async (req, res) => {
    try {
      const { id } = req.params;
      
      const user = await storage.updateUser(id, { isActive: false });
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      const { passwordHash: _, ...userWithoutPassword } = user;
      logAudit({ req, userId: id, userName: user.name, action: "deactivate_user", entityType: "user", entityId: id, entityName: user.name, severity: "warning" });
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Deactivate user error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.get("/api/admin/product-enrollment-stats", async (req, res) => {
    try {
      const stats = await storage.getProductEnrollmentStats();
      res.json(stats);
    } catch (error) {
      console.error("Product enrollment stats error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.put("/api/users/:id/profile", async (req, res) => {
    try {
      const { id } = req.params;
      const { name, email, username, department, jobTitle } = req.body;
      
      const updateData: Record<string, any> = {};
      if (name !== undefined) updateData.name = name;
      if (email !== undefined) updateData.email = email;
      if (username !== undefined) updateData.username = username;
      if (department !== undefined) updateData.department = department;
      if (jobTitle !== undefined) updateData.jobTitle = jobTitle;

      const user = await storage.updateUser(id, updateData);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      const { passwordHash: _, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Update profile error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Avatar upload (raw binary PUT with content-type)
  app.post("/api/users/:id/avatar",
    express.raw({ type: () => true, limit: "5mb" }),
    async (req, res) => {
      try {
        const { id } = req.params;
        const user = await storage.getUser(id);
        if (!user) return res.status(404).json({ error: "User not found" });

        const buffer = Buffer.isBuffer(req.body) ? req.body : Buffer.from(req.body);
        if (buffer.length === 0) return res.status(400).json({ error: "No file data" });

        const contentType = req.headers["content-type"] || "image/jpeg";
        const allowedTypes = ["image/jpeg", "image/png", "image/gif", "image/webp"];
        if (!allowedTypes.includes(contentType)) {
          return res.status(400).json({ error: "Invalid image type. Allowed: JPEG, PNG, GIF, WebP" });
        }

        const ext = contentType.split("/")[1] === "jpeg" ? "jpg" : contentType.split("/")[1];
        const filename = `avatar-${id}.${ext}`;
        const storagePath = process.env.LOCAL_STORAGE_PATH || "./storage";
        const avatarDir = path.join(storagePath, "avatars");
        if (!fs.existsSync(avatarDir)) fs.mkdirSync(avatarDir, { recursive: true });

        // Remove old avatar if it exists in a different format
        for (const e of ["jpg", "png", "gif", "webp"]) {
          const old = path.join(avatarDir, `avatar-${id}.${e}`);
          if (fs.existsSync(old) && e !== ext) fs.unlinkSync(old);
        }

        fs.writeFileSync(path.join(avatarDir, filename), buffer);
        const avatarUrl = `/storage/avatars/${filename}?t=${Date.now()}`;
        await storage.updateUser(id, { avatarUrl });

        res.json({ avatarUrl });
      } catch (error) {
        console.error("Avatar upload error:", error);
        res.status(500).json({ error: "Internal server error" });
      }
    }
  );


  app.post("/api/users/:id/change-password", async (req, res) => {
    try {
      const { id } = req.params;
      const { currentPassword, newPassword } = req.body;
      
      const user = await storage.getUser(id);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      const isValidPassword = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!isValidPassword) {
        return res.status(400).json({ error: "Current password is incorrect" });
      }

      const hashedPassword = await bcrypt.hash(newPassword, 10);
      await storage.updateUser(id, { passwordHash: hashedPassword });
      res.json({ message: "Password changed successfully" });
    } catch (error) {
      console.error("Change password error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.get("/api/admin/cohorts", async (req, res) => {
    try {
      const cohorts = await storage.getCohortsWithStats();
      res.json(cohorts);
    } catch (error) {
      console.error("Cohorts error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/admin/cohorts", async (req, res) => {
    try {
      const { name, description } = req.body;
      
      if (!name) {
        return res.status(400).json({ error: "Name is required" });
      }

      const cohort = await storage.createCohort({ name, description });
      logAudit({ req, userId: "system", action: "create_cohort", entityType: "cohort", entityId: cohort.id, entityName: name });
      res.status(201).json(cohort);
    } catch (error) {
      console.error("Create cohort error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.get("/api/admin/cohorts/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const cohort = await storage.getCohortWithStats(id);
      if (!cohort) {
        return res.status(404).json({ error: "Cohort not found" });
      }
      res.json(cohort);
    } catch (error) {
      console.error("Cohort detail error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/admin/cohorts/:id/members", async (req, res) => {
    try {
      const { id } = req.params;
      const { userId } = req.body;
      
      if (!userId) {
        return res.status(400).json({ error: "User ID is required" });
      }

      const existingMembers = await storage.getCohortMembers(id);
      if (existingMembers.some(m => m.userId === userId)) {
        return res.status(400).json({ error: "User is already a member of this cohort" });
      }

      const member = await storage.addCohortMember({ cohortId: id, userId });
      logAudit({ req, userId, action: "add_cohort_member", entityType: "cohort", entityId: id, details: { userId } });
      res.status(201).json(member);
    } catch (error) {
      console.error("Add cohort member error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.get("/api/admin/courses/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const course = await storage.getCourse(id);
      if (!course) {
        return res.status(404).json({ error: "Course not found" });
      }
      res.json(course);
    } catch (error) {
      console.error("Admin course detail error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.put("/api/admin/courses/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      
      const course = await storage.updateCourse(id, updates);
      if (!course) {
        return res.status(404).json({ error: "Course not found" });
      }
      logAudit({ req, userId: "system", action: "update_course", entityType: "course", entityId: id, entityName: course.title, details: updates });
      res.json(course);
    } catch (error) {
      console.error("Update course error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.get("/api/admin/enrollments", async (req, res) => {
    try {
      const enrollments = await storage.getEnrollments();
      const enrichedEnrollments = [];
      
      for (const enrollment of enrollments) {
        const user = await storage.getUser(enrollment.userId);
        const course = await storage.getCourse(enrollment.courseId);
        enrichedEnrollments.push({
          ...enrollment,
          userName: user?.name,
          userEmail: user?.email,
          userAvatarUrl: user?.avatarUrl,
          courseTitle: course?.title,
          courseCategory: course?.category,
        });
      }
      
      res.json(enrichedEnrollments);
    } catch (error) {
      console.error("Admin enrollments error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/admin/enrollments", async (req, res) => {
    try {
      const { userId, courseId } = req.body;
      
      if (!userId || !courseId) {
        return res.status(400).json({ error: "User ID and Course ID are required" });
      }

      const existingEnrollments = await storage.getEnrollmentsByUser(userId);
      if (existingEnrollments.some(e => e.courseId === courseId)) {
        return res.status(400).json({ error: "User is already enrolled in this course" });
      }

      const dueDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
      const enrollment = await storage.createEnrollment({
        userId,
        courseId,
        enrolledAt: new Date(),
        dueDate: dueDate.toISOString().split('T')[0],
      });

      res.status(201).json(enrollment);
    } catch (error) {
      console.error("Create enrollment error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.get("/api/admin/courses", async (req, res) => {
    try {
      const courses = await storage.getCourses();
      res.json(courses);
    } catch (error) {
      console.error("Admin courses error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.put("/api/admin/courses/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const course = await storage.updateCourse(id, req.body);
      if (!course) {
        return res.status(404).json({ error: "Course not found" });
      }
      logAudit({ req, userId: "system", action: "update_course", entityType: "course", entityId: id, entityName: course.title, details: req.body });
      res.json(course);
    } catch (error) {
      console.error("Update course error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // =============================================
  // Admin - Platform Settings (Session Management)
  // =============================================
  
  app.get("/api/admin/platform-settings", async (req, res) => {
    try {
      const prefix = req.query.prefix as string | undefined;
      const settings = await storage.getPlatformSettings(prefix);
      res.json(settings);
    } catch (error) {
      console.error("Platform settings read error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.put("/api/admin/platform-settings", async (req, res) => {
    try {
      const userId = (req.session as any)?.userId || req.headers["x-user-id"] as string;
      const { settings } = req.body as { settings: { key: string; value: string }[] };
      if (!Array.isArray(settings)) return res.status(400).json({ error: "settings array required" });

      // Validate keys — only allow known prefixes
      const allowedPrefixes = ["session.", "cms.", "platform.", "branding.", "password.", "registration.", "notification.template.", "banner."];
      for (const s of settings) {
        if (!allowedPrefixes.some(p => s.key.startsWith(p))) {
          return res.status(400).json({ error: `Setting key not allowed: ${s.key}` });
        }
      }

      for (const s of settings) {
        await storage.setPlatformSetting(s.key, String(s.value), userId);
      }

      logAudit({
        req,
        userId,
        action: "update_settings",
        entityType: "system",
        details: { settings: settings.map(s => ({ key: s.key, value: s.value })) },
      });

      res.json({ success: true });
    } catch (error) {
      console.error("Platform settings update error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // =============================================
  // Admin - Audit Logs
  // =============================================
  
  // Get audit logs with filtering and pagination
  app.get("/api/admin/audit-logs", async (req, res) => {
    try {
      const { actorId, entityType, excludeEntityType, entityTypes, action, severity, fromDate, toDate, limit, offset } = req.query;
      
      const filters = {
        actorId: actorId as string | undefined,
        entityType: entityType as string | undefined,
        entityTypes: entityTypes ? (entityTypes as string).split(",") : undefined,
        excludeEntityType: excludeEntityType as string | undefined,
        action: action as string | undefined,
        severity: severity as string | undefined,
        fromDate: fromDate ? new Date(fromDate as string) : undefined,
        toDate: toDate ? new Date(toDate as string) : undefined,
        limit: limit ? parseInt(limit as string) : 50,
        offset: offset ? parseInt(offset as string) : 0,
      };
      
      const result = await storage.getAuditLogs(filters);
      res.json(result);
    } catch (error) {
      console.error("Get audit logs error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Get single audit log
  app.get("/api/admin/audit-logs/:logId", async (req, res) => {
    try {
      const { logId } = req.params;
      const log = await storage.getAuditLogById(logId);
      if (!log) {
        return res.status(404).json({ error: "Audit log not found" });
      }
      res.json(log);
    } catch (error) {
      console.error("Get audit log error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Create audit log (internal use - can be called from other routes)
  app.post("/api/admin/audit-logs", async (req, res) => {
    try {
      const log = await storage.createAuditLog(req.body);
      res.status(201).json(log);
    } catch (error) {
      console.error("Create audit log error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // =============================================
  // Admin - Activity Events (Learner Activity)
  // =============================================

  // Get activity events with filtering
  app.get("/api/admin/activity-events", async (req, res) => {
    const auth = await requireSystemRole(req, res, ['admin']);
    if (!auth) return;

    try {
      const { userId, eventType, entityType, fromDate, toDate, limit, offset } = req.query;
      
      const filters = {
        userId: userId as string | undefined,
        eventType: eventType as string | undefined,
        entityType: entityType as string | undefined,
        fromDate: fromDate ? new Date(fromDate as string) : undefined,
        toDate: toDate ? new Date(toDate as string) : undefined,
        limit: limit ? Math.min(parseInt(limit as string) || 50, 1000) : 50,
        offset: offset ? parseInt(offset as string) : 0,
      };
      
      const result = await storage.getActivityEvents(filters);
      res.json(result);
    } catch (error) {
      console.error("Get activity events error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Get user activity summary
  app.get("/api/admin/users/:userId/activity-summary", async (req, res) => {
    const auth = await requireSystemRole(req, res, ['admin']);
    if (!auth) return;

    try {
      const { userId } = req.params;
      const { fromDate, toDate } = req.query;
      
      const summary = await storage.getUserActivitySummary(
        userId,
        fromDate ? new Date(fromDate as string) : undefined,
        toDate ? new Date(toDate as string) : undefined
      );
      
      res.json(summary);
    } catch (error) {
      console.error("Get user activity summary error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Create activity event (for tracking learner actions)
  app.post("/api/admin/activity-events", async (req, res) => {
    const auth = await requireSystemRole(req, res, ['admin']);
    if (!auth) return;

    try {
      const { userId, eventType, entityType, entityId, entityName, metadata, sessionId } = req.body;
      if (!userId || !eventType) {
        return res.status(400).json({ error: "userId and eventType are required" });
      }
      const event = await storage.createActivityEvent({
        userId, eventType, entityType: entityType || null,
        entityId: entityId || null, entityName: entityName || null,
        metadata: metadata ?? null, sessionId: sessionId || null,
      });
      res.status(201).json(event);
    } catch (error) {
      console.error("Create activity event error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // =============================================
  // Admin - Activity Insights (trend + top/inactive learners)
  // =============================================

  app.get("/api/admin/activity-insights", async (req, res) => {
    const auth = await requireSystemRole(req, res, ['admin']);
    if (!auth) return;

    try {
      const { days } = req.query;
      const numDays = Math.min(parseInt(days as string) || 30, 90);
      const fromDate = new Date();
      fromDate.setDate(fromDate.getDate() - numDays);

      // Daily activity trend
      const trendRows = await db.select({
        date: sql<string>`DATE(${activityEvents.createdAt})`,
        count: sql<number>`count(*)`,
      }).from(activityEvents)
        .where(gte(activityEvents.createdAt, fromDate))
        .groupBy(sql`DATE(${activityEvents.createdAt})`)
        .orderBy(sql`DATE(${activityEvents.createdAt})`);

      // Top 10 most active learners
      const topLearners = await db.select({
        userId: activityEvents.userId,
        name: users.name,
        eventCount: sql<number>`count(*)`,
      }).from(activityEvents)
        .leftJoin(users, eq(activityEvents.userId, users.id))
        .where(gte(activityEvents.createdAt, fromDate))
        .groupBy(activityEvents.userId, users.name)
        .orderBy(desc(sql`count(*)`))
        .limit(10);

      // Inactive learners: users with role=learner who have zero events in the period
      const inactiveLearners = await db.select({
        id: users.id,
        name: users.name,
        email: users.email,
        lastActivity: sql<string>`(SELECT MAX(${activityEvents.createdAt}) FROM ${activityEvents} WHERE ${activityEvents.userId} = ${users.id})`,
      }).from(users)
        .where(
          and(
            eq(users.role, "learner"),
            sql`${users.id} NOT IN (SELECT DISTINCT ${activityEvents.userId} FROM ${activityEvents} WHERE ${activityEvents.createdAt} >= ${fromDate})`
          )
        )
        .limit(10);

      res.json({
        trend: trendRows,
        topLearners,
        inactiveLearners,
      });
    } catch (error) {
      console.error("Activity insights error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // =============================================
  // Admin - Organization Management
  // =============================================

  // Get all organizations
  app.get("/api/admin/organizations", async (req, res) => {
    const auth = await requireSystemRole(req, res, ['admin']);
    if (!auth) return;
    
    try {
      const orgs = await storage.getOrganizations();
      res.json(orgs);
    } catch (error) {
      console.error("Get organizations error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Get single organization
  app.get("/api/admin/organizations/:orgId", async (req, res) => {
    const auth = await requireSystemRole(req, res, ['admin']);
    if (!auth) return;
    
    try {
      const org = await storage.getOrganization(req.params.orgId);
      if (!org) {
        return res.status(404).json({ error: "Organization not found" });
      }
      res.json(org);
    } catch (error) {
      console.error("Get organization error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Create organization
  app.post("/api/admin/organizations", async (req, res) => {
    const auth = await requireSystemRole(req, res, ['admin']);
    if (!auth) return;
    
    try {
      const org = await storage.createOrganization(req.body);
      res.status(201).json(org);
    } catch (error) {
      console.error("Create organization error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Update organization
  app.put("/api/admin/organizations/:orgId", async (req, res) => {
    const auth = await requireSystemRole(req, res, ['admin']);
    if (!auth) return;
    
    try {
      const org = await storage.updateOrganization(req.params.orgId, req.body);
      if (!org) {
        return res.status(404).json({ error: "Organization not found" });
      }
      res.json(org);
    } catch (error) {
      console.error("Update organization error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Delete organization
  app.delete("/api/admin/organizations/:orgId", async (req, res) => {
    const auth = await requireSystemRole(req, res, ['admin']);
    if (!auth) return;
    
    try {
      await storage.deleteOrganization(req.params.orgId);
      res.status(204).send();
    } catch (error) {
      console.error("Delete organization error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // =============================================
  // Admin - Business Unit Management
  // =============================================

  // Get all business units (optionally filtered by org)
  app.get("/api/admin/business-units", async (req, res) => {
    const auth = await requireSystemRole(req, res, ['admin']);
    if (!auth) return;
    
    try {
      const orgId = req.query.orgId as string | undefined;
      const units = await storage.getBusinessUnits(orgId);
      res.json(units);
    } catch (error) {
      console.error("Get business units error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Get single business unit
  app.get("/api/admin/business-units/:buId", async (req, res) => {
    const auth = await requireSystemRole(req, res, ['admin']);
    if (!auth) return;
    
    try {
      const unit = await storage.getBusinessUnit(req.params.buId);
      if (!unit) {
        return res.status(404).json({ error: "Business unit not found" });
      }
      res.json(unit);
    } catch (error) {
      console.error("Get business unit error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Create business unit
  app.post("/api/admin/business-units", async (req, res) => {
    const auth = await requireSystemRole(req, res, ['admin']);
    if (!auth) return;
    
    try {
      const unit = await storage.createBusinessUnit(req.body);
      res.status(201).json(unit);
    } catch (error) {
      console.error("Create business unit error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Update business unit
  app.put("/api/admin/business-units/:buId", async (req, res) => {
    const auth = await requireSystemRole(req, res, ['admin']);
    if (!auth) return;
    
    try {
      const unit = await storage.updateBusinessUnit(req.params.buId, req.body);
      if (!unit) {
        return res.status(404).json({ error: "Business unit not found" });
      }
      res.json(unit);
    } catch (error) {
      console.error("Update business unit error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Delete business unit
  app.delete("/api/admin/business-units/:buId", async (req, res) => {
    const auth = await requireSystemRole(req, res, ['admin']);
    if (!auth) return;
    
    try {
      await storage.deleteBusinessUnit(req.params.buId);
      res.status(204).send();
    } catch (error) {
      console.error("Delete business unit error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // =============================================
  // Admin - User Organization Assignment Management
  // =============================================

  // Get all user org assignments (with user/org/BU details)
  app.get("/api/admin/user-org-assignments", async (req, res) => {
    const auth = await requireSystemRole(req, res, ['admin']);
    if (!auth) return;
    
    try {
      const userId = req.query.userId as string | undefined;
      // Use raw query to join with users, organizations, and business_units
      const result = await db.execute(sql`
        SELECT 
          uoa.assignment_id,
          uoa.user_id,
          uoa.org_id,
          uoa.business_unit_id,
          uoa.product_id,
          uoa.job_role,
          uoa.job_title,
          uoa.is_primary,
          uoa.assigned_at,
          uoa.assigned_by,
          u.username,
          u.email,
          u.name as user_name,
          o.name as org_name,
          o.org_key,
          bu.name as bu_name,
          bu.bu_key,
          p.title as product_name
        FROM learnhub.user_org_assignments uoa
        LEFT JOIN learnhub.users u ON uoa.user_id = u.id
        LEFT JOIN learnhub.organizations o ON uoa.org_id = o.org_id
        LEFT JOIN learnhub.business_units bu ON uoa.business_unit_id = bu.bu_id
        LEFT JOIN learnhub.cms_products p ON uoa.product_id = p.product_id
        ${userId ? sql`WHERE uoa.user_id = ${userId}` : sql``}
        ORDER BY u.username, o.name, bu.name
      `);
      res.json((result.rows as any[]).map(r => ({
        assignmentId: r.assignment_id,
        userId: r.user_id,
        orgId: r.org_id,
        businessUnitId: r.business_unit_id,
        productId: r.product_id,
        jobRole: r.job_role,
        jobTitle: r.job_title,
        isPrimary: r.is_primary,
        assignedAt: r.assigned_at,
        assignedBy: r.assigned_by,
        username: r.username,
        email: r.email,
        userName: r.user_name,
        orgName: r.org_name,
        orgKey: r.org_key,
        buName: r.bu_name,
        buKey: r.bu_key,
        productName: r.product_name,
      })));
    } catch (error) {
      console.error("Get user org assignments error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Create user org assignment
  app.post("/api/admin/user-org-assignments", async (req, res) => {
    const auth = await requireSystemRole(req, res, ['admin']);
    if (!auth) return;
    
    try {
      const assignment = await storage.createUserOrgAssignment({
        ...req.body,
        assignedBy: auth.userId,
      });
      res.status(201).json(assignment);
    } catch (error) {
      console.error("Create user org assignment error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Update user org assignment
  app.put("/api/admin/user-org-assignments/:assignmentId", async (req, res) => {
    const auth = await requireSystemRole(req, res, ['admin']);
    if (!auth) return;
    
    try {
      const assignment = await storage.updateUserOrgAssignment(req.params.assignmentId, req.body);
      if (!assignment) {
        return res.status(404).json({ error: "Assignment not found" });
      }
      res.json(assignment);
    } catch (error) {
      console.error("Update user org assignment error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Delete user org assignment
  app.delete("/api/admin/user-org-assignments/:assignmentId", async (req, res) => {
    const auth = await requireSystemRole(req, res, ['admin']);
    if (!auth) return;
    
    try {
      await storage.deleteUserOrgAssignment(req.params.assignmentId);
      res.status(204).send();
    } catch (error) {
      console.error("Delete user org assignment error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Get available job roles
  app.get("/api/admin/job-roles", async (req, res) => {
    const auth = await requireSystemRole(req, res, ['admin']);
    if (!auth) return;
    
    const jobRoles = [
      { value: 'developer', label: 'Developer', category: 'Engineering' },
      { value: 'senior_developer', label: 'Senior Developer', category: 'Engineering' },
      { value: 'tech_lead', label: 'Tech Lead (TL)', category: 'Engineering' },
      { value: 'architect', label: 'Solution Architect', category: 'Engineering' },
      { value: 'qa_tester', label: 'QA Tester', category: 'Quality Assurance' },
      { value: 'test_lead', label: 'Test Lead', category: 'Quality Assurance' },
      { value: 'qa_manager', label: 'QA Manager', category: 'Quality Assurance' },
      { value: 'business_analyst', label: 'Business Analyst (BA)', category: 'Business' },
      { value: 'senior_ba', label: 'Senior Business Analyst', category: 'Business' },
      { value: 'product_manager', label: 'Product Manager (PM)', category: 'Product' },
      { value: 'product_owner', label: 'Product Owner', category: 'Product' },
      { value: 'project_manager', label: 'Project Manager', category: 'Management' },
      { value: 'delivery_manager', label: 'Delivery Manager', category: 'Management' },
      { value: 'team_lead', label: 'Team Lead', category: 'Management' },
      { value: 'engineering_manager', label: 'Engineering Manager', category: 'Management' },
      { value: 'trainer', label: 'Trainer', category: 'Learning & Development' },
      { value: 'ld_specialist', label: 'L&D Specialist', category: 'Learning & Development' },
      { value: 'ld_manager', label: 'L&D Manager', category: 'Learning & Development' },
      { value: 'content_author', label: 'Content Author', category: 'Learning & Development' },
      { value: 'learner', label: 'Learner', category: 'Learning & Development' },
      { value: 'business_user', label: 'Business User', category: 'Business' },
      { value: 'support_engineer', label: 'Support Engineer', category: 'Support' },
      { value: 'devops_engineer', label: 'DevOps Engineer', category: 'Engineering' },
      { value: 'data_analyst', label: 'Data Analyst', category: 'Analytics' },
      { value: 'ux_designer', label: 'UX Designer', category: 'Design' },
    ];
    res.json(jobRoles);
  });


  // =============================================
  // Admin - User System Role Management
  // =============================================

  // Get all user system roles
  app.get("/api/admin/system-roles", async (req, res) => {
    const auth = await requireSystemRole(req, res, ['admin']);
    if (!auth) return;
    
    try {
      const roles = await storage.getAllUserSystemRoles();
      res.json(roles);
    } catch (error) {
      console.error("Get system roles error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Get user's system roles
  app.get("/api/admin/users/:userId/system-roles", async (req, res) => {
    const auth = await requireSystemRole(req, res, ['admin']);
    if (!auth) return;
    
    try {
      const roles = await storage.getUserSystemRolesById(req.params.userId);
      res.json(roles);
    } catch (error) {
      console.error("Get user system roles error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Add system role to user
  app.post("/api/admin/users/:userId/system-roles", async (req, res) => {
    const auth = await requireSystemRole(req, res, ['admin']);
    if (!auth) return;
    
    try {
      const { systemRole } = req.body;
      const role = await storage.addUserSystemRole({
        userId: req.params.userId,
        systemRole,
        grantedBy: auth.userId,
      });
      res.status(201).json(role);
    } catch (error) {
      console.error("Add system role error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Remove system role from user
  app.delete("/api/admin/users/:userId/system-roles/:role", async (req, res) => {
    const auth = await requireSystemRole(req, res, ['admin']);
    if (!auth) return;
    
    try {
      await storage.removeUserSystemRole(req.params.userId, req.params.role as any);
      res.status(204).send();
    } catch (error) {
      console.error("Remove system role error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // =============================================
  // Admin - Console Access Matrix
  // =============================================

  // Get console access matrix for all users
  app.get("/api/admin/console-access-matrix", async (req, res) => {
    const auth = await requireSystemRole(req, res, ['admin']);
    if (!auth) return;
    
    try {
      const matrix = await storage.getConsoleAccessMatrix();
      res.json(matrix);
    } catch (error) {
      console.error("Get console access matrix error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // =============================================
  // Admin - Bulk Import/Export
  // =============================================

  // Export users to CSV/JSON
  app.get("/api/admin/export/users", async (req, res) => {
    try {
      const { format } = req.query;
      const users = await storage.getUsers();
      
      if (format === "csv") {
        const headers = ["id", "username", "email", "name", "role", "isActive", "createdAt"];
        const rows = users.map(u => [
          u.id,
          u.username,
          u.email || "",
          u.name || "",
          u.role,
          u.isActive,
          u.createdAt?.toISOString() || ""
        ]);
        const csv = [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
        res.setHeader("Content-Type", "text/csv");
        res.setHeader("Content-Disposition", "attachment; filename=users-export.csv");
        res.send(csv);
      } else {
        res.json(users);
      }
    } catch (error) {
      console.error("Export users error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Export enrollments
  app.get("/api/admin/export/enrollments", async (req, res) => {
    try {
      const { format } = req.query;
      const enrollments = await storage.getEnrollments();
      
      if (format === "csv") {
        const headers = ["id", "userId", "courseId", "enrolledAt", "status", "progress"];
        const rows = enrollments.map(e => [
          e.id,
          e.userId,
          e.courseId,
          e.enrolledAt?.toISOString() || "",
          e.status,
          e.progress || 0
        ]);
        const csv = [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
        res.setHeader("Content-Type", "text/csv");
        res.setHeader("Content-Disposition", "attachment; filename=enrollments-export.csv");
        res.send(csv);
      } else {
        res.json(enrollments);
      }
    } catch (error) {
      console.error("Export enrollments error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Bulk import users
  app.post("/api/admin/import/users", async (req, res) => {
    try {
      const { users: usersData } = req.body;
      const results = { created: 0, failed: 0, errors: [] as string[] };
      
      for (const userData of usersData) {
        try {
          // Check if user already exists
          const existing = await storage.getUserByUsername(userData.username);
          if (existing) {
            results.failed++;
            results.errors.push(`User ${userData.username} already exists`);
            continue;
          }
          
          const hashedPassword = await bcrypt.hash(userData.password || "changeme123", 10);
          await storage.createUser({
            username: userData.username,
            passwordHash: hashedPassword,
            email: userData.email,
            name: userData.name || `${userData.firstName || ""} ${userData.lastName || ""}`.trim() || userData.username,
            role: userData.role || "learner",
          });
          results.created++;
        } catch (err: any) {
          results.failed++;
          results.errors.push(`Failed to create ${userData.username}: ${err.message}`);
        }
      }
      
      res.json(results);
    } catch (error) {
      console.error("Import users error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Enhanced bulk import - single user with org assignment
  app.post("/api/admin/bulk-import-user", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin']);
      if (!authResult) return;
      
      const { username, email, name, password, orgKey, buKey, jobRole, jobTitle } = req.body;

      // Validate required fields
      if (!username || !email || !name || !password) {
        return res.status(400).json({ error: "Username, email, name, and password are required" });
      }

      // Check if user already exists
      const existingByUsername = await storage.getUserByUsername(username);
      if (existingByUsername) {
        return res.status(400).json({ error: `Username '${username}' already exists` });
      }

      const existingByEmail = await storage.getUserByEmail(email);
      if (existingByEmail) {
        return res.status(400).json({ error: `Email '${email}' already exists` });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);

      // Create user
      const newUser = await storage.createUser({
        username,
        email,
        name,
        passwordHash: hashedPassword,
        role: "learner",
      });

      // If org key is provided, validate and create org assignment
      if (orgKey) {
        const orgs = await storage.getOrganizations();
        const org = orgs.find(o => o.orgKey === orgKey);
        
        if (!org) {
          return res.status(400).json({ error: `Organization with key '${orgKey}' not found` });
        }
        
        let buId: string | undefined;
        if (buKey) {
          const bus = await storage.getBusinessUnits();
          const bu = bus.find(b => b.buKey === buKey && b.orgId === org.orgId);
          if (!bu) {
            return res.status(400).json({ error: `Business Unit with key '${buKey}' not found or doesn't belong to organization '${orgKey}'` });
          }
          buId = bu.buId;
        }

        await storage.createUserOrgAssignment({
          userId: newUser.id,
          orgId: org.orgId,
          businessUnitId: buId || null,
          productId: null,
          jobRole: jobRole || null,
          jobTitle: jobTitle || null,
          isPrimary: true,
        });
      }

      res.json({ success: true, userId: newUser.id });
    } catch (error: any) {
      console.error("Bulk import user error:", error);
      res.status(500).json({ error: error.message || "Internal server error" });
    }
  });


  // Search API
  app.get("/api/search", async (req, res) => {
    try {
      const { q } = req.query;
      if (!q || typeof q !== "string") {
        return res.status(400).json({ error: "Search query required" });
      }
      const results = await storage.searchContent(q);
      res.json(results);
    } catch (error) {
      console.error("Search error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Search suggestions — popular categories and tags
  app.get("/api/search/suggestions", async (req, res) => {
    try {
      const suggestions = await storage.getSearchSuggestions();
      res.json(suggestions);
    } catch (error) {
      console.error("Search suggestions error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // PDF Report Generation
  app.get("/api/reports/user-progress/:userId", async (req, res) => {
    try {
      const { format } = req.query;
      const userId = req.params.userId;
      
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      const enrollments = await storage.getEnrollmentsByUser(userId);
      const unitProgress = await storage.getUserUnitProgress(userId);
      const pathProgress = await storage.getUserPathProgress(userId);
      const certifications = await storage.getIssuedCertifications(userId);
      const badges = await storage.getIssuedBadges(userId);

      if (format === "pdf") {
        const PDFDocument = (await import("pdfkit")).default;
        const doc = new PDFDocument();
        
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("Content-Disposition", `attachment; filename=progress-report-${userId}.pdf`);
        doc.pipe(res);

        doc.fontSize(20).text("Learning Progress Report", { align: "center" });
        doc.moveDown();
        doc.fontSize(14).text(`Learner: ${user.name}`);
        doc.fontSize(12).text(`Email: ${user.email}`);
        doc.text(`Generated: ${new Date().toLocaleDateString()}`);
        doc.moveDown();

        doc.fontSize(16).text("Enrollments", { underline: true });
        doc.moveDown(0.5);
        enrollments.forEach(e => {
          doc.fontSize(10).text(`- Course ID: ${e.courseId}, Status: ${e.status}, Progress: ${e.progress || 0}%`);
        });
        doc.moveDown();

        doc.fontSize(16).text("Unit Completions", { underline: true });
        doc.moveDown(0.5);
        doc.fontSize(10).text(`Total units in progress/completed: ${unitProgress.length}`);
        doc.moveDown();

        doc.fontSize(16).text("Path Progress", { underline: true });
        doc.moveDown(0.5);
        doc.fontSize(10).text(`Learning paths started: ${pathProgress.length}`);
        doc.moveDown();

        doc.fontSize(16).text("Credentials Earned", { underline: true });
        doc.moveDown(0.5);
        doc.fontSize(10).text(`Certifications: ${certifications.length}`);
        doc.fontSize(10).text(`Badges: ${badges.length}`);

        doc.end();
      } else {
        res.json({
          user: { id: user.id, name: user.name, email: user.email },
          enrollments,
          unitProgress,
          pathProgress,
          certifications,
          badges,
        });
      }
    } catch (error) {
      console.error("Report error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.get("/api/reports/analytics", async (req, res) => {
    try {
      const { format } = req.query;
      const stats = await storage.getAdminStats();

      if (format === "pdf") {
        const PDFDocument = (await import("pdfkit")).default;
        const doc = new PDFDocument();
        
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("Content-Disposition", "attachment; filename=analytics-report.pdf");
        doc.pipe(res);

        doc.fontSize(20).text("LearnHub Analytics Report", { align: "center" });
        doc.moveDown();
        doc.fontSize(12).text(`Generated: ${new Date().toLocaleDateString()}`);
        doc.moveDown();

        doc.fontSize(16).text("Overview", { underline: true });
        doc.moveDown(0.5);
        doc.fontSize(10).text(`Total Users: ${stats.totalUsers}`);
        doc.text(`Active Users: ${stats.activeUsers}`);
        doc.text(`Total Enrollments: ${stats.totalEnrollments}`);
        doc.text(`Overdue Count: ${stats.overdueCount}`);
        doc.text(`Completion Rate: ${stats.completionRate}%`);

        doc.end();
      } else if (format === "csv") {
        const csv = [
          "Metric,Value",
          `Total Users,${stats.totalUsers}`,
          `Active Users,${stats.activeUsers}`,
          `Total Enrollments,${stats.totalEnrollments}`,
          `Overdue Count,${stats.overdueCount}`,
          `Completion Rate,${stats.completionRate}%`,
        ].join("\n");
        res.setHeader("Content-Type", "text/csv");
        res.setHeader("Content-Disposition", "attachment; filename=analytics-report.csv");
        res.send(csv);
      } else {
        res.json(stats);
      }
    } catch (error) {
      console.error("Analytics report error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // ═══════════════════════════════════════════════════════════════
  // PULSE ANALYTICS (Feature #3 - Admin Dashboard)
  // ═══════════════════════════════════════════════════════════════

  app.get("/api/admin/pulse-stats", async (req, res) => {
    try {
      const auth = await requireSystemRole(req, res, ['admin', 'bu_admin']);
      if (!auth) return;

      const now = new Date();

      // Active users: distinct users with session activity in last 15 min
      // connect-pg-simple stores sessions in learnhub.session with sess JSON containing lastActivity
      const activeResult = await db.execute(sql`
        SELECT COUNT(DISTINCT (sess->>'userId')) as count
        FROM learnhub.session
        WHERE expire > NOW()
          AND (sess->>'lastActivity')::bigint >= ${now.getTime() - 15 * 60 * 1000}
      `);
      const activeNowCount = Number((activeResult.rows || activeResult)?.[0]?.count || 0);

      // 7-day enrollment trend
      const enrollmentTrend = await db.execute(sql`
        SELECT DATE(enrolled_at AT TIME ZONE 'UTC') as date, COUNT(*)::int as count
        FROM learnhub.cms_product_enrollments
        WHERE enrolled_at >= NOW() - INTERVAL '7 days'
        GROUP BY DATE(enrolled_at AT TIME ZONE 'UTC')
        ORDER BY date ASC
      `);

      // 4-week completion trend
      const completionTrend = await db.execute(sql`
        SELECT DATE(completed_at AT TIME ZONE 'UTC') as date, COUNT(*)::int as count
        FROM learnhub.cms_unit_progress
        WHERE status = 'completed' AND completed_at >= NOW() - INTERVAL '28 days'
        GROUP BY DATE(completed_at AT TIME ZONE 'UTC')
        ORDER BY date ASC
      `);

      // 4-week avg score trend
      const scoreTrend = await db.execute(sql`
        SELECT DATE(submitted_at AT TIME ZONE 'UTC') as date, ROUND(AVG(percent_score))::int as avg_score
        FROM learnhub.assessment_attempts
        WHERE status IN ('submitted', 'needs_review', 'graded') AND percent_score IS NOT NULL AND submitted_at >= NOW() - INTERVAL '28 days'
        GROUP BY DATE(submitted_at AT TIME ZONE 'UTC')
        ORDER BY date ASC
      `);

      // 30-day badge issuance trend
      const badgeTrend = await db.execute(sql`
        SELECT DATE(issued_at AT TIME ZONE 'UTC') as date, COUNT(*)::int as count
        FROM learnhub.issued_badges
        WHERE issued_at >= NOW() - INTERVAL '30 days'
        GROUP BY DATE(issued_at AT TIME ZONE 'UTC')
        ORDER BY date ASC
      `);

      res.json({
        activeNow: activeNowCount,
        enrollmentTrend: enrollmentTrend.rows || enrollmentTrend,
        completionTrend: completionTrend.rows || completionTrend,
        scoreTrend: scoreTrend.rows || scoreTrend,
        badgeTrend: badgeTrend.rows || badgeTrend,
      });
    } catch (error) {
      console.error("Pulse stats error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Reset (delete) a stuck assessment attempt — admin only
  app.delete("/api/admin/assessment-attempts/:attemptId", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin']);
      if (!authResult) return;

      const { attemptId } = req.params;
      const attempt = await storage.getAssessmentAttempt(attemptId);
      if (!attempt) {
        return res.status(404).json({ error: "Attempt not found" });
      }

      await db.delete(assessmentAttempts).where(eq(assessmentAttempts.attemptId, attemptId));

      logAudit({
        req,
        userId: authResult.userId,
        userName: (authResult.accessContext as any)?.name,
        action: "reset_assessment_attempt",
        entityType: "assessment_attempt",
        entityId: attemptId,
        entityName: `Attempt ${attempt.attemptNumber} by user ${attempt.userId}`,
        severity: "warning",
        details: { assessmentId: attempt.assessmentId, attemptStatus: attempt.status },
      });

      res.json({ message: "Assessment attempt deleted", attemptId });
    } catch (error) {
      console.error("Reset assessment attempt error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // List all attempts for a user+assessment — admin only (for troubleshooting)
  app.get("/api/admin/assessment-attempts", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin']);
      if (!authResult) return;

      const { userId, assessmentId } = req.query;
      if (!userId || !assessmentId) {
        return res.status(400).json({ error: "userId and assessmentId query params required" });
      }

      const attempts = await storage.getAssessmentAttempts(
        userId as string,
        assessmentId as string,
      );
      res.json(attempts);
    } catch (error) {
      console.error("Admin list attempts error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // ─── Credential Backfill ────────────────────────────────────────────
  // Retroactively evaluate and issue all missed badges/certifications
  app.post("/api/admin/credentials/backfill", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin']);
      if (!authResult) return;

      const dryRun = req.query.dryRun === "true";

      // Get all users with any learning progress
      const activeUsers = await db.selectDistinct({ id: users.id, name: users.name })
        .from(users)
        // outer column written with its table name: drizzle renders ${users.id} as a bare "id" here, which a sub-select
        // would resolve against its own table first if that table ever had an "id" column
        .where(sql`EXISTS (SELECT 1 FROM learnhub.cms_unit_progress up WHERE up.user_id = "users"."id")
                    OR EXISTS (SELECT 1 FROM learnhub.assessment_attempts aa WHERE aa.user_id = "users"."id")`);

      // Pre-load all completed units, passed assessments, completed paths
      const allUnitProg = await db.select({ userId: cmsUnitProgress.userId, unitId: cmsUnitProgress.unitId, status: cmsUnitProgress.status }).from(cmsUnitProgress);
      const completedUnits = new Set(allUnitProg.filter(r => r.status === "completed").map(r => `${r.userId}:${r.unitId}`));

      const allAttempts = await db.select({ userId: assessmentAttempts.userId, assessmentId: assessmentAttempts.assessmentId, passed: assessmentAttempts.passed }).from(assessmentAttempts);
      const passedAssessments = new Set(allAttempts.filter(r => r.passed === true).map(r => `${r.userId}:${r.assessmentId}`));

      const allPathProg = await db.select({ userId: cmsPathProgress.userId, pathId: cmsPathProgress.pathId, status: cmsPathProgress.status }).from(cmsPathProgress);
      const completedPaths = new Set(allPathProg.filter(r => r.status === "completed").map(r => `${r.userId}:${r.pathId}`));

      // Load badges, certs, and their rules
      const allBadges = await db.select().from(cmsBadges).where(eq(cmsBadges.status, "published"));
      const allBadgeRules = await db.select().from(cmsBadgeRules);
      const badgeRulesMap: Record<string, typeof allBadgeRules> = {};
      allBadgeRules.forEach(r => { (badgeRulesMap[r.badgeId] ??= []).push(r); });

      const allCerts = await db.select().from(cmsCertifications).where(eq(cmsCertifications.status, "published"));
      const allCertRules = await db.select().from(cmsCertificationRules);
      const certRulesMap: Record<string, typeof allCertRules> = {};
      allCertRules.forEach(r => { (certRulesMap[r.certId] ??= []).push(r); });

      // Load existing issued credentials
      const existingBadges = await db.select({ userId: issuedBadges.userId, badgeId: issuedBadges.badgeId }).from(issuedBadges);
      const existingBadgeSet = new Set(existingBadges.map(r => `${r.userId}:${r.badgeId}`));

      const existingCerts = await db.select({ userId: issuedCertifications.userId, certId: issuedCertifications.certId }).from(issuedCertifications);
      const existingCertSet = new Set(existingCerts.map(r => `${r.userId}:${r.certId}`));

      function evaluateRule(userId: string, ruleType: string, ruleParams: Record<string, any>): boolean {
        switch (ruleType) {
          case "assessment_pass": return passedAssessments.has(`${userId}:${ruleParams?.assessmentId}`);
          case "unit_complete": return completedUnits.has(`${userId}:${ruleParams?.unitId}`);
          case "path_complete": return completedPaths.has(`${userId}:${ruleParams?.pathId}`);
          default: return false;
        }
      }

      const results: { type: string; user: string; credential: string }[] = [];

      for (const user of activeUsers) {
        // Check badges
        for (const badge of allBadges) {
          if (existingBadgeSet.has(`${user.id}:${badge.badgeId}`)) continue;
          const rules = badgeRulesMap[badge.badgeId] || [];
          if (rules.length === 0) continue; // Skip auto-issue badges in backfill
          const allPass = rules.every(r => evaluateRule(user.id, r.ruleType, r.ruleParams as Record<string, any>));
          if (allPass) {
            if (!dryRun) {
              await storage.issueBadge({ userId: user.id, badgeId: badge.badgeId, triggerType: "backfill", triggerEntityId: null as any });
              existingBadgeSet.add(`${user.id}:${badge.badgeId}`);

              // Send in-app notification + email
              const credUser = await storage.getUser(user.id);
              if (credUser) {
                const emailTpl = emailService.generateCredentialEmail(credUser, badge.title, "badge");
                await createNotificationWithEmail({
                  userId: user.id,
                  type: "achievement",
                  title: `Badge Earned: ${badge.title}`,
                  message: `Congratulations! You've earned the "${badge.title}" badge!`,
                  link: "/achievements",
                  metadata: { badgeId: badge.badgeId, badgeName: badge.title },
                  emailTemplate: emailTpl,
                });
              }
            }
            results.push({ type: "badge", user: user.name!, credential: badge.title });
          }
        }

        // Check certifications
        for (const cert of allCerts) {
          if (existingCertSet.has(`${user.id}:${cert.certId}`)) continue;
          const rules = certRulesMap[cert.certId] || [];
          if (rules.length === 0) continue;
          const allPass = rules.every(r => evaluateRule(user.id, r.ruleType, r.ruleParams as Record<string, any>));
          if (allPass) {
            if (!dryRun) {
              await storage.issueCertification({ userId: user.id, certId: cert.certId, triggerType: "backfill", triggerEntityId: null as any });
              existingCertSet.add(`${user.id}:${cert.certId}`);

              // Send in-app notification + email
              const credUser = await storage.getUser(user.id);
              if (credUser) {
                const emailTpl = emailService.generateCredentialEmail(credUser, cert.title, "certification");
                await createNotificationWithEmail({
                  userId: user.id,
                  type: "achievement",
                  title: `Certification Earned: ${cert.title}`,
                  message: `Congratulations! You've earned the "${cert.title}" certification!`,
                  link: "/certificates",
                  metadata: { certId: cert.certId, certName: cert.title },
                  emailTemplate: emailTpl,
                });
              }
            }
            results.push({ type: "certification", user: user.name!, credential: cert.title });
          }
        }
      }

      res.json({
        dryRun,
        issued: results.length,
        details: results,
      });
    } catch (error) {
      console.error("Credential backfill error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // ── Adoption Dashboard ───────────────────────────────────────────────
  // Platform-wide adoption overview
  app.get("/api/admin/adoption/overview", async (req, res) => {
    try {
      // Helper to extract rows from db.execute (node-postgres returns QueryResult)
      const rows = (r: any) => r.rows || r;
      const firstRow = (r: any) => (r.rows || r)[0];

      // Period support: 7d, 30d, 90d (default 30d)
      const periodParam = String(req.query.period || "30d");
      const periodDays = periodParam === "7d" ? 7 : periodParam === "90d" ? 90 : 30;
      const periodStart = new Date(Date.now() - periodDays * 24 * 60 * 60 * 1000);
      const prevPeriodStart = new Date(Date.now() - periodDays * 2 * 24 * 60 * 60 * 1000);

      // Total learners and login stats
      const learnerCounts = firstRow(await db.execute(sql`
        SELECT 
          COUNT(*) as total_learners,
          COUNT(CASE WHEN last_login_at IS NOT NULL THEN 1 END) as logged_in_once,
          COUNT(CASE WHEN last_login_at >= NOW() - INTERVAL '30 days' THEN 1 END) as active_30d,
          COUNT(CASE WHEN last_login_at >= NOW() - INTERVAL '7 days' THEN 1 END) as active_7d
        FROM learnhub.users WHERE role = 'learner'
      `));

      // Enrollment stats
      const enrollStats = firstRow(await db.execute(sql`
        SELECT
          COUNT(DISTINCT user_id) as learners_enrolled,
          COUNT(*) as total_enrollments,
          COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed,
          COUNT(CASE WHEN status = 'in_progress' THEN 1 END) as in_progress,
          COUNT(CASE WHEN status = 'not_started' THEN 1 END) as not_started,
          ROUND(AVG(CASE WHEN progress > 0 THEN progress END)::numeric, 1) as avg_progress
        FROM learnhub.cms_product_enrollments
      `));

      // Unit completion stats
      const unitStats = firstRow(await db.execute(sql`
        SELECT
          COUNT(DISTINCT user_id) as learners_with_units,
          COUNT(*) as total_unit_records,
          COUNT(CASE WHEN status = 'completed' THEN 1 END) as units_completed,
          COUNT(CASE WHEN status = 'in_progress' THEN 1 END) as units_in_progress
        FROM learnhub.cms_unit_progress
      `));

      // Assessment stats
      const assessStats = firstRow(await db.execute(sql`
        SELECT
          COUNT(DISTINCT user_id) as learners_assessed,
          COUNT(*) as total_attempts,
          COUNT(CASE WHEN passed = true THEN 1 END) as passed,
          COUNT(CASE WHEN passed = false THEN 1 END) as failed,
          ROUND(AVG(CASE WHEN percent_score > 0 THEN percent_score END)::numeric, 1) as avg_score
        FROM learnhub.assessment_attempts
      `));

      // Badge & cert counts
      const credStats = firstRow(await db.execute(sql`
        SELECT
          (SELECT COUNT(*) FROM learnhub.issued_badges) as badges_issued,
          (SELECT COUNT(DISTINCT user_id) FROM learnhub.issued_badges) as learners_with_badges,
          (SELECT COUNT(*) FROM learnhub.issued_certifications) as certs_issued,
          (SELECT COUNT(DISTINCT user_id) FROM learnhub.issued_certifications) as learners_with_certs
      `));

      // Period-over-period comparison deltas
      const deltas = firstRow(await db.execute(sql`
        SELECT
          (SELECT COUNT(DISTINCT user_id) FROM learnhub.activity_events
            WHERE event_type = 'login' AND created_at >= ${periodStart}) as logins_current,
          (SELECT COUNT(DISTINCT user_id) FROM learnhub.activity_events
            WHERE event_type = 'login' AND created_at >= ${prevPeriodStart} AND created_at < ${periodStart}) as logins_prev,
          (SELECT COUNT(*) FROM learnhub.cms_unit_progress
            WHERE status = 'completed' AND completed_at >= ${periodStart}) as units_current,
          (SELECT COUNT(*) FROM learnhub.cms_unit_progress
            WHERE status = 'completed' AND completed_at >= ${prevPeriodStart} AND completed_at < ${periodStart}) as units_prev,
          (SELECT COUNT(*) FROM learnhub.assessment_attempts
            WHERE submitted_at >= ${periodStart}) as attempts_current,
          (SELECT COUNT(*) FROM learnhub.assessment_attempts
            WHERE submitted_at >= ${prevPeriodStart} AND submitted_at < ${periodStart}) as attempts_prev,
          (SELECT COUNT(*) FROM learnhub.issued_badges
            WHERE issued_at >= ${periodStart}) as badges_current,
          (SELECT COUNT(*) FROM learnhub.issued_badges
            WHERE issued_at >= ${prevPeriodStart} AND issued_at < ${periodStart}) as badges_prev,
          (SELECT COUNT(*) FROM learnhub.cms_product_enrollments
            WHERE enrolled_at >= ${periodStart}) as enrollments_current,
          (SELECT COUNT(*) FROM learnhub.cms_product_enrollments
            WHERE enrolled_at >= ${prevPeriodStart} AND enrolled_at < ${periodStart}) as enrollments_prev
      `));

      // Weekly login trend — scale window to the period
      const loginTrendDays = Math.max(periodDays, 56);
      const loginTrend = await db.execute(sql`
        SELECT 
          TO_CHAR(DATE_TRUNC('week', created_at), 'DD Mon') as week,
          COUNT(DISTINCT user_id) as logins
        FROM learnhub.activity_events
        WHERE event_type = 'login' AND created_at >= NOW() - make_interval(days => ${loginTrendDays})
        GROUP BY DATE_TRUNC('week', created_at)
        ORDER BY DATE_TRUNC('week', created_at)
      `);

      // Daily activity trend — scale to period
      const activityTrend = await db.execute(sql`
        SELECT 
          TO_CHAR(created_at::date, 'DD Mon') as day,
          COUNT(*) as events,
          COUNT(DISTINCT user_id) as users
        FROM learnhub.activity_events
        WHERE created_at >= NOW() - make_interval(days => ${periodDays})
        GROUP BY created_at::date
        ORDER BY created_at::date
      `);

      // Top content by completions
      const topContent = await db.execute(sql`
        SELECT cu.title, COUNT(*) as completions
        FROM learnhub.cms_unit_progress cup
        JOIN learnhub.cms_learning_units cu ON cu.unit_id = cup.unit_id
        WHERE cup.status = 'completed'
        GROUP BY cu.title
        ORDER BY completions DESC
        LIMIT 10
      `);

      // Assessment performance by assessment
      const assessPerf = await db.execute(sql`
        SELECT ca.title,
          COUNT(*) as attempts,
          COUNT(CASE WHEN aa.passed = true THEN 1 END) as passes,
          ROUND(AVG(aa.percent_score)::numeric, 1) as avg_score
        FROM learnhub.assessment_attempts aa
        JOIN learnhub.cms_assessments ca ON ca.assessment_id = aa.assessment_id
        WHERE aa.status = 'submitted'
        GROUP BY ca.title
        ORDER BY attempts DESC
      `);

      res.json({
        learners: learnerCounts,
        enrollments: enrollStats,
        units: unitStats,
        assessments: assessStats,
        credentials: credStats,
        deltas,
        period: periodParam,
        loginTrend: rows(loginTrend),
        activityTrend: rows(activityTrend),
        topContent: rows(topContent),
        assessPerf: rows(assessPerf),
      });
    } catch (error) {
      console.error("Adoption overview error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Individual learner drill-down
  app.get("/api/admin/adoption/learners", async (req, res) => {
    try {
      const rows = await db.execute(sql`
        SELECT 
          u.id, u.username, u.name, u.email, u.department, u.job_title,
          u.last_login_at, u.created_at,
          COALESCE(up.total_points, 0) as total_points,
          COALESCE(up.level, 1) as level,
          COALESCE(up.current_streak, 0) as current_streak,
          (SELECT COUNT(*) FROM learnhub.cms_product_enrollments WHERE user_id = u.id) as courses_enrolled,
          (SELECT COUNT(*) FROM learnhub.cms_unit_progress WHERE user_id = u.id AND status = 'completed') as units_completed,
          (SELECT COUNT(*) FROM learnhub.cms_unit_progress WHERE user_id = u.id) as units_touched,
          (SELECT COUNT(*) FROM learnhub.assessment_attempts WHERE user_id = u.id) as assessment_attempts,
          (SELECT COUNT(*) FROM learnhub.assessment_attempts WHERE user_id = u.id AND passed = true) as assessments_passed,
          (SELECT ROUND(AVG(percent_score)::numeric, 1) FROM learnhub.assessment_attempts WHERE user_id = u.id AND percent_score > 0) as avg_score,
          (SELECT COUNT(*) FROM learnhub.issued_badges WHERE user_id = u.id) as badges_earned,
          (SELECT COUNT(*) FROM learnhub.issued_certifications WHERE user_id = u.id) as certs_earned,
          (SELECT COUNT(*) FROM learnhub.cms_path_progress WHERE user_id = u.id) as paths_subscribed,
          (SELECT COUNT(*) FROM learnhub.cms_path_progress WHERE user_id = u.id AND progress_percent >= 100) as paths_completed
        FROM learnhub.users u
        LEFT JOIN learnhub.user_points up ON up.user_id = u.id
        WHERE u.role = 'learner'
        ORDER BY u.name
      `);
      res.json((rows as any).rows || rows);
    } catch (error) {
      console.error("Adoption learners error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Individual learner detail
  app.get("/api/admin/adoption/learners/:userId", async (req, res) => {
    try {
      const { userId } = req.params;

      // Helper to extract rows from db.execute (node-postgres returns QueryResult)
      const rows = (r: any) => r.rows || r;
      const firstRow = (r: any) => (r.rows || r)[0];

      // Basic info
      const learner = firstRow(await db.execute(sql`
        SELECT u.id, u.username, u.name, u.email, u.department, u.job_title,
          u.last_login_at, u.created_at,
          COALESCE(up.total_points, 0) as total_points,
          COALESCE(up.level, 1) as level,
          COALESCE(up.current_streak, 0) as current_streak,
          COALESCE(up.longest_streak, 0) as longest_streak
        FROM learnhub.users u
        LEFT JOIN learnhub.user_points up ON up.user_id = u.id
        WHERE u.id = ${userId}
      `));
      if (!learner) return res.status(404).json({ error: "Learner not found" });

      // Enrollments
      const enrollments = await db.execute(sql`
        SELECT cpe.status, cpe.progress, cpe.score,
          cp.title as course_title, cpe.enrolled_at, cpe.completed_at
        FROM learnhub.cms_product_enrollments cpe
        LEFT JOIN learnhub.cms_products cp ON cp.product_id = cpe.product_id
        WHERE cpe.user_id = ${userId}
        ORDER BY cpe.enrolled_at DESC
      `);

      // Unit progress
      const units = await db.execute(sql`
        SELECT cup.status, cup.progress_percent, cup.time_spent_secs,
          cu.title as unit_title, cup.completed_at
        FROM learnhub.cms_unit_progress cup
        LEFT JOIN learnhub.cms_learning_units cu ON cu.unit_id = cup.unit_id
        WHERE cup.user_id = ${userId}
        ORDER BY cup.last_accessed_at DESC NULLS LAST
      `);

      // Path progress
      const paths = await db.execute(sql`
        SELECT cpp.progress_percent, cpp.units_completed, cpp.total_units,
          clp.title as path_title, cpp.completed_at
        FROM learnhub.cms_path_progress cpp
        LEFT JOIN learnhub.cms_learning_paths clp ON clp.path_id = cpp.path_id
        WHERE cpp.user_id = ${userId}
        ORDER BY cpp.last_accessed_at DESC NULLS LAST
      `);

      // Assessment attempts
      const assessments = await db.execute(sql`
        SELECT aa.attempt_number, aa.status, aa.score, aa.max_score,
          aa.percent_score, aa.passed, aa.time_spent_secs,
          ca.title as assessment_title, aa.submitted_at
        FROM learnhub.assessment_attempts aa
        LEFT JOIN learnhub.cms_assessments ca ON ca.assessment_id = aa.assessment_id
        WHERE aa.user_id = ${userId}
        ORDER BY aa.submitted_at DESC NULLS LAST
      `);

      // Badges
      const badges = await db.execute(sql`
        SELECT ib.issued_at, cb.title as badge_name, cb.points, cb.tier, cb.category
        FROM learnhub.issued_badges ib
        LEFT JOIN learnhub.cms_badges cb ON cb.badge_id = ib.badge_id
        WHERE ib.user_id = ${userId}
        ORDER BY ib.issued_at DESC
      `);

      // Certifications
      const certifications = await db.execute(sql`
        SELECT ic.issued_at, ic.certificate_number, ic.expires_at,
          cc.title as cert_title
        FROM learnhub.issued_certifications ic
        LEFT JOIN learnhub.cms_certifications cc ON cc.cert_id = ic.cert_id
        WHERE ic.user_id = ${userId}
        ORDER BY ic.issued_at DESC
      `);

      // Recent activity (last 20)
      const activity = await db.execute(sql`
        SELECT event_type, entity_type, entity_name, created_at
        FROM learnhub.activity_events
        WHERE user_id = ${userId}
        ORDER BY created_at DESC
        LIMIT 20
      `);

      // Daily activity trend for this learner (last 30 days)
      const activityTrend = await db.execute(sql`
        SELECT 
          TO_CHAR(created_at::date, 'DD Mon') as day,
          COUNT(*) as events,
          COUNT(DISTINCT event_type) as event_types
        FROM learnhub.activity_events
        WHERE user_id = ${userId}
          AND created_at >= NOW() - INTERVAL '30 days'
        GROUP BY created_at::date
        ORDER BY created_at::date
      `);

      // Weekly summary for this learner (last 8 weeks)
      const weeklyTrend = await db.execute(sql`
        SELECT
          TO_CHAR(DATE_TRUNC('week', created_at), 'DD Mon') as week,
          COUNT(*) as events,
          COUNT(DISTINCT event_type) as event_types
        FROM learnhub.activity_events
        WHERE user_id = ${userId}
          AND created_at >= NOW() - INTERVAL '56 days'
        GROUP BY DATE_TRUNC('week', created_at)
        ORDER BY DATE_TRUNC('week', created_at)
      `);

      res.json({
        learner,
        enrollments: rows(enrollments),
        units: rows(units),
        paths: rows(paths),
        assessments: rows(assessments),
        badges: rows(badges),
        certifications: rows(certifications),
        activity: rows(activity),
        activityTrend: rows(activityTrend),
        weeklyTrend: rows(weeklyTrend),
      });
    } catch (error) {
      console.error("Learner detail error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });
}
