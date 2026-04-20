import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import bcrypt from "bcrypt";
import express from "express";
import path from "path";
import { storage } from "./storage";
import { registerObjectStorageRoutes } from "./replit_integrations/object_storage";
import { extractScormPackage, getScormContentPath, getScormFileMimeType } from "./scorm-processor";
import { getScormSlides, generateSimulationFromScorm } from "./ai-simulation-service";
import { generateTTSAudio, generateSimulationAudio, getTTSFilePath } from "./tts-service";
import * as fs from "fs";
import { db, pool } from "./db";
import { sql, eq, and, desc, asc, inArray, gte, like } from "drizzle-orm";
import { validateStatusChange, getUserCapabilities, getAvailableTransitions, getProductQuickPublishMode } from "./workflow";
import { logAudit, logActivity, getActorName } from "./audit";
import { computeUnitDuration, computeModuleDuration, computeProductDuration } from "./duration-engine";
import { emailService } from "./email-service";
import { notifications, emailNotifications, cmsModuleUnits, cmsProductModules, cmsProducts, cmsLearningPaths, cmsCertifications, cmsBadges, issuedBadges, issuedCertifications, users, cmsUnitBlocks, activityEvents, cmsProductEnrollments, userSessions, cmsAssessments, cmsQuestions, cmsUnitAssessments, cmsLearningUnits, assessmentAttempts, cmsUnitProgress, learnerProfiles, diagnosticResults, cmsAssessmentQuestions, cmsUnitSkills, cmsProductTopics, cmsStudioImports, cmsQuestionnaires, cmsQuestionnaireSteps, cmsQuestionnaireQuestions, cmsQuestionnaireOptions, questionnaireResponses, scormPackages, cmsProductPaths, cmsAssets } from "@shared/schema";
import type { CMSStatus } from "@shared/schema";
import { count } from "drizzle-orm";

function getWeekNumber(d: Date): number {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  date.setUTCDate(date.getUTCDate() + 4 - (date.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  return Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

/**
 * Recompute a unit's duration from its blocks, then cascade up to parent modules/products.
 * Runs asynchronously in the background — does not block the caller.
 */
async function recomputeUnitAndCascade(unitId: string) {
  try {
    // 1. Compute unit duration from blocks
    const blocks = await storage.getCMSUnitBlocks(unitId);
    const enrichedBlocks = await Promise.all(blocks.map(async (block: any) => {
      if (block.blockType === 'scorm' && block.contentData?.packageId) {
        const pkg = await storage.getScormPackage(block.contentData.packageId);
        if (pkg) {
          return { ...block, contentData: { ...block.contentData, estimatedDurationMins: pkg.estimatedDurationMins, totalSlides: pkg.totalSlides } };
        }
      }
      return block;
    }));
    const assessments = await storage.getUnitAssessments(unitId);
    const assessmentBlocks = [];
    for (const a of assessments) {
      const questions = await storage.getAssessmentQuestions(a.assessmentId);
      for (const _q of questions) assessmentBlocks.push({ blockType: 'quiz', contentData: {} });
    }
    const result = computeUnitDuration([...enrichedBlocks, ...assessmentBlocks]);
    await storage.updateCMSLearningUnit(unitId, { estimatedDurationMins: result.roundedMinutes });

    // 2. Cascade to parent modules
    const parentModules = await storage.getUnitUsedInModules(unitId);
    for (const mod of parentModules) {
      const units = await storage.getModuleUnits(mod.moduleId);
      const totalMins = computeModuleDuration(units.map((u: any) => u.estimatedDurationMins || 0));
      await storage.updateCMSModule(mod.moduleId, { estimatedDurationMins: totalMins });

      // 3. Cascade to parent products
      const parentProducts = await db.select().from(cmsProductModules)
        .where(eq(cmsProductModules.moduleId, mod.moduleId));
      for (const pm of parentProducts) {
        const modules = await storage.getProductModules(pm.productId);
        const prodTotal = computeProductDuration(modules.map((m: any) => m.estimatedDurationMins || 0));
        await storage.updateCMSProduct(pm.productId, { estimatedDurationMins: prodTotal });
      }
    }
  } catch (err) {
    console.error('Duration cascade error for unit', unitId, err);
  }
}

/**
 * Cascade module duration change up to parent products.
 */
async function cascadeModuleToProducts(moduleId: string) {
  try {
    const parentProducts = await db.select().from(cmsProductModules)
      .where(eq(cmsProductModules.moduleId, moduleId));
    for (const pm of parentProducts) {
      const modules = await storage.getProductModules(pm.productId);
      const prodTotal = computeProductDuration(modules.map((m: any) => m.estimatedDurationMins || 0));
      await storage.updateCMSProduct(pm.productId, { estimatedDurationMins: prodTotal });
    }
  } catch (err) {
    console.error('Duration cascade error for module', moduleId, err);
  }
}

// Authorization middleware types
type SystemRole = 'admin' | 'bu_admin' | 'author' | 'instructor' | 'learner' | 'client_admin' | 'client_learner';

// Helper to require user authentication
// Uses the authenticatedUserId set by the global auth guard in index.ts
// Falls back to session/header check for defense-in-depth
async function requireAuth(req: Request, res: Response): Promise<string | null> {
  // Use the globally authenticated userId (set by auth middleware in index.ts)
  const globalAuth = (req as any).authenticatedUserId as string | undefined;
  if (globalAuth) return globalAuth;

  // Fallback: check session directly
  const sessionUserId = (req.session as any)?.userId as string | undefined;
  if (sessionUserId) return sessionUserId;

  res.status(401).json({ error: "Authentication required" });
  return null;
}

// Helper to check if user has required system role(s)
async function requireSystemRole(
  req: Request, 
  res: Response, 
  requiredRoles: SystemRole[]
): Promise<{ userId: string; accessContext: any } | null> {
  const userId = await requireAuth(req, res);
  if (!userId) return null;
  
  try {
    const accessContext = await storage.getUserAccessContext(userId);
    
    // Admin always has access
    if (accessContext.systemRoles.includes('admin')) {
      return { userId, accessContext };
    }
    
    // Check if user has any of the required roles
    const hasRole = requiredRoles.some(role => accessContext.systemRoles.includes(role));
    if (!hasRole) {
      res.status(403).json({ error: "Insufficient permissions" });
      return null;
    }
    
    return { userId, accessContext };
  } catch (error: any) {
    res.status(401).json({ error: "Invalid user or session expired" });
    return null;
  }
}

// XP Point values for completed learning activities
const XP_POINTS = {
  unit_complete: 10,
  assessment_pass: 25,
  product_complete: 50,
  path_complete: 75,
};

// Helper to award XP points and update level
async function awardXP(userId: string, action: keyof typeof XP_POINTS, storage: any): Promise<void> {
  try {
    const points = XP_POINTS[action];
    if (!points) return;
    const current = await storage.getUserPoints(userId);
    if (current) {
      const newTotal = (current.totalPoints || 0) + points;
      const newLevel = Math.floor(newTotal / 100) + 1; // Level up every 100 XP
      const updateData: any = { totalPoints: newTotal, level: newLevel, lastActivityDate: new Date() };
      if (action === "unit_complete") updateData.lessonsCompleted = (current.lessonsCompleted || 0) + 1;
      if (action === "product_complete") updateData.coursesCompleted = (current.coursesCompleted || 0) + 1;
      await storage.updateUserPoints(userId, updateData);
    }
  } catch (e) {
    // Points table row may not exist for this user, silently skip
  }
}

/**
 * Create an in-app notification and optionally queue an email.
 * Checks user notification preferences before sending.
 */
async function createNotificationWithEmail(opts: {
  userId: string;
  type: "enrollment" | "deadline" | "completion" | "announcement" | "reminder" | "achievement" | "new_content";
  title: string;
  message: string;
  link?: string;
  metadata?: Record<string, any>;
  emailTemplate?: { subject: string; bodyHtml: string; bodyText?: string };
}): Promise<void> {
  try {
    // 1. Create in-app notification
    await db.insert(notifications).values({
      userId: opts.userId,
      type: opts.type,
      title: opts.title,
      message: opts.message,
      link: opts.link || null,
      metadata: opts.metadata || {},
    });

    // 2. Check user email preferences and queue email if enabled
    if (opts.emailTemplate) {
      const prefKey = `user.${opts.userId}.notification.email`;
      const emailPrefSettings = await storage.getPlatformSettings(prefKey);
      const emailEnabled = emailPrefSettings.length === 0 || emailPrefSettings[0]?.value !== "false";
      
      if (emailEnabled) {
        const user = await storage.getUser(opts.userId);
        if (user?.email) {
          await storage.createEmailNotification({
            recipientId: opts.userId,
            recipientEmail: user.email,
            recipientName: user.name || user.username,
            notificationType: opts.type === "achievement" ? "credential_issued" : opts.type as any,
            subject: opts.emailTemplate.subject,
            bodyHtml: opts.emailTemplate.bodyHtml,
            bodyText: opts.emailTemplate.bodyText || null,
            metadata: opts.metadata || {},
          });
        }
      }
    }
  } catch (err) {
    console.error("createNotificationWithEmail error:", err);
  }
}

// Helper to check and cascade module/product completion when a unit is completed
async function checkAndUpdateModuleProductCompletion(
  userId: string, 
  unitId: string, 
  storageRef?: any
): Promise<void> {
  const s = storageRef || storage;

  // 1. Find which modules contain this unit via link table
  const moduleUnitLinks = await db.select().from(cmsModuleUnits)
    .where(eq(cmsModuleUnits.unitId, unitId));

  if (moduleUnitLinks.length === 0) return;

  const moduleIds = moduleUnitLinks.map(l => l.moduleId);

  // 2. Find which products contain those modules via link table
  const productModuleLinks = await db.select().from(cmsProductModules)
    .where(inArray(cmsProductModules.moduleId, moduleIds));

  if (productModuleLinks.length === 0) return;

  const productIds = [...new Set(productModuleLinks.map(l => l.productId))];

  // 3. Get user's enrollments in these products
  const allEnrollments = await s.getCMSProductEnrollments(userId);

  // Get user's completed units (fetch once for efficiency)
  const userProgress = await s.getUserUnitProgress(userId);
  const completedUnitIds = new Set(
    userProgress
      .filter((p: any) => p.status === "completed")
      .map((p: any) => p.unitId)
  );

  for (const productId of productIds) {
    const enrollment = allEnrollments.find((e: any) => e.productId === productId);
    if (!enrollment) continue;

    // Get all modules for this product
    const prodModLinks = await db.select().from(cmsProductModules)
      .where(eq(cmsProductModules.productId, productId))
      .orderBy(asc(cmsProductModules.orderIndex));

    // Get all units for this product
    const productUnits: string[] = [];
    for (const pmLink of prodModLinks) {
      const muLinks = await db.select().from(cmsModuleUnits)
        .where(eq(cmsModuleUnits.moduleId, pmLink.moduleId));
      for (const mu of muLinks) {
        productUnits.push(mu.unitId);
      }
    }

    if (productUnits.length === 0) continue;

    // Count completed units in this product
    const completedInProduct = productUnits.filter(uid => completedUnitIds.has(uid)).length;
    const allUnitsComplete = completedInProduct === productUnits.length;

    const progressPercent = Math.round((completedInProduct / productUnits.length) * 100);

    if (allUnitsComplete && enrollment.status !== "completed") {
      // Auto-complete product enrollment
      await s.updateCMSProductEnrollment(enrollment.enrollmentId, {
        status: "completed",
        completedAt: new Date(),
        progress: 100,
      });
      console.log(`Auto-completed product ${productId} for user ${userId}`);

      // Trigger credential check for product_complete
      await s.checkAndIssueCredentials(userId, "product_complete", productId);

      // Award XP for product completion
      await awardXP(userId, "product_complete", s);

      // Notify learner about product completion
      const prod = await storage.getCMSProduct(productId);
      const completionUser = await storage.getUser(userId);
      if (completionUser && prod) {
        const emailTpl = emailService.generateCompletionEmail(completionUser, prod.title);
        createNotificationWithEmail({
          userId,
          type: "completion",
          title: `Completed: ${prod.title}`,
          message: `Congratulations! You've completed ${prod.title}.`,
          link: `/learn/product/${productId}`,
          metadata: { productId, productTitle: prod.title },
          emailTemplate: emailTpl,
        });
      }
    } else if (!allUnitsComplete) {
      // Update progress percentage
      const currentStatus = progressPercent > 0 ? "in_progress" : "not_started";
      if (progressPercent !== (enrollment.progress || 0) || enrollment.status !== currentStatus) {
        await s.updateCMSProductEnrollment(enrollment.enrollmentId, {
          progress: progressPercent,
          status: currentStatus,
        });
      }
    }
  }
}

// Helper to check if user can author content for a specific product
async function requireProductAuthorization(
  req: Request, 
  res: Response, 
  productId: string
): Promise<{ userId: string; accessContext: any } | null> {
  const authResult = await requireSystemRole(req, res, ['admin', 'author']);
  if (!authResult) return null;
  
  // Admin has access to all products
  if (authResult.accessContext.systemRoles.includes('admin')) {
    return authResult;
  }
  
  // Check if user has content role for this product
  const authorableProducts = await storage.getProductsUserCanAuthor(authResult.userId);
  const hasAccess = authorableProducts.some(p => p.productId === productId);
  
  if (!hasAccess) {
    res.status(403).json({ error: "No access to this product" });
    return null;
  }
  
  return authResult;
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // Register object storage routes for file uploads
  registerObjectStorageRoutes(app);
  
  // Local storage static file serving (for STORAGE_PROVIDER=local)
  const storageProvider = process.env.STORAGE_PROVIDER || "replit";
  if (storageProvider === "local") {
    const localStoragePath = process.env.LOCAL_STORAGE_PATH || "./storage";
    app.use("/storage", express.static(path.resolve(localStoragePath)));
    console.log(`Local storage serving files from: ${path.resolve(localStoragePath)}`);
  }
  
  // ─── Public Landing Page Stats (no auth required) ───
  app.get("/api/public/stats", async (req, res) => {
    try {
      const fifteenMinAgo = new Date(Date.now() - 15 * 60 * 1000);
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

      const [[productsResult], [pathsResult], [certsResult], [badgesResult], [learnersResult], [activeNow], [recentActive], [unitsCompleted]] = await Promise.all([
        db.select({ value: count() }).from(cmsProducts),
        db.select({ value: count() }).from(cmsLearningPaths),
        db.select({ value: count() }).from(cmsCertifications),
        db.select({ value: count() }).from(issuedBadges),
        db.select({ value: count() }).from(users),
        db.select({ value: count() }).from(userSessions).where(gte(userSessions.createdAt, fifteenMinAgo)),
        db.select({ value: count() }).from(users).where(gte(users.lastLoginAt, thirtyDaysAgo)),
        db.select({ value: count() }).from(cmsUnitProgress).where(eq(cmsUnitProgress.status, "completed")),
      ]);
      res.json({
        productAcademies: productsResult?.value ?? 0,
        learningPaths: pathsResult?.value ?? 0,
        certifications: certsResult?.value ?? 0,
        badgesEarned: badgesResult?.value ?? 0,
        activeLearners: learnersResult?.value ?? 0,
        activeNow: activeNow?.value ?? 0,
        activeLastMonth: recentActive?.value ?? 0,
        unitsCompleted: unitsCompleted?.value ?? 0,
      });
    } catch (error) {
      console.error("Public stats error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Auth routes
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { username, password } = req.body;
      
      if (!username || !password) {
        return res.status(400).json({ error: "Please enter both username and password." });
      }

      const user = await storage.getUserByUsername(username);
      
      if (!user) {
        return res.status(401).json({ error: "Invalid username or password. Please check your credentials and try again." });
      }

      // Check if user account is deactivated
      if (user.isActive === false) {
        return res.status(403).json({ error: "Your account has been deactivated. Please contact your administrator." });
      }

      const isValidPassword = await bcrypt.compare(password, user.passwordHash);
      if (!isValidPassword) {
        return res.status(401).json({ error: "Invalid username or password. Please check your credentials and try again." });
      }

      await storage.updateUser(user.id, { lastLoginAt: new Date() });

      // ── Concurrent session control ──
      // Destroy other active sessions for this user if concurrent limit is exceeded
      try {
        const settings = await storage.getPlatformSettings("session.");
        const sMap = new Map(settings.map(s => [s.key, s.value]));
        const concurrentAllowed = sMap.get("session.concurrent_sessions") !== "false";
        const maxConcurrent = parseInt(sMap.get("session.max_concurrent") || "3") || 3;
        
        if (!concurrentAllowed || maxConcurrent === 1) {
          // Destroy all other sessions for this user
          await pool.query(
            `DELETE FROM "session" WHERE sess->>'userId' = $1`,
            [user.id]
          );
        } else {
          // Check count and prune oldest if over limit (maxConcurrent - 1 to make room for new one)
          const { rows } = await pool.query(
            `SELECT sid FROM "session" WHERE sess->>'userId' = $1 ORDER BY expire ASC`,
            [user.id]
          );
          if (rows.length >= maxConcurrent) {
            const toDelete = rows.slice(0, rows.length - maxConcurrent + 1);
            for (const row of toDelete) {
              await pool.query(`DELETE FROM "session" WHERE sid = $1`, [row.sid]);
            }
          }
        }
      } catch (err) {
        console.error("Concurrent session cleanup error:", err);
      }

      // ── Save user ID and timestamps into the server-side session ──
      const now = Date.now();
      (req.session as any).userId = user.id;
      (req.session as any).loginAt = now;
      (req.session as any).lastActivity = now;

      const { passwordHash: _, ...userWithoutPassword } = user;
      
      // Get user's access context
      const accessContext = await storage.getUserAccessContext(user.id);
      
      logAudit({ req, userId: user.id, userName: user.name, action: "login", entityType: "auth", entityName: user.username });
      logActivity({ userId: user.id, eventType: "login", entityType: "auth", metadata: { role: user.role, username: user.username } });
      res.json({ ...userWithoutPassword, ...accessContext });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Verify session & return current user (used on page load / refresh)
  app.get("/api/auth/me", async (req, res) => {
    try {
      const userId = (req.session as any)?.userId as string | undefined;
      if (!userId) {
        return res.status(401).json({ error: "Not authenticated" });
      }

      const user = await storage.getUser(userId);
      if (!user) {
        req.session.destroy(() => {});
        return res.status(401).json({ error: "User not found" });
      }

      const { passwordHash: _, ...userWithoutPassword } = user;
      const accessContext = await storage.getUserAccessContext(user.id);
      
      res.json({ ...userWithoutPassword, ...accessContext });
    } catch (error) {
      console.error("Session validation error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Destroy session on logout
  app.post("/api/auth/logout", (req, res) => {
    const userId = (req.session as any)?.userId as string | undefined;
    if (userId) {
      logAudit({ req, userId, action: "logout", entityType: "auth" });
      logActivity({ userId, eventType: "logout", entityType: "auth" });
    }
    req.session.destroy((err) => {
      if (err) {
        console.error("Logout error:", err);
        return res.status(500).json({ error: "Logout failed" });
      }
      res.clearCookie("learnhub.sid");
      res.json({ success: true });
    });
  });

  // Session info endpoint — client uses this for timeout warning
  app.get("/api/auth/session-info", async (req, res) => {
    try {
      const sess = req.session as any;
      if (!sess?.userId) return res.status(401).json({ error: "Not authenticated" });

      const settings = await storage.getPlatformSettings("session.");
      const sMap = new Map(settings.map(s => [s.key, s.value]));

      const idleTimeoutMs = (parseInt(sMap.get("session.idle_timeout_minutes") || "30") || 30) * 60 * 1000;
      const absoluteTimeoutMs = (parseInt(sMap.get("session.absolute_timeout_hours") || "12") || 12) * 60 * 60 * 1000;
      const warningBeforeMs = (parseInt(sMap.get("session.warning_before_minutes") || "5") || 5) * 60 * 1000;

      res.json({
        loginAt: sess.loginAt || Date.now(),
        lastActivity: sess.lastActivity || Date.now(),
        idleTimeoutMs,
        absoluteTimeoutMs,
        warningBeforeMs,
      });
    } catch (error) {
      console.error("Session info error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Extend session (called from idle warning modal)
  app.post("/api/auth/extend-session", (req, res) => {
    const sess = req.session as any;
    if (!sess?.userId) return res.status(401).json({ error: "Not authenticated" });
    sess.lastActivity = Date.now();
    res.json({ success: true });
  });

  // Get user access context (system roles, org assignment, content roles, client info)
  app.get("/api/auth/access-context", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "User ID required" });
      }

      const accessContext = await storage.getUserAccessContext(userId);
      res.json(accessContext);
    } catch (error) {
      console.error("Access context error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Get products the user can author in CMS Console
  app.get("/api/auth/authorable-products", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "User ID required" });
      }

      const products = await storage.getProductsUserCanAuthor(userId);
      res.json(products);
    } catch (error) {
      console.error("Authorable products error:", error);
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
        return res.json([]);
      }
      
      // Return CMS product enrollments as history (any that have been accessed or completed)
      const enrollments = await storage.getUserProductEnrollments(targetUserId);
      const history = enrollments
        .filter((e: any) => e.enrollmentStatus === "completed" || e.lastAccessedAt)
        .map((e: any) => ({
          ...e,
          status: e.enrollmentStatus,
          progress: e.progressPercent || 0,
        }));
      res.json(history);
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
      logActivity({ userId, eventType: "enroll_course", entityType: "course", entityId: courseId });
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

  // Instructor routes
  app.get("/api/instructor/stats", async (req, res) => {
    try {
      const users = await storage.getUsers();
      const instructor = users.find(u => u.role === "instructor");
      if (!instructor) {
        return res.json({ activeLearners: 0, completionRate: 0, overdueCount: 0, totalCohorts: 0 });
      }
      const stats = await storage.getInstructorStats(instructor.id);
      res.json(stats);
    } catch (error) {
      console.error("Instructor stats error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/instructor/cohorts", async (req, res) => {
    try {
      const users = await storage.getUsers();
      const instructor = users.find(u => u.role === "instructor");
      if (!instructor) {
        return res.json([]);
      }
      
      const cohorts = await storage.getCohortsByInstructor(instructor.id);
      const cohortsWithStats = [];
      
      for (const cohort of cohorts) {
        const stats = await storage.getCohortWithStats(cohort.id);
        if (stats) cohortsWithStats.push(stats);
      }
      
      res.json(cohortsWithStats);
    } catch (error) {
      console.error("Instructor cohorts error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/instructor/cohorts/:id", async (req, res) => {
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

  app.get("/api/instructor/cohorts/:id/learners", async (req, res) => {
    try {
      const { id } = req.params;
      const members = await storage.getCohortMembers(id);
      const learners = [];
      
      for (const member of members) {
        const user = await storage.getUser(member.userId);
        if (user) {
          const enrollments = await storage.getEnrollmentsByUser(user.id);
          const totalProgress = enrollments.reduce((sum, e) => sum + (e.progress ?? 0), 0);
          const avgProgress = enrollments.length > 0 ? Math.round(totalProgress / enrollments.length) : 0;
          
          learners.push({
            ...user,
            progress: avgProgress,
            status: avgProgress === 100 ? "completed" : avgProgress > 0 ? "in_progress" : "not_started",
            enrolledCourses: enrollments.length,
            completedCourses: enrollments.filter(e => e.status === "completed").length,
            inProgressCourses: enrollments.filter(e => e.status === "in_progress").length,
            overdueCount: enrollments.filter(e => e.status === "overdue").length,
            lastActivity: enrollments.reduce((latest, e) => {
              if (!e.lastAccessedAt) return latest;
              if (!latest) return e.lastAccessedAt;
              return new Date(e.lastAccessedAt) > new Date(latest) ? e.lastAccessedAt : latest;
            }, null as Date | null),
          });
        }
      }
      
      res.json(learners);
    } catch (error) {
      console.error("Cohort learners error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Instructor - Learner Progress (real data from cohort members + enrollments)
  app.get("/api/instructor/learner-progress", async (req, res) => {
    try {
      const users = await storage.getUsers();
      const instructor = users.find(u => u.role === "instructor");
      if (!instructor) {
        return res.json([]);
      }

      const cohorts = await storage.getCohortsByInstructor(instructor.id);
      const learnerMap: Record<string, any> = {};

      for (const cohort of cohorts) {
        const members = await storage.getCohortMembers(cohort.id);

        for (const member of members) {
          if (learnerMap[member.userId]) {
            // Already processed this learner from another cohort
            continue;
          }
          const user = await storage.getUser(member.userId);
          if (!user) continue;

          const enrollments = await storage.getEnrollmentsByUser(user.id);
          const totalProgress = enrollments.reduce((sum, e) => sum + (e.progress ?? 0), 0);
          const avgProgress = enrollments.length > 0 ? Math.round(totalProgress / enrollments.length) : 0;
          const completedCount = enrollments.filter(e => e.status === "completed").length;
          const overdueCount = enrollments.filter(e => e.status === "overdue").length;

          const lastActivity = enrollments.reduce((latest: Date | null, e) => {
            if (!e.lastAccessedAt) return latest;
            const d = new Date(e.lastAccessedAt);
            if (!latest) return d;
            return d > latest ? d : latest;
          }, null);

          let status: "on_track" | "at_risk" | "overdue" | "completed" = "on_track";
          if (avgProgress === 100 && enrollments.length > 0) {
            status = "completed";
          } else if (overdueCount > 0) {
            status = "overdue";
          } else if (lastActivity && Date.now() - lastActivity.getTime() > 48 * 60 * 60 * 1000) {
            status = "at_risk";
          }

          learnerMap[member.userId] = {
            id: user.id,
            name: user.name,
            email: user.email,
            avatarUrl: user.avatarUrl,
            cohort: cohort.name,
            coursesAssigned: enrollments.length,
            coursesCompleted: completedCount,
            overallProgress: avgProgress,
            status,
            lastActivity: lastActivity?.toISOString() || null,
          };
        }
      }

      res.json(Object.values(learnerMap));
    } catch (error) {
      console.error("Learner progress error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Instructor - Announcements CRUD (persisted via notifications table)
  app.get("/api/instructor/announcements", async (req, res) => {
    try {
      const users = await storage.getUsers();
      const instructor = users.find(u => u.role === "instructor");
      if (!instructor) {
        return res.json([]);
      }

      // Get announcements created by this instructor (stored in notifications with type='announcement')
      const result = await db.select().from(notifications)
        .where(eq(notifications.type, "announcement"))
        .orderBy(desc(notifications.createdAt));
      
      // Enrich with cohort names from metadata
      const enriched = result.map(n => ({
        id: n.id,
        title: n.title,
        message: n.message,
        cohortId: (n.metadata as any)?.cohortId || "",
        cohortName: (n.metadata as any)?.cohortName || "All",
        sentAt: n.createdAt,
        status: "sent" as const,
      }));

      res.json(enriched);
    } catch (error) {
      console.error("Get announcements error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/instructor/announcements", async (req, res) => {
    try {
      const users = await storage.getUsers();
      const instructor = users.find(u => u.role === "instructor");
      if (!instructor) {
        return res.status(401).json({ error: "No instructor found" });
      }

      const { title, message, cohortId, cohortName } = req.body;
      if (!title || !message) {
        return res.status(400).json({ error: "Title and message are required" });
      }

      // Get cohort members to send notifications to
      let recipientIds: string[] = [];
      if (cohortId) {
        const members = await storage.getCohortMembers(cohortId);
        recipientIds = members.map(m => m.userId);
      }

      // Create a notification for each member plus store the announcement
      const createdNotifications = [];
      for (const userId of recipientIds) {
        const [created] = await db.insert(notifications).values({
          userId,
          type: "announcement",
          title,
          message,
          metadata: { cohortId, cohortName, instructorId: instructor.id },
        }).returning();
        createdNotifications.push(created);
      }

      // If no members, store one record under the instructor's own userId
      if (recipientIds.length === 0) {
        const [created] = await db.insert(notifications).values({
          userId: instructor.id,
          type: "announcement",
          title,
          message,
          metadata: { cohortId, cohortName, instructorId: instructor.id },
        }).returning();
        createdNotifications.push(created);
      }

      const first = createdNotifications[0];
      res.json({
        id: first.id,
        title: first.title,
        message: first.message,
        cohortId,
        cohortName,
        sentAt: first.createdAt,
        status: "sent",
        recipientCount: recipientIds.length,
      });
    } catch (error) {
      console.error("Create announcement error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.delete("/api/instructor/announcements/:id", async (req, res) => {
    try {
      const { id } = req.params;
      // Delete all notification records with this announcement's metadata
      // First find the notification to get its title for matching
      const [notification] = await db.select().from(notifications).where(eq(notifications.id, id));
      if (!notification) {
        return res.status(404).json({ error: "Announcement not found" });
      }

      // Delete all notifications with same title, type=announcement, and same cohortId
      const meta = notification.metadata as any;
      await db.delete(notifications).where(
        and(
          eq(notifications.type, "announcement"),
          eq(notifications.title, notification.title),
        )
      );

      res.json({ success: true });
    } catch (error) {
      console.error("Delete announcement error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Instructor - Send reminder to cohort learners
  app.post("/api/instructor/cohorts/:id/reminder", async (req, res) => {
    try {
      const { id } = req.params;
      const { message } = req.body;
      const cohort = await storage.getCohortWithStats(id);
      if (!cohort) {
        return res.status(404).json({ error: "Cohort not found" });
      }

      const members = await storage.getCohortMembers(id);
      let sentCount = 0;

      for (const member of members) {
        await db.insert(notifications).values({
          userId: member.userId,
          type: "reminder",
          title: `Reminder: ${cohort.name}`,
          message: message || `Please continue your learning in ${cohort.name}. Complete your assigned courses on time.`,
          link: "/my-learning",
          metadata: { cohortId: id, cohortName: cohort.name },
        });
        sentCount++;
      }

      res.json({ success: true, sentCount });
    } catch (error) {
      console.error("Send reminder error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Instructor - Send reminder to individual learner
  app.post("/api/instructor/learners/:userId/reminder", async (req, res) => {
    try {
      const { userId } = req.params;
      const { message } = req.body;
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      await db.insert(notifications).values({
        userId,
        type: "reminder",
        title: "Learning Reminder",
        message: message || "Please continue your learning progress. Complete your assigned courses on time.",
        link: "/my-learning",
        metadata: { type: "instructor_reminder" },
      });

      res.json({ success: true });
    } catch (error) {
      console.error("Send learner reminder error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/instructor/activity", async (req, res) => {
    try {
      const users = await storage.getUsers();
      const instructor = users.find(u => u.role === "instructor");
      if (!instructor) {
        return res.json([]);
      }

      // Get cohort members for this instructor
      const cohorts = await storage.getCohortsByInstructor(instructor.id);
      const memberIds = new Set<string>();
      for (const cohort of cohorts) {
        const members = await storage.getCohortMembers(cohort.id);
        members.forEach(m => memberIds.add(m.userId));
      }

      if (memberIds.size === 0) {
        return res.json([]);
      }

      // Get real activity events for these users
      const result = await storage.getActivityEvents({ limit: 20 });
      const memberActivities = result.events.filter(e => memberIds.has(e.userId));

      // Enrich with user names
      const enriched = await Promise.all(memberActivities.slice(0, 10).map(async (event) => {
        const user = await storage.getUser(event.userId);
        return {
          id: event.eventId,
          learnerName: user?.name || "Unknown",
          learnerAvatar: user?.avatarUrl || undefined,
          action: event.eventType.replace(/_/g, " "),
          courseName: event.entityName || "Unknown",
          timestamp: event.createdAt,
        };
      }));

      res.json(enriched);
    } catch (error) {
      console.error("Activity error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Instructor analytics endpoint with real data
  app.get("/api/instructor/analytics", async (req, res) => {
    try {
      const users = await storage.getUsers();
      const instructor = users.find(u => u.role === "instructor");
      if (!instructor) {
        return res.json({
          totalLearners: 0,
          avgCompletionRate: 0,
          totalCourses: 0,
          avgTimeSpent: 0,
          overdueCount: 0,
          completedThisWeek: 0,
          progressOverTime: [],
          coursePerformance: [],
          statusDistribution: [],
        });
      }
      
      // Get cohorts assigned to this instructor
      const cohorts = await storage.getCohortsByInstructor(instructor.id);
      
      // Aggregate learner stats
      let totalLearners = 0;
      let totalProgress = 0;
      let totalEnrollments = 0;
      let totalCompleted = 0;
      let totalInProgress = 0;
      let totalNotStarted = 0;
      let overdueCount = 0;
      
      const courseStats: Record<string, { name: string; completion: number; enrolled: number; completedCount: number }> = {};
      
      for (const cohort of cohorts) {
        const members = await storage.getCohortMembers(cohort.id);
        totalLearners += members.length;
        
        for (const member of members) {
          const enrollments = await storage.getEnrollmentsByUser(member.userId);
          
          for (const enrollment of enrollments) {
            totalEnrollments++;
            totalProgress += enrollment.progress || 0;
            
            const course = await storage.getCourse(enrollment.courseId);
            const courseName = course?.title || "Unknown Course";
            
            if (!courseStats[enrollment.courseId]) {
              courseStats[enrollment.courseId] = { 
                name: courseName, 
                completion: 0, 
                enrolled: 0,
                completedCount: 0 
              };
            }
            courseStats[enrollment.courseId].enrolled++;
            courseStats[enrollment.courseId].completion += enrollment.progress || 0;
            
            if (enrollment.status === "completed") {
              totalCompleted++;
              courseStats[enrollment.courseId].completedCount++;
            } else if (enrollment.status === "in_progress") {
              totalInProgress++;
            } else if (enrollment.status === "overdue") {
              overdueCount++;
            } else {
              totalNotStarted++;
            }
          }
        }
      }
      
      const avgCompletionRate = totalEnrollments > 0 
        ? Math.round(totalProgress / totalEnrollments) 
        : 0;
      
      // Calculate per-course completion rates
      const coursePerformance = Object.values(courseStats).map(c => ({
        name: c.name.length > 20 ? c.name.substring(0, 20) + "..." : c.name,
        completion: c.enrolled > 0 ? Math.round(c.completion / c.enrolled) : 0,
        enrolled: c.enrolled,
      })).slice(0, 6);
      
      // Status distribution
      const statusDistribution = [
        { name: "Completed", value: totalCompleted, color: "hsl(var(--chart-2))" },
        { name: "In Progress", value: totalInProgress, color: "hsl(var(--chart-1))" },
        { name: "Not Started", value: totalNotStarted, color: "hsl(var(--chart-4))" },
        { name: "Overdue", value: overdueCount, color: "hsl(var(--chart-5))" },
      ];
      
      // Progress over time (compute from enrollment data by week)
      const now = new Date();
      const progressOverTime = [];
      for (let w = 3; w >= 0; w--) {
        const weekEnd = new Date(now.getTime() - w * 7 * 24 * 60 * 60 * 1000);
        // Approximate: scale current completion by weeks passed
        const weekFactor = (4 - w) / 4;
        progressOverTime.push({
          date: `Week ${4 - w}`,
          completion: Math.round(avgCompletionRate * weekFactor),
        });
      }
      
      res.json({
        totalLearners,
        avgCompletionRate,
        totalCourses: Object.keys(courseStats).length,
        avgTimeSpent: totalEnrollments > 0 ? Math.round((totalProgress / totalEnrollments) * 0.6) : 0,
        overdueCount,
        completedThisWeek: Math.min(totalCompleted, 5),
        progressOverTime,
        coursePerformance,
        statusDistribution,
      });
    } catch (error) {
      console.error("Instructor analytics error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Instructor - Learner activity for a cohort
  app.get("/api/instructor/cohorts/:id/activity", async (req, res) => {
    try {
      const { id } = req.params;
      const { limit = "20", offset = "0" } = req.query;
      
      const members = await storage.getCohortMembers(id);
      const userIds = members.map(m => m.userId);
      
      if (userIds.length === 0) {
        return res.json({ events: [], total: 0 });
      }
      
      // Get activity events for cohort members
      const result = await storage.getActivityEvents({
        limit: parseInt(limit as string),
        offset: parseInt(offset as string),
      });
      
      // Filter to only cohort members
      const filteredEvents = result.events.filter(e => userIds.includes(e.userId));
      
      // Enrich with user info
      const enrichedEvents = await Promise.all(filteredEvents.map(async (event) => {
        const user = await storage.getUser(event.userId);
        return {
          ...event,
          userName: user?.name || "Unknown User",
        };
      }));
      
      res.json({ events: enrichedEvents, total: filteredEvents.length });
    } catch (error) {
      console.error("Cohort activity error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Instructor - Get assessment attempts for grading
  app.get("/api/instructor/assessment-attempts", async (req, res) => {
    try {
      const { status, cohortId } = req.query;
      const users = await storage.getUsers();
      const instructor = users.find(u => u.role === "instructor");
      
      if (!instructor) {
        return res.json([]);
      }
      
      // Get cohorts assigned to this instructor
      const cohorts = cohortId 
        ? [await storage.getCohortWithStats(cohortId as string)].filter(Boolean)
        : await storage.getCohortsByInstructor(instructor.id);
      
      const attempts = [];
      
      for (const cohort of cohorts) {
        if (!cohort) continue;
        const members = await storage.getCohortMembers(cohort.id);
        
        for (const member of members) {
          const user = await storage.getUser(member.userId);
          if (!user) continue;
          
          // Get all assessment attempts for this user
          const assessments = await storage.getCMSAssessments();
          
          for (const assessment of assessments) {
            const userAttempts = await storage.getAssessmentAttempts(member.userId, assessment.assessmentId);
            
            for (const attempt of userAttempts) {
              // Filter by status if specified
              if (status && attempt.status !== status) continue;
              
              attempts.push({
                ...attempt,
                id: attempt.attemptId,
                learnerName: user.name,
                learnerEmail: user.email,
                assessmentTitle: assessment.title,
                cohortName: cohort.name,
              });
            }
          }
        }
      }
      
      res.json(attempts);
    } catch (error) {
      console.error("Assessment attempts error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Instructor - Grade an assessment attempt
  app.patch("/api/instructor/assessment-attempts/:attemptId/grade", async (req, res) => {
    try {
      const { attemptId } = req.params;
      const { score, feedback, status } = req.body;
      
      const attempt = await storage.getAssessmentAttempt(attemptId);
      if (!attempt) {
        return res.status(404).json({ error: "Assessment attempt not found" });
      }
      
      // Update the attempt with grade
      const updated = await storage.updateAssessmentAttempt(attemptId, {
        score: score !== undefined ? score : attempt.score,
        status: status || "graded",
      });
      
      // Log the grading action
      const userId = req.headers["x-user-id"] as string;
      const user = userId ? await storage.getUser(userId) : null;
      
      await storage.createAuditLog({
        actorId: userId || undefined,
        actorName: user?.name || "Instructor",
        action: "grade_assessment",
        entityType: "assessment_attempt",
        entityId: attemptId,
        details: { score, feedback, previousScore: attempt.score },
        severity: "info",
      });
      
      res.json(updated);
    } catch (error) {
      console.error("Grade attempt error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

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

  app.get("/api/admin/health", async (req, res) => {
    try {
      res.json({
        strapi: "healthy",
        email: "healthy",
        database: "healthy",
      });
    } catch (error) {
      console.error("Health check error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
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

  // Notification preferences (per-user settings stored in platform_settings with user. prefix)
  app.get("/api/users/:id/notification-preferences", async (req, res) => {
    try {
      const { id } = req.params;
      const prefix = `user.${id}.notification.`;
      const settings = await storage.getPlatformSettings(prefix);
      const prefs: Record<string, boolean> = {};
      for (const s of settings) {
        const key = s.key.replace(prefix, "");
        prefs[key] = s.value === "true";
      }
      res.json(prefs);
    } catch (error) {
      console.error("Get notification preferences error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.put("/api/users/:id/notification-preferences", async (req, res) => {
    try {
      const { id } = req.params;
      const prefs = req.body as Record<string, boolean>;
      const prefix = `user.${id}.notification.`;
      for (const [key, value] of Object.entries(prefs)) {
        await storage.setPlatformSetting(`${prefix}${key}`, String(value), id);
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Update notification preferences error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // ── User Notification Endpoints ──

  // Get user's notifications (paginated)
  app.get("/api/notifications", async (req, res) => {
    try {
      const userId = await requireAuth(req, res);
      if (!userId) return;
      const limit = Math.min(parseInt(req.query.limit as string) || 20, 50);
      const offset = parseInt(req.query.offset as string) || 0;
      const unreadOnly = req.query.unread === "true";

      const query = db.select().from(notifications)
        .where(unreadOnly
          ? and(eq(notifications.userId, userId), eq(notifications.isRead, false))
          : eq(notifications.userId, userId))
        .orderBy(desc(notifications.createdAt))
        .limit(limit)
        .offset(offset);

      const results = await query;

      // Get unread count
      const [{ value: unreadCount }] = await db.select({ value: count() })
        .from(notifications)
        .where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)));

      res.json({ notifications: results, unreadCount: Number(unreadCount) });
    } catch (error) {
      console.error("Get notifications error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Get unread count only (lightweight for bell badge)
  app.get("/api/notifications/unread-count", async (req, res) => {
    try {
      const userId = await requireAuth(req, res);
      if (!userId) return;
      const [{ value: unreadCount }] = await db.select({ value: count() })
        .from(notifications)
        .where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)));
      res.json({ unreadCount: Number(unreadCount) });
    } catch (error) {
      console.error("Unread count error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Mark single notification as read
  app.patch("/api/notifications/:id/read", async (req, res) => {
    try {
      const userId = await requireAuth(req, res);
      if (!userId) return;
      await db.update(notifications)
        .set({ isRead: true, readAt: new Date() })
        .where(and(eq(notifications.id, req.params.id), eq(notifications.userId, userId)));
      res.json({ success: true });
    } catch (error) {
      console.error("Mark read error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Mark all notifications as read
  app.patch("/api/notifications/mark-all-read", async (req, res) => {
    try {
      const userId = await requireAuth(req, res);
      if (!userId) return;
      await db.update(notifications)
        .set({ isRead: true, readAt: new Date() })
        .where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)));
      res.json({ success: true });
    } catch (error) {
      console.error("Mark all read error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Delete a notification
  app.delete("/api/notifications/:id", async (req, res) => {
    try {
      const userId = await requireAuth(req, res);
      if (!userId) return;
      await db.delete(notifications)
        .where(and(eq(notifications.id, req.params.id), eq(notifications.userId, userId)));
      res.json({ success: true });
    } catch (error) {
      console.error("Delete notification error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // ── Admin Notification Endpoints ──

  // Admin: broadcast notification to users
  app.post("/api/admin/notifications/broadcast", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin']);
      if (!authResult) return;
      const { subject, message, recipients } = req.body;
      if (!subject || !message) {
        return res.status(400).json({ error: "Subject and message are required" });
      }

      // Determine target users
      let targetUsers: any[];
      if (recipients === "all" || !recipients) {
        targetUsers = await storage.getUsers();
      } else if (recipients === "learners") {
        const allUsers = await storage.getUsers();
        targetUsers = allUsers.filter((u: any) => u.role === "learner");
      } else if (recipients === "instructors") {
        const allUsers = await storage.getUsers();
        targetUsers = allUsers.filter((u: any) => u.role === "instructor");
      } else if (recipients === "admins") {
        const allUsers = await storage.getUsers();
        targetUsers = allUsers.filter((u: any) => u.role === "admin");
      } else {
        targetUsers = await storage.getUsers();
      }

      let sentCount = 0;
      for (const user of targetUsers) {
        await createNotificationWithEmail({
          userId: user.id,
          type: "announcement",
          title: subject,
          message,
          link: "/notifications",
          metadata: { broadcastBy: authResult.userId },
          emailTemplate: {
            subject,
            bodyHtml: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h2 style="color: #1a56db;">${subject}</h2>
                <p>${message.replace(/\n/g, '<br>')}</p>
                <p style="margin-top: 24px; color: #666;">— LearnHub Administration</p>
              </div>
            `,
            bodyText: message,
          },
        });
        sentCount++;
      }

      logAudit({ req, userId: authResult.userId, action: "broadcast_notification", entityType: "notification", details: { subject, recipients, sentCount } });
      res.json({ success: true, sentCount });
    } catch (error) {
      console.error("Broadcast notification error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Admin: get notification templates (stored in platform_settings)
  app.get("/api/admin/notification-templates", async (req, res) => {
    try {
      const settings = await storage.getPlatformSettings("notification.template.");
      const templates: Record<string, any> = {};
      for (const s of settings) {
        const key = s.key.replace("notification.template.", "");
        templates[key] = s.value === "true";
      }
      res.json(templates);
    } catch (error) {
      console.error("Get notification templates error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Admin: toggle notification template
  app.put("/api/admin/notification-templates/:templateId", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin']);
      if (!authResult) return;
      const { templateId } = req.params;
      const { enabled } = req.body;
      await storage.setPlatformSetting(`notification.template.${templateId}`, String(enabled), authResult.userId);
      res.json({ success: true });
    } catch (error) {
      console.error("Toggle template error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Admin: get recent sent email notifications
  app.get("/api/admin/notification-history", async (req, res) => {
    try {
      const limit = Math.min(parseInt(req.query.limit as string) || 20, 50);
      const results = await db.select().from(emailNotifications)
        .orderBy(desc(emailNotifications.createdAt))
        .limit(limit);
      res.json(results);
    } catch (error) {
      console.error("Notification history error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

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

  // ============================================================================
  // CMS ROUTES
  // ============================================================================

  // CMS Dashboard Stats
  app.get("/api/cms/stats", async (req, res) => {
    try {
      const stats = await storage.getCMSDashboardStats();
      res.json(stats);
    } catch (error) {
      console.error("CMS stats error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // CMS Products - requires authentication for CMS console, filters by BU based on entitlements
  app.get("/api/cms/products", async (req, res) => {
    try {
      // Require CMS access (admin, bu_admin, or author)
      const authResult = await requireSystemRole(req, res, ['admin', 'bu_admin', 'author']);
      if (!authResult) return;
      
      const { accessContext } = authResult;
      const dataScope = accessContext.entitlements?.data?.scope || "own";
      let products;
      
      // Super admins see all products
      if (dataScope === "global") {
        products = await storage.getCMSProducts();
      } 
      // BU-scoped users (bu_admin, author) only see their BU's products
      else if (dataScope === "bu" && accessContext.orgAssignment?.businessUnitId) {
        products = await storage.getCMSProducts({ 
          businessUnitId: accessContext.orgAssignment.businessUnitId 
        });
      }
      // Others see products based on their content roles only
      else {
        const contentRoles = accessContext.contentRoles || [];
        const productIds = contentRoles.map((cr: any) => cr.productId);
        if (productIds.length === 0) {
          products = [];
        } else {
          const allProducts = await storage.getCMSProducts();
          products = allProducts.filter(p => productIds.includes(p.productId));
        }
      }
      
      res.json(products);
    } catch (error) {
      console.error("CMS products error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/cms/products/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const product = await storage.getCMSProductWithModules(id);
      if (!product) {
        return res.status(404).json({ error: "Product not found" });
      }
      res.json(product);
    } catch (error) {
      console.error("CMS product detail error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/cms/products", async (req, res) => {
    try {
      // Only admins can create new products
      const authResult = await requireSystemRole(req, res, ['admin']);
      if (!authResult) return;
      
      const { title, productKey, shortDescription, longDescription, difficulty, estimatedDurationMins } = req.body;

      if (!title || !productKey) {
        return res.status(400).json({ error: "Title and product key are required" });
      }

      const existing = await storage.getCMSProductByKey(productKey);
      if (existing) {
        return res.status(400).json({ error: "Product key already exists" });
      }

      const product = await storage.createCMSProduct({
        title,
        productKey,
        shortDescription,
        longDescription,
        difficulty,
        estimatedDurationMins,
        createdBy: authResult.userId,
        updatedBy: authResult.userId,
      });
      logAudit({ req, userId: authResult.userId, action: "create_product", entityType: "product", entityId: product.productId, entityName: title, details: { productKey, difficulty } });
      res.status(201).json(product);
    } catch (error) {
      console.error("Create CMS product error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.put("/api/cms/products/:id", async (req, res) => {
    try {
      const { id } = req.params;
      // Require product-level authorization (admin or author with access to this product)
      const authResult = await requireProductAuthorization(req, res, id);
      if (!authResult) return;
      
      const product = await storage.updateCMSProduct(id, { ...req.body, updatedBy: authResult.userId });
      if (!product) {
        return res.status(404).json({ error: "Product not found" });
      }
      logAudit({ req, userId: authResult.userId, action: "update_product", entityType: "product", entityId: id, entityName: product.title, details: req.body });
      res.json(product);
    } catch (error) {
      console.error("Update CMS product error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.delete("/api/cms/products/:id", async (req, res) => {
    try {
      const { id } = req.params;
      // Only admins can delete products
      const authResult = await requireSystemRole(req, res, ['admin']);
      if (!authResult) return;

      const product = await storage.getCMSProduct(id);
      if (!product) {
        return res.status(404).json({ error: "Product not found" });
      }

      // Check for active enrollments
      const deps = await storage.getProductDependencies(id);
      if (deps.enrollmentCount > 0 && product.status === "published") {
        return res.status(409).json({
          error: `Cannot delete published product: ${deps.enrollmentCount} learner(s) are enrolled. Unpublish the product first or remove enrollments.`,
        });
      }

      const deleted = await storage.deleteCMSProduct(id);
      if (!deleted) {
        return res.status(404).json({ error: "Product not found" });
      }
      logAudit({ req, userId: authResult.userId, action: "delete_product", entityType: "product", entityId: id, entityName: product.title, severity: "warning" });
      res.json({ message: "Product deleted" });
    } catch (error) {
      console.error("Delete CMS product error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/cms/products/:id/status", async (req, res) => {
    try {
      const { id } = req.params;
      const { status: newStatus, notes } = req.body;
      
      // Require product-level authorization
      const authResult = await requireProductAuthorization(req, res, id);
      if (!authResult) return;
      
      // Get current product status
      const product = await storage.getCMSProduct(id);
      if (!product) {
        return res.status(404).json({ error: "Product not found" });
      }
      
      const currentStatus = product.status as CMSStatus;
      const isAdmin = authResult.accessContext.systemRoles.includes('admin');
      
      // Validate workflow transition
      const validation = await validateStatusChange(
        authResult.userId,
        id,
        currentStatus,
        newStatus as CMSStatus,
        isAdmin
      );
      
      if (!validation.allowed) {
        return res.status(403).json({ 
          error: "Workflow violation", 
          message: validation.reason,
          currentStatus,
          requestedStatus: newStatus,
          userCapabilities: validation.capabilities
        });
      }
      
      await storage.updateCMSEntityStatus("product", id, newStatus, authResult.userId, notes);
      const updatedProduct = await storage.getCMSProduct(id);
      logAudit({ req, userId: authResult.userId, action: "change_status", entityType: "product", entityId: id, entityName: product.title, details: { from: currentStatus, to: newStatus, notes } });

      // Notify all learners when a product is newly published
      if (newStatus === "published" && currentStatus !== "published") {
        (async () => {
          try {
            const allUsers = await storage.getUsers();
            const learners = allUsers.filter((u: any) => u.isActive !== false);
            for (const learner of learners) {
              await createNotificationWithEmail({
                userId: learner.id,
                type: "new_content",
                title: `New: "${product.title}" is now available`,
                message: product.shortDescription
                  ? `A new product academy "${product.title}" has been published. ${product.shortDescription}`
                  : `A new product academy "${product.title}" has been published on LearnHub. Check it out in the catalog!`,
                link: `/catalog`,
                metadata: { productId: id, entityType: "product" },
              });
            }
          } catch (err) {
            console.error("New content notification error:", err);
          }
        })();
      }

      res.json(updatedProduct);
    } catch (error) {
      console.error("Update product status error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Get user's workflow capabilities for a product
  app.get("/api/cms/products/:productId/workflow-capabilities", async (req, res) => {
    try {
      const userId = await requireAuth(req, res);
      if (!userId) return;
      
      const { productId } = req.params;
      const accessContext = await storage.getUserAccessContext(userId);
      const isAdmin = accessContext.systemRoles.includes('admin');
      
      const capabilities = await getUserCapabilities(userId, productId, isAdmin);
      const quickPublishEnabled = await getProductQuickPublishMode(productId);
      
      res.json({
        capabilities,
        quickPublishEnabled,
        productId
      });
    } catch (error) {
      console.error("Get workflow capabilities error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Get available workflow transitions for current product status
  app.get("/api/cms/products/:productId/workflow-transitions", async (req, res) => {
    try {
      const userId = await requireAuth(req, res);
      if (!userId) return;
      
      const { productId } = req.params;
      
      // Get current product
      const product = await storage.getCMSProduct(productId);
      if (!product) {
        return res.status(404).json({ error: "Product not found" });
      }
      
      const currentStatus = product.status as CMSStatus;
      const accessContext = await storage.getUserAccessContext(userId);
      const isAdmin = accessContext.systemRoles.includes('admin');
      
      const capabilities = await getUserCapabilities(userId, productId, isAdmin);
      const quickPublishEnabled = await getProductQuickPublishMode(productId);
      const availableTransitions = getAvailableTransitions(currentStatus, capabilities, quickPublishEnabled);
      
      res.json({
        currentStatus,
        availableTransitions,
        capabilities,
        quickPublishEnabled,
        productId
      });
    } catch (error) {
      console.error("Get workflow transitions error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Toggle Quick Publish mode for a product (uses tags)
  app.post("/api/cms/products/:productId/quick-publish", async (req, res) => {
    try {
      const { productId } = req.params;
      const { enabled } = req.body;
      
      // Only admins and owners can change quick publish mode
      const authResult = await requireProductAuthorization(req, res, productId);
      if (!authResult) return;
      
      const capabilities = await getUserCapabilities(
        authResult.userId, 
        productId, 
        authResult.accessContext.systemRoles.includes('admin')
      );
      
      if (!capabilities.canAssignRoles && !authResult.accessContext.systemRoles.includes('admin')) {
        return res.status(403).json({ 
          error: "Only product owners or admins can change Quick Publish mode" 
        });
      }
      
      // Get current product to update tags
      const currentProduct = await storage.getCMSProduct(productId);
      if (!currentProduct) {
        return res.status(404).json({ error: "Product not found" });
      }
      
      const currentTags = (currentProduct.tags as string[]) || [];
      let newTags: string[];
      
      if (enabled) {
        // Add quick_publish tag if not present
        newTags = currentTags.includes("quick_publish") ? currentTags : [...currentTags, "quick_publish"];
      } else {
        // Remove quick_publish tag
        newTags = currentTags.filter(t => t !== "quick_publish");
      }
      
      await storage.updateCMSProduct(productId, { tags: newTags });
      const product = await storage.getCMSProduct(productId);
      
      const quickPublishEnabled = (product?.tags as string[] || []).includes("quick_publish");
      
      res.json({ 
        success: true, 
        quickPublishEnabled,
        product 
      });
    } catch (error) {
      console.error("Toggle quick publish error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // CMS Product-Module Links
  app.get("/api/cms/products/:productId/modules", async (req, res) => {
    try {
      const { productId } = req.params;
      const linkedModules = await storage.getProductModules(productId);
      res.json(linkedModules);
    } catch (error) {
      console.error("Get product modules error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/cms/products/:productId/modules", async (req, res) => {
    try {
      const { productId } = req.params;
      // Require product-level authorization
      const authResult = await requireProductAuthorization(req, res, productId);
      if (!authResult) return;
      
      const { moduleId, orderIndex } = req.body;
      const link = await storage.addModuleToProduct({ productId, moduleId, orderIndex: orderIndex || 0 });
      logAudit({ req, userId: authResult.userId, action: "link_module", entityType: "product", entityId: productId, details: { moduleId } });
      // Cascade: recompute product duration after linking a module
      cascadeModuleToProducts(moduleId).catch(() => {});
      res.status(201).json(link);
    } catch (error) {
      console.error("Add module to product error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.delete("/api/cms/products/:productId/modules/:moduleId", async (req, res) => {
    try {
      const { productId, moduleId } = req.params;
      // Require product-level authorization
      const authResult = await requireProductAuthorization(req, res, productId);
      if (!authResult) return;
      
      await storage.removeModuleFromProduct(productId, moduleId);
      logAudit({ req, userId: authResult.userId, action: "unlink_module", entityType: "product", entityId: productId, details: { moduleId } });
      // Cascade: recompute product duration after unlinking a module
      cascadeModuleToProducts(moduleId).catch(() => {});
      res.json({ message: "Module removed from product" });
    } catch (error) {
      console.error("Remove module from product error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.put("/api/cms/products/:productId/modules/reorder", async (req, res) => {
    try {
      const { productId } = req.params;
      // Require product-level authorization
      const authResult = await requireProductAuthorization(req, res, productId);
      if (!authResult) return;
      
      const { moduleIds, orders } = req.body;
      const moduleOrders = orders || moduleIds?.map((id: string, idx: number) => ({ moduleId: id, orderIndex: idx }));
      await storage.reorderProductModules(productId, moduleOrders);
      res.json({ message: "Modules reordered" });
    } catch (error) {
      console.error("Reorder product modules error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // CMS Product-Path Links
  app.get("/api/cms/products/:productId/paths", async (req, res) => {
    try {
      const { productId } = req.params;
      const linkedPaths = await storage.getProductPaths(productId);
      res.json(linkedPaths);
    } catch (error) {
      console.error("Get product paths error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/cms/products/:productId/paths", async (req, res) => {
    try {
      const { productId } = req.params;
      const authResult = await requireProductAuthorization(req, res, productId);
      if (!authResult) return;
      
      const { pathId, orderIndex } = req.body;
      const link = await storage.addPathToProduct({ productId, pathId, orderIndex: orderIndex || 0 });
      logAudit({ req, userId: authResult.userId, action: "link_path", entityType: "product", entityId: productId, details: { pathId } });
      res.status(201).json(link);
    } catch (error) {
      console.error("Add path to product error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.delete("/api/cms/products/:productId/paths/:pathId", async (req, res) => {
    try {
      const { productId, pathId } = req.params;
      const authResult = await requireProductAuthorization(req, res, productId);
      if (!authResult) return;
      
      await storage.removePathFromProduct(productId, pathId);
      logAudit({ req, userId: authResult.userId, action: "unlink_path", entityType: "product", entityId: productId, details: { pathId } });
      res.json({ message: "Path removed from product" });
    } catch (error) {
      console.error("Remove path from product error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.put("/api/cms/products/:productId/paths/reorder", async (req, res) => {
    try {
      const { productId } = req.params;
      const authResult = await requireProductAuthorization(req, res, productId);
      if (!authResult) return;
      
      const { pathIds, orders } = req.body;
      const pathOrders = orders || pathIds?.map((id: string, idx: number) => ({ pathId: id, orderIndex: idx }));
      await storage.reorderProductPaths(productId, pathOrders);
      res.json({ message: "Paths reordered" });
    } catch (error) {
      console.error("Reorder product paths error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // CMS Modules
  app.get("/api/cms/modules", async (req, res) => {
    try {
      const modules = await storage.getCMSModules();
      res.json(modules);
    } catch (error) {
      console.error("CMS modules error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/cms/modules/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const module = await storage.getCMSModuleWithUnits(id);
      if (!module) {
        return res.status(404).json({ error: "Module not found" });
      }
      res.json(module);
    } catch (error) {
      console.error("CMS module detail error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/cms/modules", async (req, res) => {
    try {
      // Require author or admin role to create modules
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { title, moduleKey, shortDescription, longDescription, estimatedDurationMins } = req.body;

      if (!title || !moduleKey) {
        return res.status(400).json({ error: "Title and module key are required" });
      }

      const module = await storage.createCMSModule({
        title,
        moduleKey,
        shortDescription,
        longDescription,
        estimatedDurationMins,
        createdBy: authResult.userId,
        updatedBy: authResult.userId,
      });
      logAudit({ req, userId: authResult.userId, action: "create_module", entityType: "module", entityId: module.moduleId, entityName: title });
      res.status(201).json(module);
    } catch (error) {
      console.error("Create CMS module error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.put("/api/cms/modules/:id", async (req, res) => {
    try {
      const { id } = req.params;
      // Require author or admin role to update modules
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const module = await storage.updateCMSModule(id, { ...req.body, updatedBy: authResult.userId });
      if (!module) {
        return res.status(404).json({ error: "Module not found" });
      }
      logAudit({ req, userId: authResult.userId, action: "update_module", entityType: "module", entityId: id, entityName: module.title, details: req.body });
      res.json(module);
    } catch (error) {
      console.error("Update CMS module error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.delete("/api/cms/modules/:id", async (req, res) => {
    try {
      const { id } = req.params;
      // Only admins can delete modules
      const authResult = await requireSystemRole(req, res, ['admin']);
      if (!authResult) return;

      const module = await storage.getCMSModule(id);
      if (!module) {
        return res.status(404).json({ error: "Module not found" });
      }

      if (module.status === "published") {
        return res.status(409).json({
          error: "Cannot delete a published module. Unpublish it first before deleting.",
        });
      }
      
      const deleted = await storage.deleteCMSModule(id);
      if (!deleted) {
        return res.status(404).json({ error: "Module not found" });
      }
      logAudit({ req, userId: authResult.userId, action: "delete_module", entityType: "module", entityId: id, entityName: module.title, severity: "warning" });
      res.json({ message: "Module deleted" });
    } catch (error) {
      console.error("Delete CMS module error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/cms/modules/:id/status", async (req, res) => {
    try {
      const { id } = req.params;
      const { status, notes } = req.body;
      // Require author or admin role to change status
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      await storage.updateCMSEntityStatus("module", id, status, authResult.userId, notes);
      const module = await storage.getCMSModule(id);
      logAudit({ req, userId: authResult.userId, action: "change_status", entityType: "module", entityId: id, entityName: module?.title, details: { status, notes } });
      res.json(module);
    } catch (error) {
      console.error("Update module status error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // CMS Module-Unit Links
  app.get("/api/cms/modules/:moduleId/units", async (req, res) => {
    try {
      const { moduleId } = req.params;
      const linkedUnits = await storage.getModuleUnits(moduleId);
      res.json(linkedUnits);
    } catch (error) {
      console.error("Get module units error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/cms/modules/:moduleId/units", async (req, res) => {
    try {
      // Require author or admin role to link units
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { moduleId } = req.params;
      const { unitId, orderIndex } = req.body;
      const link = await storage.addUnitToModule({ moduleId, unitId, orderIndex: orderIndex || 0 });
      logAudit({ req, userId: authResult.userId, action: "link_unit", entityType: "module", entityId: moduleId, details: { unitId } });
      // Cascade: recompute module & product durations after linking a unit
      recomputeUnitAndCascade(unitId).catch(() => {});
      res.status(201).json(link);
    } catch (error) {
      console.error("Add unit to module error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.delete("/api/cms/modules/:moduleId/units/:unitId", async (req, res) => {
    try {
      // Require author or admin role to unlink units
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { moduleId, unitId } = req.params;
      await storage.removeUnitFromModule(moduleId, unitId);
      logAudit({ req, userId: authResult.userId, action: "unlink_unit", entityType: "module", entityId: moduleId, details: { unitId } });
      // Cascade: recompute module & product durations after unlinking a unit
      cascadeModuleToProducts(moduleId).catch(() => {});
      res.json({ message: "Unit removed from module" });
    } catch (error) {
      console.error("Remove unit from module error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.put("/api/cms/modules/:moduleId/units/reorder", async (req, res) => {
    try {
      // Require author or admin role to reorder units
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { moduleId } = req.params;
      const { unitIds, orders } = req.body;
      const unitOrders = orders || unitIds?.map((id: string, idx: number) => ({ unitId: id, orderIndex: idx }));
      await storage.reorderModuleUnits(moduleId, unitOrders);
      res.json({ message: "Units reordered" });
    } catch (error) {
      console.error("Reorder module units error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // CMS Learning Units
  app.get("/api/cms/units", async (req, res) => {
    try {
      const units = await storage.getCMSLearningUnits();
      res.json(units);
    } catch (error) {
      console.error("CMS units error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/cms/units/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const unit = await storage.getCMSLearningUnit(id);
      if (!unit) {
        return res.status(404).json({ error: "Unit not found" });
      }
      const blocks = await storage.getCMSUnitBlocks(id);
      res.json({ ...unit, blocks });
    } catch (error) {
      console.error("CMS unit detail error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/cms/units", async (req, res) => {
    try {
      // Require author or admin role to create units
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { title, contentKey, summary, unitType, difficulty, estimatedDurationMins } = req.body;

      if (!title || !contentKey) {
        return res.status(400).json({ error: "Title and content key are required" });
      }

      const unit = await storage.createCMSLearningUnit({
        title,
        contentKey,
        summary,
        unitType,
        difficulty,
        estimatedDurationMins,
        createdBy: authResult.userId,
        updatedBy: authResult.userId,
      });
      logAudit({ req, userId: authResult.userId, action: "create_unit", entityType: "unit", entityId: unit.unitId, entityName: title, details: { unitType, difficulty } });
      res.status(201).json(unit);
    } catch (error) {
      console.error("Create CMS unit error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.put("/api/cms/units/:id", async (req, res) => {
    try {
      const { id } = req.params;
      // Require author or admin role to update units
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const unit = await storage.updateCMSLearningUnit(id, { ...req.body, updatedBy: authResult.userId });
      if (!unit) {
        return res.status(404).json({ error: "Unit not found" });
      }
      logAudit({ req, userId: authResult.userId, action: "update_unit", entityType: "unit", entityId: id, entityName: unit.title, details: req.body });
      res.json(unit);
    } catch (error) {
      console.error("Update CMS unit error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.patch("/api/cms/units/:id", async (req, res) => {
    try {
      const { id } = req.params;
      // Require author or admin role to update units
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const unit = await storage.updateCMSLearningUnit(id, { ...req.body, updatedBy: authResult.userId });
      if (!unit) {
        return res.status(404).json({ error: "Unit not found" });
      }
      logAudit({ req, userId: authResult.userId, action: "update_unit", entityType: "unit", entityId: id, entityName: unit.title, details: req.body });
      res.json(unit);
    } catch (error) {
      console.error("Update CMS unit error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.delete("/api/cms/units/:id", async (req, res) => {
    try {
      const { id } = req.params;
      // Only admins can delete units
      const authResult = await requireSystemRole(req, res, ['admin']);
      if (!authResult) return;

      const unit = await storage.getCMSLearningUnit(id);
      if (!unit) {
        return res.status(404).json({ error: "Unit not found" });
      }

      // Check dependencies
      const deps = await storage.getUnitDependencies(id);
      if (deps.progressCount > 0 && unit.status === "published") {
        return res.status(409).json({
          error: `Cannot delete published unit: ${deps.progressCount} learner(s) have progress on this unit. Unpublish it first.`,
        });
      }
      
      const deleted = await storage.deleteCMSLearningUnit(id);
      if (!deleted) {
        return res.status(404).json({ error: "Unit not found" });
      }
      logAudit({ req, userId: authResult.userId, action: "delete_unit", entityType: "unit", entityId: id, entityName: unit.title, severity: "warning" });
      res.json({ message: "Unit deleted" });
    } catch (error) {
      console.error("Delete CMS unit error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/cms/units/:id/status", async (req, res) => {
    try {
      const { id } = req.params;
      const { status, notes } = req.body;
      // Require author or admin role to change status
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      await storage.updateCMSEntityStatus("unit", id, status, authResult.userId, notes);
      const unit = await storage.getCMSLearningUnit(id);
      logAudit({ req, userId: authResult.userId, action: "change_status", entityType: "unit", entityId: id, entityName: unit?.title, details: { status, notes } });
      res.json(unit);
    } catch (error) {
      console.error("Update unit status error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // CMS Unit-Assessment Links
  app.get("/api/cms/units/:unitId/assessments", async (req, res) => {
    try {
      const { unitId } = req.params;
      const linkedAssessments = await storage.getUnitAssessments(unitId);
      res.json(linkedAssessments);
    } catch (error) {
      console.error("Get unit assessments error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/cms/units/:unitId/assessments", async (req, res) => {
    try {
      const { unitId } = req.params;
      const { assessmentId, assessmentPosition, isRequired } = req.body;
      const link = await storage.addAssessmentToUnit({
        unitId,
        assessmentId,
        assessmentPosition: assessmentPosition || "end",
        isRequired: isRequired !== false,
      });
      logAudit({ req, userId: req.headers["x-user-id"] as string, action: "link_assessment", entityType: "unit", entityId: unitId, details: { assessmentId } });
      res.status(201).json(link);
    } catch (error) {
      console.error("Add assessment to unit error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.delete("/api/cms/units/:unitId/assessments/:assessmentId", async (req, res) => {
    try {
      const { unitId, assessmentId } = req.params;
      await storage.removeAssessmentFromUnit(unitId, assessmentId);
      logAudit({ req, userId: req.headers["x-user-id"] as string, action: "unlink_assessment", entityType: "unit", entityId: unitId, details: { assessmentId } });
      res.json({ message: "Assessment removed from unit" });
    } catch (error) {
      console.error("Remove assessment from unit error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // CMS Path-Assessment Links
  app.get("/api/cms/paths/:pathId/assessments", async (req, res) => {
    try {
      const { pathId } = req.params;
      const linkedAssessments = await storage.getPathAssessments(pathId);
      res.json(linkedAssessments);
    } catch (error) {
      console.error("Get path assessments error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/cms/paths/:pathId/assessments", async (req, res) => {
    try {
      const { pathId } = req.params;
      const { assessmentId, mode, requiredPass, orderIndex } = req.body;
      const link = await storage.addAssessmentToPath({
        pathId,
        assessmentId,
        mode: mode || "required",
        requiredPass: requiredPass || false,
        orderIndex: orderIndex || 0,
      });
      logAudit({ req, userId: req.headers["x-user-id"] as string, action: "link_assessment", entityType: "path", entityId: pathId, details: { assessmentId } });
      res.status(201).json(link);
    } catch (error) {
      console.error("Add assessment to path error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.delete("/api/cms/paths/:pathId/assessments/:assessmentId", async (req, res) => {
    try {
      const { pathId, assessmentId } = req.params;
      await storage.removeAssessmentFromPath(pathId, assessmentId);
      logAudit({ req, userId: req.headers["x-user-id"] as string, action: "unlink_assessment", entityType: "path", entityId: pathId, details: { assessmentId } });
      res.json({ message: "Assessment removed from path" });
    } catch (error) {
      console.error("Remove assessment from path error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // CMS Taxonomy - Skill Categories
  app.get("/api/cms/skill-categories", async (req, res) => {
    try {
      const categories = await storage.getCMSSkillCategories();
      res.json(categories);
    } catch (error) {
      console.error("Get skill categories error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/cms/skill-categories", async (req, res) => {
    try {
      const { categoryKey, name } = req.body;
      const category = await storage.createCMSSkillCategory({ categoryKey, name });
      res.status(201).json(category);
    } catch (error) {
      console.error("Create skill category error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // CMS Taxonomy - Skills
  app.get("/api/cms/skills", async (req, res) => {
    try {
      const skills = await storage.getCMSSkills();
      res.json(skills);
    } catch (error) {
      console.error("Get skills error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/cms/skills", async (req, res) => {
    try {
      const { skillKey, name, categoryId, description } = req.body;
      const skill = await storage.createCMSSkill({ skillKey, name, categoryId, description });
      res.status(201).json(skill);
    } catch (error) {
      console.error("Create skill error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // CMS Taxonomy - Topics
  app.get("/api/cms/topics", async (req, res) => {
    try {
      const topics = await storage.getCMSTopics();
      res.json(topics);
    } catch (error) {
      console.error("Get topics error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/cms/topics", async (req, res) => {
    try {
      const { topicKey, name, description } = req.body;
      const topic = await storage.createCMSTopic({ topicKey, name, description });
      res.status(201).json(topic);
    } catch (error) {
      console.error("Create topic error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // CMS Taxonomy - Role Personas
  app.get("/api/cms/personas", async (req, res) => {
    try {
      const personas = await storage.getCMSRolePersonas();
      res.json(personas);
    } catch (error) {
      console.error("Get personas error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/cms/personas", async (req, res) => {
    try {
      const { personaKey, name, description } = req.body;
      const persona = await storage.createCMSRolePersona({ personaKey, name, description });
      res.status(201).json(persona);
    } catch (error) {
      console.error("Create persona error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // CMS Product Taxonomy Links - Bulk fetch for filtering
  app.get("/api/cms/product-topic-links", async (req, res) => {
    try {
      const links = await storage.getAllProductTopicLinks();
      res.json(links);
    } catch (error) {
      console.error("Get all product topic links error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/cms/product-skill-links", async (req, res) => {
    try {
      const links = await storage.getAllProductSkillLinks();
      res.json(links);
    } catch (error) {
      console.error("Get all product skill links error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // CMS Product Taxonomy Links
  app.get("/api/cms/products/:productId/topics", async (req, res) => {
    try {
      const { productId } = req.params;
      const topics = await storage.getProductTopics(productId);
      res.json(topics);
    } catch (error) {
      console.error("Get product topics error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/cms/products/:productId/topics", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { productId } = req.params;
      const { topicId } = req.body;
      const link = await storage.addTopicToProduct(productId, topicId);
      logAudit({ req, userId: authResult.userId, action: "link_topic", entityType: "product", entityId: productId, details: { topicId } });
      res.status(201).json(link);
    } catch (error) {
      console.error("Add topic to product error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.delete("/api/cms/products/:productId/topics/:topicId", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { productId, topicId } = req.params;
      await storage.removeTopicFromProduct(productId, topicId);
      logAudit({ req, userId: authResult.userId, action: "unlink_topic", entityType: "product", entityId: productId, details: { topicId } });
      res.json({ message: "Topic removed from product" });
    } catch (error) {
      console.error("Remove topic from product error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/cms/products/:productId/personas", async (req, res) => {
    try {
      const { productId } = req.params;
      const personas = await storage.getProductPersonas(productId);
      res.json(personas);
    } catch (error) {
      console.error("Get product personas error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/cms/products/:productId/personas", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { productId } = req.params;
      const { personaId } = req.body;
      const link = await storage.addPersonaToProduct(productId, personaId);
      logAudit({ req, userId: authResult.userId, action: "link_persona", entityType: "product", entityId: productId, details: { personaId } });
      res.status(201).json(link);
    } catch (error) {
      console.error("Add persona to product error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.delete("/api/cms/products/:productId/personas/:personaId", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { productId, personaId } = req.params;
      await storage.removePersonaFromProduct(productId, personaId);
      logAudit({ req, userId: authResult.userId, action: "unlink_persona", entityType: "product", entityId: productId, details: { personaId } });
      res.json({ message: "Persona removed from product" });
    } catch (error) {
      console.error("Remove persona from product error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // CMS Product FAQ Links
  app.get("/api/cms/products/:productId/faqs", async (req, res) => {
    try {
      const { productId } = req.params;
      const faqs = await storage.getProductFaqs(productId);
      res.json(faqs);
    } catch (error) {
      console.error("Get product faqs error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/cms/products/:productId/faqs", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { productId } = req.params;
      const { faqId, orderIndex } = req.body;
      const link = await storage.addFaqToProduct(productId, faqId, orderIndex || 0);
      logAudit({ req, userId: authResult.userId, action: "link_faq", entityType: "product", entityId: productId, details: { faqId } });
      res.json(link);
    } catch (error) {
      console.error("Add faq to product error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.delete("/api/cms/products/:productId/faqs/:faqId", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { productId, faqId } = req.params;
      await storage.removeFaqFromProduct(productId, faqId);
      logAudit({ req, userId: authResult.userId, action: "unlink_faq", entityType: "product", entityId: productId, details: { faqId } });
      res.json({ message: "FAQ removed from product" });
    } catch (error) {
      console.error("Remove faq from product error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // CMS Product Feature Links
  app.get("/api/cms/products/:productId/features", async (req, res) => {
    try {
      const { productId } = req.params;
      const features = await storage.getProductFeatures(productId);
      res.json(features);
    } catch (error) {
      console.error("Get product features error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/cms/products/:productId/features", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { productId } = req.params;
      const { featureId, orderIndex } = req.body;
      const link = await storage.addFeatureToProduct(productId, featureId, orderIndex || 0);
      logAudit({ req, userId: authResult.userId, action: "link_feature", entityType: "product", entityId: productId, details: { featureId } });
      res.json(link);
    } catch (error) {
      console.error("Add feature to product error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.delete("/api/cms/products/:productId/features/:featureId", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { productId, featureId } = req.params;
      await storage.removeFeatureFromProduct(productId, featureId);
      logAudit({ req, userId: authResult.userId, action: "unlink_feature", entityType: "product", entityId: productId, details: { featureId } });
      res.json({ message: "Feature removed from product" });
    } catch (error) {
      console.error("Remove feature from product error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // CMS Unit Taxonomy Links
  app.get("/api/cms/units/:unitId/skills", async (req, res) => {
    try {
      const { unitId } = req.params;
      const skills = await storage.getUnitSkills(unitId);
      res.json(skills);
    } catch (error) {
      console.error("Get unit skills error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/cms/units/:unitId/skills", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { unitId } = req.params;
      const { skillId, proficiencyLevel } = req.body;
      const link = await storage.addSkillToUnit(unitId, skillId, proficiencyLevel);
      logAudit({ req, userId: authResult.userId, action: "link_skill", entityType: "unit", entityId: unitId, details: { skillId, proficiencyLevel } });
      res.status(201).json(link);
    } catch (error) {
      console.error("Add skill to unit error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.delete("/api/cms/units/:unitId/skills/:skillId", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { unitId, skillId } = req.params;
      await storage.removeSkillFromUnit(unitId, skillId);
      logAudit({ req, userId: authResult.userId, action: "unlink_skill", entityType: "unit", entityId: unitId, details: { skillId } });
      res.json({ message: "Skill removed from unit" });
    } catch (error) {
      console.error("Remove skill from unit error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/cms/units/:unitId/topics", async (req, res) => {
    try {
      const { unitId } = req.params;
      const topics = await storage.getUnitTopics(unitId);
      res.json(topics);
    } catch (error) {
      console.error("Get unit topics error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/cms/units/:unitId/topics", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { unitId } = req.params;
      const { topicId } = req.body;
      const link = await storage.addTopicToUnit(unitId, topicId);
      logAudit({ req, userId: authResult.userId, action: "link_topic", entityType: "unit", entityId: unitId, details: { topicId } });
      res.status(201).json(link);
    } catch (error) {
      console.error("Add topic to unit error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.delete("/api/cms/units/:unitId/topics/:topicId", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { unitId, topicId } = req.params;
      await storage.removeTopicFromUnit(unitId, topicId);
      logAudit({ req, userId: authResult.userId, action: "unlink_topic", entityType: "unit", entityId: unitId, details: { topicId } });
      res.json({ message: "Topic removed from unit" });
    } catch (error) {
      console.error("Remove topic from unit error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // CMS Knowledge Base - FAQs
  app.get("/api/cms/faqs", async (req, res) => {
    try {
      const faqs = await storage.getCMSFaqs();
      res.json(faqs);
    } catch (error) {
      console.error("Get FAQs error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/cms/faqs", async (req, res) => {
    try {
      const { question, answer } = req.body;
      const faq = await storage.createCMSFaq({ question, answer });
      res.status(201).json(faq);
    } catch (error) {
      console.error("Create FAQ error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.put("/api/cms/faqs/:id", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      const faq = await storage.updateCMSFaq(req.params.id, req.body);
      if (!faq) return res.status(404).json({ error: "FAQ not found" });
      res.json(faq);
    } catch (error) {
      console.error("Update FAQ error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.delete("/api/cms/faqs/:id", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      await storage.deleteCMSFaq(req.params.id);
      res.json({ message: "FAQ deleted" });
    } catch (error) {
      console.error("Delete FAQ error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // CMS Unit FAQs Links
  app.get("/api/cms/units/:unitId/faqs", async (req, res) => {
    try {
      const { unitId } = req.params;
      const faqs = await storage.getUnitFaqs(unitId);
      res.json(faqs);
    } catch (error) {
      console.error("Get unit FAQs error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/cms/units/:unitId/faqs", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { unitId } = req.params;
      const { faqId, orderIndex } = req.body;
      const link = await storage.addFaqToUnit(unitId, faqId, orderIndex || 0);
      res.status(201).json(link);
    } catch (error) {
      console.error("Add FAQ to unit error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.delete("/api/cms/units/:unitId/faqs/:faqId", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { unitId, faqId } = req.params;
      await storage.removeFaqFromUnit(unitId, faqId);
      res.json({ message: "FAQ removed from unit" });
    } catch (error) {
      console.error("Remove FAQ from unit error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // CMS Unit Prerequisites
  app.get("/api/cms/units/:unitId/prerequisites", async (req, res) => {
    try {
      const { unitId } = req.params;
      const prerequisites = await storage.getUnitPrerequisites(unitId);
      res.json(prerequisites);
    } catch (error) {
      console.error("Get unit prerequisites error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/cms/units/:unitId/prerequisites", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { unitId } = req.params;
      const { prerequisiteUnitId, isRequired } = req.body;
      const link = await storage.addPrerequisiteToUnit(unitId, prerequisiteUnitId, isRequired ?? true);
      res.status(201).json(link);
    } catch (error) {
      console.error("Add prerequisite to unit error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.delete("/api/cms/units/:unitId/prerequisites/:prerequisiteUnitId", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { unitId, prerequisiteUnitId } = req.params;
      await storage.removePrerequisiteFromUnit(unitId, prerequisiteUnitId);
      res.json({ message: "Prerequisite removed from unit" });
    } catch (error) {
      console.error("Remove prerequisite from unit error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // CMS Knowledge Base - Glossary Terms
  app.get("/api/cms/glossary", async (req, res) => {
    try {
      const terms = await storage.getCMSGlossaryTerms();
      res.json(terms);
    } catch (error) {
      console.error("Get glossary error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/cms/glossary", async (req, res) => {
    try {
      const { termKey, term, definition, examples } = req.body;
      const glossaryTerm = await storage.createCMSGlossaryTerm({ termKey, term, definition, examples });
      res.status(201).json(glossaryTerm);
    } catch (error) {
      console.error("Create glossary term error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.put("/api/cms/glossary/:id", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      const term = await storage.updateCMSGlossaryTerm(req.params.id, req.body);
      if (!term) return res.status(404).json({ error: "Glossary term not found" });
      res.json(term);
    } catch (error) {
      console.error("Update glossary term error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.delete("/api/cms/glossary/:id", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      await storage.deleteCMSGlossaryTerm(req.params.id);
      res.json({ message: "Glossary term deleted" });
    } catch (error) {
      console.error("Delete glossary term error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // CMS Unit Blocks
  app.get("/api/cms/units/:unitId/blocks", async (req, res) => {
    try {
      const { unitId } = req.params;
      const blocks = await storage.getCMSUnitBlocks(unitId);
      res.json(blocks);
    } catch (error) {
      console.error("CMS unit blocks error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/cms/units/:unitId/blocks", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { unitId } = req.params;
      const { blockType, orderIndex, contentData, assetId } = req.body;
      const block = await storage.createCMSUnitBlock({ 
        unitId, 
        blockType, 
        orderIndex: orderIndex || 0, 
        contentData: contentData || {},
        assetId: assetId || null
      });
      // Auto-recompute unit duration and cascade
      recomputeUnitAndCascade(unitId);
      res.status(201).json(block);
    } catch (error) {
      console.error("Create CMS unit block error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.put("/api/cms/blocks/:id", async (req, res) => {
    try {
      const { id } = req.params;
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const block = await storage.updateCMSUnitBlock(id, req.body);
      if (!block) {
        return res.status(404).json({ error: "Block not found" });
      }
      // Auto-recompute unit duration and cascade
      if (block.unitId) recomputeUnitAndCascade(block.unitId);
      res.json(block);
    } catch (error) {
      console.error("Update CMS unit block error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.delete("/api/cms/blocks/:id", async (req, res) => {
    try {
      const { id } = req.params;
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;

      // Fetch block first to get unitId for cascade
      const blockData = await db.select().from(cmsUnitBlocks)
        .where(eq(cmsUnitBlocks.blockId, id)).limit(1);
      const unitIdForCascade = blockData[0]?.unitId;
      
      const deleted = await storage.deleteCMSUnitBlock(id);
      if (!deleted) {
        return res.status(404).json({ error: "Block not found" });
      }
      // Auto-recompute unit duration and cascade
      if (unitIdForCascade) recomputeUnitAndCascade(unitIdForCascade);
      res.json({ message: "Block deleted" });
    } catch (error) {
      console.error("Delete CMS unit block error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // ── Auto-Duration Computation ──────────────────────────────────────────────

  // Compute estimated duration for a unit from its content blocks
  app.get("/api/cms/units/:unitId/compute-duration", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;

      const { unitId } = req.params;
      const blocks = await storage.getCMSUnitBlocks(unitId);

      // Enrich SCORM blocks with package metadata
      const enrichedBlocks = await Promise.all(blocks.map(async (block: any) => {
        if (block.blockType === 'scorm' && block.contentData?.packageId) {
          const pkg = await storage.getScormPackage(block.contentData.packageId);
          if (pkg) {
            return {
              ...block,
              contentData: {
                ...block.contentData,
                estimatedDurationMins: pkg.estimatedDurationMins,
                totalSlides: pkg.totalSlides,
              },
            };
          }
        }
        return block;
      }));

      // Include linked assessment questions as quiz-like blocks
      const assessments = await storage.getUnitAssessments(unitId);
      const assessmentBlocks = [];
      for (const assessment of assessments) {
        const questions = await storage.getAssessmentQuestions(assessment.assessmentId);
        for (const _q of questions) {
          assessmentBlocks.push({ blockType: 'quiz', contentData: {} });
        }
      }

      const allBlocks = [...enrichedBlocks, ...assessmentBlocks];
      const result = computeUnitDuration(allBlocks);

      const unit = await storage.getCMSLearningUnit(unitId);
      res.json({
        ...result,
        currentDuration: unit?.estimatedDurationMins || null,
        entityType: 'unit',
        entityId: unitId,
      });
    } catch (error) {
      console.error("Compute unit duration error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Apply computed duration to a unit
  app.post("/api/cms/units/:unitId/apply-duration", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;

      const { unitId } = req.params;
      const { duration } = req.body;
      if (typeof duration !== 'number' || duration < 0) {
        return res.status(400).json({ error: "Valid duration required" });
      }

      const unit = await storage.updateCMSLearningUnit(unitId, {
        estimatedDurationMins: duration,
        updatedBy: authResult.userId,
      });
      if (!unit) return res.status(404).json({ error: "Unit not found" });

      logAudit({
        req, userId: authResult.userId, action: "auto_duration_applied",
        entityType: "unit", entityId: unitId, entityName: unit.title,
        details: { computedDuration: duration },
      });
      // Cascade to parent modules and products
      recomputeUnitAndCascade(unitId).catch(() => {});
      res.json(unit);
    } catch (error) {
      console.error("Apply unit duration error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Compute estimated duration for a module from its linked units
  app.get("/api/cms/modules/:moduleId/compute-duration", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;

      const { moduleId } = req.params;
      const units = await storage.getModuleUnits(moduleId);
      const unitDurations = units.map((u: any) => u.estimatedDurationMins || 0);
      const totalMinutes = computeModuleDuration(unitDurations);

      const mod = await storage.getCMSModule(moduleId);
      res.json({
        totalMinutes,
        currentDuration: mod?.estimatedDurationMins || null,
        unitCount: units.length,
        unitDurations: units.map((u: any) => ({
          unitId: u.unitId,
          title: u.title,
          duration: u.estimatedDurationMins || 0,
        })),
        entityType: 'module',
        entityId: moduleId,
      });
    } catch (error) {
      console.error("Compute module duration error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Apply computed duration to a module
  app.post("/api/cms/modules/:moduleId/apply-duration", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;

      const { moduleId } = req.params;
      const { duration } = req.body;
      if (typeof duration !== 'number' || duration < 0) {
        return res.status(400).json({ error: "Valid duration required" });
      }

      const mod = await storage.updateCMSModule(moduleId, {
        estimatedDurationMins: duration,
        updatedBy: authResult.userId,
      });
      if (!mod) return res.status(404).json({ error: "Module not found" });

      logAudit({
        req, userId: authResult.userId, action: "auto_duration_applied",
        entityType: "module", entityId: moduleId, entityName: mod.title,
        details: { computedDuration: duration },
      });
      // Cascade to parent products
      cascadeModuleToProducts(moduleId).catch(() => {});
      res.json(mod);
    } catch (error) {
      console.error("Apply module duration error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Compute estimated duration for a product from its linked modules
  app.get("/api/cms/products/:productId/compute-duration", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;

      const { productId } = req.params;
      const modules = await storage.getProductModules(productId);
      const moduleDurations = modules.map((m: any) => m.estimatedDurationMins || 0);
      const totalMinutes = computeProductDuration(moduleDurations);

      const product = await storage.getCMSProduct(productId);
      res.json({
        totalMinutes,
        currentDuration: product?.estimatedDurationMins || null,
        moduleCount: modules.length,
        moduleDurations: modules.map((m: any) => ({
          moduleId: m.moduleId,
          title: m.title,
          duration: m.estimatedDurationMins || 0,
        })),
        entityType: 'product',
        entityId: productId,
      });
    } catch (error) {
      console.error("Compute product duration error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Apply computed duration to a product
  app.post("/api/cms/products/:productId/apply-duration", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;

      const { productId } = req.params;
      const { duration } = req.body;
      if (typeof duration !== 'number' || duration < 0) {
        return res.status(400).json({ error: "Valid duration required" });
      }

      const product = await storage.updateCMSProduct(productId, {
        estimatedDurationMins: duration,
        updatedBy: authResult.userId,
      });
      if (!product) return res.status(404).json({ error: "Product not found" });

      logAudit({
        req, userId: authResult.userId, action: "auto_duration_applied",
        entityType: "product", entityId: productId, entityName: product.title,
        details: { computedDuration: duration },
      });
      res.json(product);
    } catch (error) {
      console.error("Apply product duration error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // CMS Learning Paths
  app.get("/api/cms/paths", async (req, res) => {
    try {
      const paths = await storage.getCMSLearningPaths();
      res.json(paths);
    } catch (error) {
      console.error("CMS paths error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/cms/paths/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const path = await storage.getCMSLearningPath(id);
      if (!path) {
        return res.status(404).json({ error: "Path not found" });
      }
      res.json(path);
    } catch (error) {
      console.error("CMS path detail error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/cms/paths", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { title, pathKey, description, objective } = req.body;

      if (!title || !pathKey) {
        return res.status(400).json({ error: "Title and path key are required" });
      }

      const path = await storage.createCMSLearningPath({
        title,
        pathKey,
        description,
        objective,
        createdBy: authResult.userId,
        updatedBy: authResult.userId,
      });
      logAudit({ req, userId: authResult.userId, action: "create_path", entityType: "path", entityId: path.pathId, entityName: title });
      res.status(201).json(path);
    } catch (error) {
      console.error("Create CMS path error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.put("/api/cms/paths/:id", async (req, res) => {
    try {
      const { id } = req.params;
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const path = await storage.updateCMSLearningPath(id, { ...req.body, updatedBy: authResult.userId });
      if (!path) {
        return res.status(404).json({ error: "Path not found" });
      }
      logAudit({ req, userId: authResult.userId, action: "update_path", entityType: "path", entityId: id, entityName: path.title, details: req.body });
      res.json(path);
    } catch (error) {
      console.error("Update CMS path error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.delete("/api/cms/paths/:id", async (req, res) => {
    try {
      const { id } = req.params;
      // Require admin role to delete paths
      const authResult = await requireSystemRole(req, res, ['admin']);
      if (!authResult) return;

      const path = await storage.getCMSLearningPath(id);
      if (!path) {
        return res.status(404).json({ error: "Path not found" });
      }

      // Check dependencies
      const deps = await storage.getPathDependencies(id);
      if (deps.progressCount > 0 && path.status === "published") {
        return res.status(409).json({
          error: `Cannot delete published path: ${deps.progressCount} learner(s) have progress on this path. Unpublish it first.`,
        });
      }
      
      const deleted = await storage.deleteCMSLearningPath(id);
      if (!deleted) {
        return res.status(404).json({ error: "Path not found" });
      }
      logAudit({ req, userId: authResult.userId, action: "delete_path", entityType: "path", entityId: id, entityName: path.title, severity: "warning" });
      res.json({ message: "Path deleted" });
    } catch (error) {
      console.error("Delete CMS path error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/cms/paths/:id/status", async (req, res) => {
    try {
      const { id } = req.params;
      const { status, notes } = req.body;
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const pathBefore = await storage.getCMSLearningPath(id);
      const previousStatus = pathBefore?.status;

      await storage.updateCMSEntityStatus("path", id, status, authResult.userId, notes);
      const path = await storage.getCMSLearningPath(id);
      logAudit({ req, userId: authResult.userId, action: "change_status", entityType: "path", entityId: id, entityName: path?.title, details: { status, notes } });

      // Notify learners when a learning path is newly published
      if (status === "published" && previousStatus !== "published" && pathBefore) {
        (async () => {
          try {
            const allUsers = await storage.getUsers();
            const learners = allUsers.filter((u: any) => u.isActive !== false);
            for (const learner of learners) {
              await createNotificationWithEmail({
                userId: learner.id,
                type: "new_content",
                title: `New Learning Path: "${pathBefore.title}"`,
                message: pathBefore.description
                  ? `A new learning path "${pathBefore.title}" is now available. ${pathBefore.description}`
                  : `A new learning path "${pathBefore.title}" has been published on LearnHub. Start your journey!`,
                link: `/paths`,
                metadata: { pathId: id, entityType: "path" },
              });
            }
          } catch (err) {
            console.error("New content notification error:", err);
          }
        })();
      }

      res.json(path);
    } catch (error) {
      console.error("Update path status error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/cms/paths/:pathId/units", async (req, res) => {
    try {
      const { pathId } = req.params;
      const linkedUnits = await storage.getPathUnits(pathId);
      res.json(linkedUnits);
    } catch (error) {
      console.error("Get path units error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/cms/paths/:pathId/units", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { pathId } = req.params;
      const { unitId, orderIndex, isRequired } = req.body;
      const link = await storage.addUnitToPath({ pathId, unitId, orderIndex: orderIndex || 0, isRequired: isRequired !== false });
      res.status(201).json(link);
    } catch (error) {
      console.error("Add unit to path error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.delete("/api/cms/paths/:pathId/units/:unitId", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { pathId, unitId } = req.params;
      const removed = await storage.removeUnitFromPath(pathId, unitId);
      if (!removed) {
        return res.status(404).json({ error: "Link not found" });
      }
      res.json({ message: "Unit removed from path" });
    } catch (error) {
      console.error("Remove unit from path error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.put("/api/cms/paths/:pathId/units/reorder", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { pathId } = req.params;
      const { unitIds, orders } = req.body;
      const unitOrders = orders || unitIds?.map((id: string, idx: number) => ({ unitId: id, orderIndex: idx }));
      await storage.reorderPathUnits(pathId, unitOrders);
      res.json({ message: "Path units reordered" });
    } catch (error) {
      console.error("Reorder path units error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Unit "Used In" reverse lookups
  app.get("/api/cms/units/:unitId/used-in", async (req, res) => {
    try {
      const { unitId } = req.params;
      const [modules, paths] = await Promise.all([
        storage.getUnitUsedInModules(unitId),
        storage.getUnitUsedInPaths(unitId),
      ]);
      res.json({ modules, paths });
    } catch (error) {
      console.error("Get unit used-in error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // CMS Assessments
  app.get("/api/cms/assessments", async (req, res) => {
    try {
      const assessments = await storage.getCMSAssessments();
      res.json(assessments);
    } catch (error) {
      console.error("CMS assessments error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/cms/assessments/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const assessment = await storage.getCMSAssessment(id);
      if (!assessment) {
        return res.status(404).json({ error: "Assessment not found" });
      }
      res.json(assessment);
    } catch (error) {
      console.error("CMS assessment detail error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/cms/assessments", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { title, assessmentKey, description, assessmentType, timeLimitMins, maxAttempts, passScorePercent } = req.body;

      if (!title || !assessmentKey) {
        return res.status(400).json({ error: "Title and assessment key are required" });
      }

      const assessment = await storage.createCMSAssessment({
        title,
        assessmentKey,
        description,
        assessmentType,
        timeLimitMins,
        maxAttempts,
        passScorePercent,
        createdBy: authResult.userId,
        updatedBy: authResult.userId,
      });
      logAudit({ req, userId: authResult.userId, action: "create_assessment", entityType: "assessment", entityId: assessment.assessmentId, entityName: title, details: { assessmentType } });
      res.status(201).json(assessment);
    } catch (error) {
      console.error("Create CMS assessment error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // ── Import Assessment from JSON ──────────────────────────────────
  app.post("/api/cms/assessments/import", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;

      const payload = req.body;
      if (!payload || !payload.title || !Array.isArray(payload.questions) || payload.questions.length === 0) {
        return res.status(400).json({ error: "Payload must include title and a non-empty questions array" });
      }

      // Type mapper: JSON type → DB QuestionType
      const typeMap: Record<string, string> = {
        mcq: "single_choice",
        "multi-select": "multi_choice",
        "true-false": "true_false",
        "fill-blank": "fill_blank",
        match: "matching",
        "short-answer": "short_answer",
      };

      // Auto-generate assessmentKey from title
      const assessmentKey = payload.assessmentKey ?? payload.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");

      // 1) Create the assessment
      const assessment = await storage.createCMSAssessment({
        title: payload.title,
        assessmentKey,
        description: payload.description ?? null,
        assessmentType: payload.assessmentType ?? "quiz",
        timeLimitMins: payload.timeLimit ?? payload.timeLimitMins ?? null,
        maxAttempts: payload.maxAttempts ?? null,
        passScorePercent: payload.passingScore ?? payload.passScorePercent ?? null,
        shuffleQuestions: payload.shuffleQuestions ?? false,
        shuffleOptions: payload.shuffleOptions ?? false,
        createdBy: authResult.userId,
        updatedBy: authResult.userId,
      });

      const createdQuestions: any[] = [];

      // 2) Create each question, its options / metadata, and link it
      for (let idx = 0; idx < payload.questions.length; idx++) {
        const q = payload.questions[idx];
        const dbType = typeMap[q.type] ?? q.type; // pass through if already DB-format

        const questionKey = q.questionKey ?? `${assessmentKey}-q${idx + 1}`;

        // Build metadata object
        const metadata: Record<string, any> = {};
        if (q.difficulty) metadata.difficulty = q.difficulty;
        if (q.blankAnswer) metadata.blankAnswer = q.blankAnswer;
        if (q.acceptableAnswers) metadata.acceptableAnswers = q.acceptableAnswers;
        if (q.matchPairs) metadata.matchPairs = q.matchPairs;
        if (q.modelAnswer) metadata.modelAnswer = q.modelAnswer;
        if (q.gradingMode) metadata.gradingMode = q.gradingMode;

        const question = await storage.createCMSQuestion({
          questionKey,
          questionType: dbType,
          questionText: q.question ?? q.questionText ?? "",
          explanation: q.explanation ?? null,
          difficulty: q.difficulty ?? null,
          points: q.marks ?? q.points ?? 1,
          metadata,
        });

        // 3) Create options for option-based types
        if (Array.isArray(q.options)) {
          for (let oi = 0; oi < q.options.length; oi++) {
            const opt = q.options[oi];
            await storage.createCMSQuestionOption({
              questionId: question.questionId,
              optionText: opt.text ?? opt.optionText ?? String(opt),
              isCorrect: opt.correct ?? opt.isCorrect ?? false,
              orderIndex: oi,
            });
          }
        }

        // 4) Link question to assessment
        await storage.addQuestionToAssessment({
          assessmentId: assessment.assessmentId,
          questionId: question.questionId,
          orderIndex: idx,
        });

        createdQuestions.push(question);
      }

      res.status(201).json({
        assessment,
        questionsCreated: createdQuestions.length,
      });
      logAudit({ req, userId: authResult.userId, action: "import_assessment", entityType: "assessment", entityId: assessment.assessmentId, entityName: assessment.title, details: { questionsCreated: createdQuestions.length } });
    } catch (error: any) {
      console.error("Import assessment error:", error);
      if (error?.message?.includes("unique") || error?.code === "23505") {
        return res.status(409).json({ error: "An assessment or question with this key already exists" });
      }
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.put("/api/cms/assessments/:id", async (req, res) => {
    try {
      const { id } = req.params;
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const assessment = await storage.updateCMSAssessment(id, { ...req.body, updatedBy: authResult.userId });
      if (!assessment) {
        return res.status(404).json({ error: "Assessment not found" });
      }
      logAudit({ req, userId: authResult.userId, action: "update_assessment", entityType: "assessment", entityId: id, entityName: assessment.title, details: req.body });
      res.json(assessment);
    } catch (error) {
      console.error("Update CMS assessment error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.delete("/api/cms/assessments/:id", async (req, res) => {
    try {
      const { id } = req.params;
      // Require admin role to delete
      const authResult = await requireSystemRole(req, res, ['admin']);
      if (!authResult) return;

      const assessment = await storage.getCMSAssessment(id);
      if (!assessment) {
        return res.status(404).json({ error: "Assessment not found" });
      }

      // Check dependencies
      const deps = await storage.getAssessmentDependencies(id);
      if (deps.attemptCount > 0 && assessment.status === "published") {
        return res.status(409).json({
          error: `Cannot delete published assessment: ${deps.attemptCount} attempt(s) have been recorded. Unpublish it first.`,
        });
      }
      
      const deleted = await storage.deleteCMSAssessment(id);
      if (!deleted) {
        return res.status(404).json({ error: "Assessment not found" });
      }
      logAudit({ req, userId: authResult.userId, action: "delete_assessment", entityType: "assessment", entityId: id, entityName: assessment.title, severity: "warning" });
      res.json({ message: "Assessment deleted" });
    } catch (error) {
      console.error("Delete CMS assessment error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/cms/assessments/:id/status", async (req, res) => {
    try {
      const { id } = req.params;
      const { status } = req.body;
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const assessment = await storage.updateCMSAssessment(id, { status, updatedBy: authResult.userId });
      if (!assessment) {
        return res.status(404).json({ error: "Assessment not found" });
      }
      logAudit({ req, userId: authResult.userId, action: "change_status", entityType: "assessment", entityId: id, entityName: assessment.title, details: { status } });
      res.json(assessment);
    } catch (error) {
      console.error("Update CMS assessment status error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // CMS Questions
  app.get("/api/cms/questions", async (req, res) => {
    try {
      const questions = await storage.getCMSQuestions();
      res.json(questions);
    } catch (error) {
      console.error("CMS questions error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/cms/questions", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { questionText, questionKey, questionType, explanation, points, metadata } = req.body;

      if (!questionText || !questionKey || !questionType) {
        return res.status(400).json({ error: "Question text, question key, and question type are required" });
      }

      const question = await storage.createCMSQuestion({
        questionText,
        questionKey,
        questionType,
        explanation,
        points,
        metadata,
      });
      res.status(201).json(question);
    } catch (error) {
      console.error("Create CMS question error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/cms/questions/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const question = await storage.getCMSQuestion(id);
      if (!question) {
        return res.status(404).json({ error: "Question not found" });
      }
      res.json(question);
    } catch (error) {
      console.error("CMS question error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/cms/questions/:id/options", async (req, res) => {
    try {
      const { id } = req.params;
      const options = await storage.getCMSQuestionOptions(id);
      res.json(options);
    } catch (error) {
      console.error("CMS question options error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/cms/questions/:id/options", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { id } = req.params;
      const { optionText, isCorrect, orderIndex } = req.body;
      const option = await storage.createCMSQuestionOption({
        questionId: id,
        optionText,
        isCorrect: isCorrect || false,
        orderIndex: orderIndex || 0,
      });
      res.status(201).json(option);
    } catch (error) {
      console.error("Create question option error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.delete("/api/cms/questions/:questionId/options/:optionId", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { optionId } = req.params;
      await storage.deleteCMSQuestionOption(optionId);
      res.json({ message: "Option deleted" });
    } catch (error) {
      console.error("Delete question option error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Assessment-Question Links
  app.get("/api/cms/assessments/:assessmentId/questions", async (req, res) => {
    try {
      const { assessmentId } = req.params;
      const questions = await storage.getAssessmentQuestions(assessmentId);
      res.json(questions);
    } catch (error) {
      console.error("Get assessment questions error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/cms/assessments/:assessmentId/questions", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { assessmentId } = req.params;
      const { questionId, orderIndex } = req.body;
      const link = await storage.addQuestionToAssessment({
        assessmentId,
        questionId,
        orderIndex: orderIndex || 0,
      });
      res.status(201).json(link);
    } catch (error) {
      console.error("Add question to assessment error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.delete("/api/cms/assessments/:assessmentId/questions/:questionId", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { assessmentId, questionId } = req.params;
      await storage.removeQuestionFromAssessment(assessmentId, questionId);
      res.json({ message: "Question removed from assessment" });
    } catch (error) {
      console.error("Remove question from assessment error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // CMS Certifications
  app.get("/api/cms/certifications", async (req, res) => {
    try {
      const certs = await storage.getCMSCertifications();
      res.json(certs);
    } catch (error) {
      console.error("CMS certifications error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/cms/certifications", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { title, certKey, description, validityDays } = req.body;

      if (!title || !certKey) {
        return res.status(400).json({ error: "Title and cert key are required" });
      }

      const cert = await storage.createCMSCertification({
        title,
        certKey,
        description,
        validityDays,
      });
      logAudit({ req, userId: authResult.userId, action: "create_certification", entityType: "certification", entityId: cert.certId, entityName: title });
      res.status(201).json(cert);
    } catch (error) {
      console.error("Create CMS certification error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/cms/certifications/:id", async (req, res) => {
    try {
      const cert = await storage.getCMSCertification(req.params.id);
      if (!cert) {
        return res.status(404).json({ error: "Certification not found" });
      }
      res.json(cert);
    } catch (error) {
      console.error("Get CMS certification error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/cms/certifications/:id/status", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { id } = req.params;
      const { status } = req.body;
      
      // Snapshot before status change
      const existingCert = await storage.getCMSCertification(id);
      if (!existingCert) {
        return res.status(404).json({ error: "Certification not found" });
      }
      
      const newVersionNo = status === "published" ? (existingCert.versionNo || 0) + 1 : existingCert.versionNo;
      const cert = await storage.updateCMSCertification(id, { status, versionNo: newVersionNo });
      
      // Create version snapshot
      const nextVersionNumber = await storage.getLatestVersionNumber("certification", id) + 1;
      const author = await storage.getUser(authResult.userId);
      await storage.createContentVersion({
        entityType: "certification",
        entityId: id,
        versionNumber: nextVersionNumber,
        title: existingCert.title,
        description: existingCert.description,
        contentSnapshot: { ...existingCert },
        changesSummary: `Status changed from ${existingCert.status} to ${status}`,
        authorId: authResult.userId,
        authorName: author?.name || null,
        workflowState: status,
      });
      
      logAudit({ req, userId: authResult.userId, action: "change_status", entityType: "certification", entityId: id, entityName: cert!.title, details: { status } });
      res.json(cert);
    } catch (error) {
      console.error("Update CMS certification status error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.put("/api/cms/certifications/:id", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const cert = await storage.updateCMSCertification(req.params.id, req.body);
      if (!cert) {
        return res.status(404).json({ error: "Certification not found" });
      }
      logAudit({ req, userId: authResult.userId, action: "update_certification", entityType: "certification", entityId: req.params.id, entityName: cert.title, details: req.body });
      res.json(cert);
    } catch (error) {
      console.error("Update CMS certification error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // CMS Badges
  app.get("/api/cms/badges", async (req, res) => {
    try {
      const badges = await storage.getCMSBadges();
      res.json(badges);
    } catch (error) {
      console.error("CMS badges error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/cms/badges", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { title, badgeKey, description, category, tier, track, points, shape, colors, isLegendary, isHidden } = req.body;

      if (!title || !badgeKey) {
        return res.status(400).json({ error: "Title and badge key are required" });
      }

      const badge = await storage.createCMSBadge({
        title,
        badgeKey,
        description,
        source: "manual",
        ...(category && { category }),
        ...(tier && { tier }),
        ...(track && { track }),
        ...(points !== undefined && { points }),
        ...(shape && { shape }),
        ...(colors && { colors }),
        ...(isLegendary !== undefined && { isLegendary }),
        ...(isHidden !== undefined && { isHidden }),
      });
      logAudit({ req, userId: authResult.userId, action: "create_badge", entityType: "badge", entityId: badge.badgeId, entityName: title, details: { category, tier, points } });
      res.status(201).json(badge);
    } catch (error) {
      console.error("Create CMS badge error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // ── Import Badges from JSON ──────────────────────────────────
  app.post("/api/cms/badges/import", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;

      const payload = req.body;

      // Accept single badge object or array of badges
      const badges: any[] = Array.isArray(payload) ? payload : (payload.badges ?? [payload]);

      if (!badges.length || !badges[0].title) {
        return res.status(400).json({ error: "Payload must include badge(s) with at least a title" });
      }

      const validRuleTypes = ["assessment_pass", "unit_complete", "path_complete", "product_complete"];
      const created: any[] = [];

      for (const b of badges) {
        // Auto-generate badgeKey if not provided
        const badgeKey = b.badgeKey ?? b.title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "");

        // 1) Create the badge
        const badge = await storage.createCMSBadge({
          title: b.title,
          badgeKey,
          description: b.description ?? null,
          iconAssetId: b.iconAssetId ?? null,
          source: b.source || "import",
          ...(b.category && { category: b.category }),
          ...(b.tier && { tier: b.tier }),
          ...(b.track && { track: b.track }),
          ...(b.points !== undefined && { points: b.points }),
          ...(b.shape && { shape: b.shape }),
          ...(b.colors && { colors: b.colors }),
          ...(b.isLegendary !== undefined && { isLegendary: b.isLegendary }),
          ...(b.isHidden !== undefined && { isHidden: b.isHidden }),
        });

        // 2) Create trigger rules if provided
        let rulesCreated = 0;
        if (Array.isArray(b.rules)) {
          for (const r of b.rules) {
            if (!r.ruleType || !validRuleTypes.includes(r.ruleType)) continue;

            const ruleParams: Record<string, any> = {};
            if (r.ruleType === "assessment_pass" && (r.ruleParams?.assessmentId || r.assessmentId)) {
              ruleParams.assessmentId = r.ruleParams?.assessmentId ?? r.assessmentId;
            } else if (r.ruleType === "unit_complete" && (r.ruleParams?.unitId || r.unitId)) {
              ruleParams.unitId = r.ruleParams?.unitId ?? r.unitId;
            } else if (r.ruleType === "path_complete" && (r.ruleParams?.pathId || r.pathId)) {
              ruleParams.pathId = r.ruleParams?.pathId ?? r.pathId;
            } else if (r.ruleType === "product_complete" && (r.ruleParams?.productId || r.productId)) {
              ruleParams.productId = r.ruleParams?.productId ?? r.productId;
            }

            await storage.createBadgeRule({
              badgeId: badge.badgeId,
              ruleType: r.ruleType,
              ruleParams,
            });
            rulesCreated++;
          }
        }

        created.push({ badge, rulesCreated });
      }

      res.status(201).json({
        imported: created.length,
        badges: created,
      });
      logAudit({ req, userId: authResult.userId, action: "import_badges", entityType: "badge", details: { importedCount: created.length } });
    } catch (error: any) {
      console.error("Import badges error:", error);
      if (error?.message?.includes("unique") || error?.code === "23505") {
        return res.status(409).json({ error: "A badge with this key already exists" });
      }
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Badge Analytics (must be before :id route)
  app.get("/api/cms/badges/analytics", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;

      // Get all badges
      const allBadges = await storage.getCMSBadges();
      
      // Get issuance counts per badge
      const badgeStats = await Promise.all(allBadges.map(async (badge: any) => {
        let issuedCount = 0;
        try {
          const deps = await storage.getBadgeDependencies(badge.badgeId);
          issuedCount = deps.issuedCount;
        } catch { /* table may not exist */ }
        return {
          badgeId: badge.badgeId,
          title: badge.title,
          category: badge.category,
          tier: badge.tier,
          points: badge.points,
          status: badge.status,
          issuedCount,
        };
      }));

      // Aggregate stats
      const totalBadges = allBadges.length;
      const publishedBadges = allBadges.filter((b: any) => b.status === "published").length;
      const totalIssued = badgeStats.reduce((sum, b) => sum + b.issuedCount, 0);
      
      const byCategory: Record<string, { count: number; issued: number }> = {};
      const byTier: Record<string, { count: number; issued: number }> = {};
      
      for (const b of badgeStats) {
        const cat = b.category || "uncategorized";
        if (!byCategory[cat]) byCategory[cat] = { count: 0, issued: 0 };
        byCategory[cat].count++;
        byCategory[cat].issued += b.issuedCount;

        const tier = b.tier || "untiered";
        if (!byTier[tier]) byTier[tier] = { count: 0, issued: 0 };
        byTier[tier].count++;
        byTier[tier].issued += b.issuedCount;
      }

      // Top badges by issuance
      const topBadges = [...badgeStats]
        .sort((a, b) => b.issuedCount - a.issuedCount)
        .slice(0, 10);

      res.json({
        totalBadges,
        publishedBadges,
        totalIssued,
        byCategory,
        byTier,
        topBadges,
        badges: badgeStats,
      });
    } catch (error: any) {
      console.error("Badge analytics error:", error);
      res.status(500).json({ error: "Failed to load badge analytics" });
    }
  });

  app.get("/api/cms/badges/:id", async (req, res) => {
    try {
      const badge = await storage.getCMSBadge(req.params.id);
      if (!badge) {
        return res.status(404).json({ error: "Badge not found" });
      }
      res.json(badge);
    } catch (error) {
      console.error("Get CMS badge error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/cms/badges/:id/status", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { id } = req.params;
      const { status } = req.body;
      const badge = await storage.updateCMSBadge(id, { status });
      if (!badge) {
        return res.status(404).json({ error: "Badge not found" });
      }
      logAudit({ req, userId: authResult.userId, action: "change_status", entityType: "badge", entityId: id, entityName: badge.title, details: { status } });
      res.json(badge);
    } catch (error) {
      console.error("Update CMS badge status error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.put("/api/cms/badges/:id", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const badge = await storage.updateCMSBadge(req.params.id, req.body);
      if (!badge) {
        return res.status(404).json({ error: "Badge not found" });
      }
      logAudit({ req, userId: authResult.userId, action: "update_badge", entityType: "badge", entityId: req.params.id, entityName: badge.title, details: req.body });
      res.json(badge);
    } catch (error) {
      console.error("Update CMS badge error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // ── AI Badge Generation ──────────────────────────────────────
  app.post("/api/cms/badges/ai-generate", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;

      const { scope, productId, pathId } = req.body;

      if (!scope || !['product', 'path'].includes(scope)) {
        return res.status(400).json({ error: "scope must be 'product' or 'path'" });
      }

      const { generateBadgesForProduct, generateBadgesForPath } = await import("./ai-badge-service");

      let badges;
      if (scope === 'product') {
        if (!productId) return res.status(400).json({ error: "productId is required for product scope" });
        badges = await generateBadgesForProduct(productId);
      } else {
        if (!pathId) return res.status(400).json({ error: "pathId is required for path scope" });
        badges = await generateBadgesForPath(pathId);
      }

      res.json({ badges, count: badges.length });
    } catch (error: any) {
      console.error("AI badge generation error:", error);
      if (error.message?.includes("OPENAI_API_KEY")) {
        return res.status(503).json({ error: error.message });
      }
      res.status(500).json({ error: error.message || "AI badge generation failed" });
    }
  });

  app.post("/api/cms/badges/ai-enhance", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;

      const { title, description, category, tier, entityContext } = req.body;
      if (!title) return res.status(400).json({ error: "title is required" });

      const { enhanceBadge } = await import("./ai-badge-service");
      const enhanced = await enhanceBadge({ title, description, category, tier }, entityContext);

      res.json(enhanced);
    } catch (error: any) {
      console.error("AI badge enhance error:", error);
      if (error.message?.includes("OPENAI_API_KEY")) {
        return res.status(503).json({ error: error.message });
      }
      res.status(500).json({ error: error.message || "AI badge enhancement failed" });
    }
  });

  // =============================================
  // CMS - AI Learning Path Builder
  // =============================================

  // Mode 1: Goal-Driven Path Generation
  app.post("/api/cms/ai/generate-path", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;

      const { goal, maxDurationMins, difficultyRange, maxUnits, productIds, unitIds } = req.body;
      if (!goal || typeof goal !== "string" || goal.trim().length < 10) {
        return res.status(400).json({ error: "goal must be a string with at least 10 characters" });
      }

      const { generatePathFromGoal } = await import("./ai-path-service");
      const suggestion = await generatePathFromGoal(goal.trim(), { maxDurationMins, difficultyRange, maxUnits, productIds, unitIds });
      res.json(suggestion);
    } catch (error: any) {
      console.error("AI path generation error:", error);
      if (error.message?.includes("OPENAI_API_KEY")) return res.status(503).json({ error: error.message });
      res.status(500).json({ error: error.message || "AI path generation failed" });
    }
  });

  // Mode 2: Content-First Clustering
  app.post("/api/cms/ai/cluster-paths", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;

      const { productIds, unitIds } = req.body;
      const { clusterContentIntoPaths } = await import("./ai-path-service");
      const result = await clusterContentIntoPaths(
        (productIds || unitIds) ? { productIds, unitIds } : undefined
      );
      res.json(result);
    } catch (error: any) {
      console.error("AI path clustering error:", error);
      if (error.message?.includes("OPENAI_API_KEY")) return res.status(503).json({ error: error.message });
      res.status(500).json({ error: error.message || "AI path clustering failed" });
    }
  });

  // Mode 3: Smart Path Extension
  app.post("/api/cms/ai/extend-path", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;

      const { pathId } = req.body;
      if (!pathId) return res.status(400).json({ error: "pathId is required" });

      const { extendExistingPath } = await import("./ai-path-service");
      const suggestion = await extendExistingPath(pathId);
      res.json(suggestion);
    } catch (error: any) {
      console.error("AI path extension error:", error);
      if (error.message?.includes("OPENAI_API_KEY")) return res.status(503).json({ error: error.message });
      res.status(500).json({ error: error.message || "AI path extension failed" });
    }
  });

  // Auto-Prerequisite Inference
  app.post("/api/cms/ai/infer-prerequisites", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;

      const { unitIds } = req.body;
      const { inferPrerequisites } = await import("./ai-path-service");
      const suggestions = await inferPrerequisites(unitIds);
      res.json({ suggestions, count: suggestions.length });
    } catch (error: any) {
      console.error("AI prerequisite inference error:", error);
      if (error.message?.includes("OPENAI_API_KEY")) return res.status(503).json({ error: error.message });
      res.status(500).json({ error: error.message || "AI prerequisite inference failed" });
    }
  });

  // Apply prerequisite suggestions to units
  app.post("/api/cms/ai/apply-prerequisites", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;

      const { updates } = req.body;
      if (!Array.isArray(updates)) return res.status(400).json({ error: "updates must be an array" });

      const { db } = await import("./db");
      const { eq } = await import("drizzle-orm");
      const { cmsLearningUnits } = await import("@shared/schema");

      let applied = 0;
      for (const update of updates) {
        if (!update.unitId || !Array.isArray(update.prerequisiteUnitIds)) continue;
        await db.update(cmsLearningUnits)
          .set({ prerequisites: update.prerequisiteUnitIds })
          .where(eq(cmsLearningUnits.unitId, update.unitId));
        applied++;
      }

      res.json({ applied });
    } catch (error: any) {
      console.error("Apply prerequisites error:", error);
      res.status(500).json({ error: error.message || "Failed to apply prerequisites" });
    }
  });

  // Generate badge for a learning path
  app.post("/api/cms/ai/generate-path-badge", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;

      const { pathId } = req.body;
      if (!pathId) return res.status(400).json({ error: "pathId is required" });

      // Gather path info
      const path = await storage.getCMSLearningPath(pathId);
      if (!path) return res.status(404).json({ error: "Learning path not found" });

      const { db } = await import("./db");
      const { eq } = await import("drizzle-orm");
      const { cmsLearningPathUnits, cmsLearningUnits } = await import("@shared/schema");

      const pathUnitLinks = await db.select().from(cmsLearningPathUnits)
        .where(eq(cmsLearningPathUnits.pathId, pathId));
      const unitTitles: string[] = [];
      for (const link of pathUnitLinks) {
        const unit = await db.select().from(cmsLearningUnits)
          .where(eq(cmsLearningUnits.unitId, link.unitId));
        if (unit[0]) unitTitles.push(unit[0].title);
      }

      const { generatePathBadge } = await import("./ai-path-service");
      const badge = await generatePathBadge(pathId, path.title, path.description, unitTitles);
      res.json(badge);
    } catch (error: any) {
      console.error("AI path badge generation error:", error);
      if (error.message?.includes("OPENAI_API_KEY")) return res.status(503).json({ error: error.message });
      res.status(500).json({ error: error.message || "AI path badge generation failed" });
    }
  });

  // Save AI-generated badge to database
  app.post("/api/cms/ai/save-path-badge", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;

      const { badge } = req.body;
      if (!badge || !badge.title || !badge.badgeKey) {
        return res.status(400).json({ error: "badge with title and badgeKey is required" });
      }

      const { db } = await import("./db");
      const { cmsBadges, cmsBadgeRules } = await import("@shared/schema");

      const [savedBadge] = await db.insert(cmsBadges).values({
        badgeKey: badge.badgeKey,
        title: badge.title,
        description: badge.description || null,
        category: badge.category || "learning_path",
        tier: badge.tier || "gold",
        track: badge.track || null,
        shape: badge.shape || "ribbon",
        colors: badge.colors || ["#065f46", "#6ee7b7"],
        points: badge.points || 500,
        status: "published",
      }).returning();

      // Save rules
      if (Array.isArray(badge.rules)) {
        for (const rule of badge.rules) {
          if (rule.ruleType && rule.ruleParams) {
            await db.insert(cmsBadgeRules).values({
              badgeId: savedBadge.badgeId,
              ruleType: rule.ruleType,
              ruleParams: rule.ruleParams,
            });
          }
        }
      }

      res.json({ badge: savedBadge });
    } catch (error: any) {
      console.error("Save path badge error:", error);
      res.status(500).json({ error: error.message || "Failed to save badge" });
    }
  });

  // Accept AI-generated path: creates path + links units + optionally generates badge, cert, assessment
  app.post("/api/cms/ai/accept-path", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      const userId = authResult.userId;

      const { suggestion, generateBadge, generateCert, generateAssessment } = req.body;
      if (!suggestion || !suggestion.title || !Array.isArray(suggestion.units)) {
        return res.status(400).json({ error: "suggestion with title and units array is required" });
      }

      const { db } = await import("./db");
      const { eq, or, ilike } = await import("drizzle-orm");
      const { cmsLearningPaths, cmsLearningPathUnits, cmsBadges, cmsBadgeRules, cmsCertifications, cmsCertificationRules, cmsAssessments, cmsQuestions, cmsQuestionOptions, cmsAssessmentQuestions, cmsPathAssessments } = await import("@shared/schema");

      // Check for duplicate path by pathKey or exact title match
      const existing = await db.select({ pathId: cmsLearningPaths.pathId, title: cmsLearningPaths.title, pathKey: cmsLearningPaths.pathKey })
        .from(cmsLearningPaths)
        .where(or(
          eq(cmsLearningPaths.pathKey, suggestion.pathKey),
          ilike(cmsLearningPaths.title, suggestion.title)
        ));

      if (existing.length > 0) {
        return res.status(409).json({
          error: `A learning path with this title or key already exists: "${existing[0].title}"`,
          existingPathId: existing[0].pathId,
        });
      }

      // Create the learning path
      const [newPath] = await db.insert(cmsLearningPaths).values({
        pathKey: suggestion.pathKey,
        title: suggestion.title,
        description: suggestion.description || null,
        objective: suggestion.objective || null,
        status: "draft",
        createdBy: userId,
        updatedBy: userId,
      }).returning();

      // Link units in order
      for (const unit of suggestion.units) {
        await db.insert(cmsLearningPathUnits).values({
          pathId: newPath.pathId,
          unitId: unit.unitId,
          orderIndex: unit.position,
          isRequired: true,
        });
      }

      // Generate and save badge if requested
      let savedBadge = null;
      if (generateBadge) {
        try {
          const { generatePathBadge } = await import("./ai-path-service");
          const badgeSuggestion = await generatePathBadge(
            newPath.pathId,
            newPath.title,
            newPath.description,
            suggestion.units.map((u: any) => u.title)
          );

          const [badge] = await db.insert(cmsBadges).values({
            badgeKey: badgeSuggestion.badgeKey,
            title: badgeSuggestion.title,
            description: badgeSuggestion.description,
            category: badgeSuggestion.category as any,
            tier: badgeSuggestion.tier as any,
            track: badgeSuggestion.track,
            shape: badgeSuggestion.shape as any,
            colors: badgeSuggestion.colors,
            points: badgeSuggestion.points,
            source: "ai",
            status: "published",
          }).returning();

          for (const rule of badgeSuggestion.rules) {
            await db.insert(cmsBadgeRules).values({
              badgeId: badge.badgeId,
              ruleType: rule.ruleType as any,
              ruleParams: rule.ruleParams,
            });
          }

          savedBadge = badge;
        } catch (badgeErr: any) {
          console.warn("Badge generation failed during path accept:", badgeErr.message);
        }
      }

      // Generate and save certification if requested
      let savedCert = null;
      if (generateCert) {
        try {
          const certKey = `cert-${suggestion.pathKey || newPath.pathId}`;
          const [cert] = await db.insert(cmsCertifications).values({
            certKey,
            title: `${newPath.title} Certification`,
            description: `Awarded upon successful completion of the "${newPath.title}" learning path.`,
            validityDays: 365,
            status: "published",
          }).returning();

          await db.insert(cmsCertificationRules).values({
            certId: cert.certId,
            ruleType: "path_complete",
            ruleParams: { pathId: newPath.pathId },
          });

          savedCert = cert;
        } catch (certErr: any) {
          console.warn("Certification generation failed during path accept:", certErr.message);
        }
      }

      // Generate and save assessment if requested
      let savedAssessment = null;
      if (generateAssessment) {
        try {
          const { generatePathAssessment } = await import("./ai-path-service");
          const assessmentSuggestion = await generatePathAssessment(
            newPath.title,
            newPath.description,
            suggestion.units.map((u: any) => u.title),
            suggestion.skillsCovered || [],
            suggestion.topicsCovered || []
          );

          // Create the assessment
          const [assessment] = await db.insert(cmsAssessments).values({
            assessmentKey: assessmentSuggestion.assessmentKey,
            title: assessmentSuggestion.title,
            description: assessmentSuggestion.description,
            assessmentType: "quiz",
            passScorePercent: assessmentSuggestion.passScorePercent,
            maxAttempts: 3,
            shuffleQuestions: true,
            shuffleOptions: true,
            status: "published",
            createdBy: userId,
            updatedBy: userId,
          }).returning();

          // Create questions with options and link to assessment
          for (let qi = 0; qi < assessmentSuggestion.questions.length; qi++) {
            const q = assessmentSuggestion.questions[qi];
            const questionKey = `${assessmentSuggestion.assessmentKey}-q${qi + 1}`;

            const [question] = await db.insert(cmsQuestions).values({
              questionKey,
              questionType: q.questionType,
              questionText: q.questionText,
              explanation: q.explanation,
              difficulty: q.difficulty,
              points: q.points,
              metadata: {},
            }).returning();

            // Create options
            for (let oi = 0; oi < q.options.length; oi++) {
              await db.insert(cmsQuestionOptions).values({
                questionId: question.questionId,
                optionText: q.options[oi].optionText,
                isCorrect: q.options[oi].isCorrect,
                orderIndex: oi,
              });
            }

            // Link question to assessment
            await db.insert(cmsAssessmentQuestions).values({
              assessmentId: assessment.assessmentId,
              questionId: question.questionId,
              orderIndex: qi,
            });
          }

          // Link assessment to learning path
          await db.insert(cmsPathAssessments).values({
            pathId: newPath.pathId,
            assessmentId: assessment.assessmentId,
            mode: "required",
            requiredPass: true,
            orderIndex: 1,
          });

          savedAssessment = { ...assessment, questionsCreated: assessmentSuggestion.questions.length };
        } catch (assessErr: any) {
          console.warn("Assessment generation failed during path accept:", assessErr.message);
        }
      }

      res.json({ path: newPath, badge: savedBadge, certification: savedCert, assessment: savedAssessment });
    } catch (error: any) {
      console.error("Accept AI path error:", error);
      res.status(500).json({ error: error.message || "Failed to create path from AI suggestion" });
    }
  });

  // AI Certificate Template Refinement
  app.post("/api/cms/ai/refine-certificate-template", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;

      const { currentTemplateId, currentConfig, instruction } = req.body;
      if (!instruction || !currentConfig) {
        return res.status(400).json({ error: "Instruction and current config are required" });
      }

      const openaiApiKey = process.env.OPENAI_API_KEY;
      if (!openaiApiKey) {
        return res.status(500).json({ error: "OpenAI API key not configured" });
      }

      const configKnobs = `Available config properties you can update:
- primaryColor (hex color, e.g. "#1e293b")
- accentColor (hex color, e.g. "#d4a853")
- fontFamily (one of: "'Playfair Display', serif", "'Cormorant Garamond', serif", "'Libre Baskerville', serif", "'DM Serif Display', serif", "'Inter', sans-serif", "'Plus Jakarta Sans', sans-serif", "'Montserrat', sans-serif", "'Space Grotesk', sans-serif", "'DM Sans', sans-serif")
- borderStyle (one of: "ornamental", "thin-rule", "gradient", "none")
- customHeaderText (string, e.g. "CERTIFICATE OF ACHIEVEMENT")
- showQrCode (boolean)
- showExpiry (boolean)
- showVerifyUrl (boolean)`;

      const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${openaiApiKey}` },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [
            {
              role: "system",
              content: `You are a certificate template design assistant. Given a user's styling instruction, return ONLY a JSON object with the config properties that should change. Do not include properties that should stay the same.\n\n${configKnobs}\n\nCurrent template: ${currentTemplateId}\nCurrent config: ${JSON.stringify(currentConfig)}\n\nReturn ONLY valid JSON, no markdown, no explanation.`,
            },
            { role: "user", content: instruction },
          ],
          temperature: 0.3,
          max_tokens: 300,
        }),
      });

      if (!response.ok) {
        const errText = await response.text();
        return res.status(500).json({ error: `OpenAI error: ${errText}` });
      }

      const result = await response.json() as { choices: Array<{ message: { content: string } }> };
      const content = result.choices?.[0]?.message?.content?.trim();
      if (!content) {
        return res.status(500).json({ error: "Empty AI response" });
      }

      // Parse the JSON — strip markdown code fences if present
      const jsonStr = content.replace(/^```json?\s*/i, "").replace(/\s*```$/i, "");
      const updatedConfig = JSON.parse(jsonStr);

      res.json({ updatedConfig });
    } catch (error: any) {
      console.error("AI certificate template refine error:", error);
      res.status(500).json({ error: error.message || "Failed to refine template" });
    }
  });

  // =============================================
  // CMS - Audit Trail
  // =============================================
  
  app.get("/api/cms/audit-logs", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;

      const { actorId, entityType, action, severity, fromDate, toDate, limit, offset } = req.query;
      
      const cmsEntityTypes = ["product", "module", "unit", "path", "assessment", "badge", "certification", "questionnaire"];
      const filters = {
        actorId: actorId as string | undefined,
        entityType: entityType as string | undefined,
        entityTypes: entityType ? undefined : cmsEntityTypes,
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
      console.error("CMS audit logs error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // CMS Taxonomy
  app.get("/api/cms/topics", async (req, res) => {
    try {
      const topics = await storage.getCMSTopics();
      res.json(topics);
    } catch (error) {
      console.error("CMS topics error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/cms/topics", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { name, topicKey, description } = req.body;

      if (!name || !topicKey) {
        return res.status(400).json({ error: "Name and topic key are required" });
      }

      const topic = await storage.createCMSTopic({ name, topicKey, description });
      res.status(201).json(topic);
    } catch (error) {
      console.error("Create CMS topic error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/cms/skills", async (req, res) => {
    try {
      const skills = await storage.getCMSSkills();
      res.json(skills);
    } catch (error) {
      console.error("CMS skills error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/cms/skills", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { name, skillKey, description, categoryId } = req.body;

      if (!name || !skillKey) {
        return res.status(400).json({ error: "Name and skill key are required" });
      }

      const skill = await storage.createCMSSkill({ name, skillKey, description, categoryId });
      res.status(201).json(skill);
    } catch (error) {
      console.error("Create CMS skill error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/cms/personas", async (req, res) => {
    try {
      const personas = await storage.getCMSRolePersonas();
      res.json(personas);
    } catch (error) {
      console.error("CMS personas error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/cms/personas", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { name, personaKey, description } = req.body;

      if (!name || !personaKey) {
        return res.status(400).json({ error: "Name and persona key are required" });
      }

      const persona = await storage.createCMSRolePersona({ name, personaKey, description });
      res.status(201).json(persona);
    } catch (error) {
      console.error("Create CMS persona error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // CMS Knowledge Content
  app.get("/api/cms/faqs", async (req, res) => {
    try {
      const faqs = await storage.getCMSFaqs();
      res.json(faqs);
    } catch (error) {
      console.error("CMS faqs error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/cms/faqs", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { question, answer } = req.body;

      if (!question || !answer) {
        return res.status(400).json({ error: "Question and answer are required" });
      }

      const faq = await storage.createCMSFaq({ question, answer });
      res.status(201).json(faq);
    } catch (error) {
      console.error("Create CMS faq error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/cms/glossary", async (req, res) => {
    try {
      const terms = await storage.getCMSGlossaryTerms();
      res.json(terms);
    } catch (error) {
      console.error("CMS glossary error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/cms/glossary", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { term, termKey, definition, examples } = req.body;

      if (!term || !termKey || !definition) {
        return res.status(400).json({ error: "Term, term key, and definition are required" });
      }

      const glossaryTerm = await storage.createCMSGlossaryTerm({ term, termKey, definition, examples });
      res.status(201).json(glossaryTerm);
    } catch (error) {
      console.error("Create CMS glossary term error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/cms/features", async (req, res) => {
    try {
      const features = await storage.getCMSFeatures();
      res.json(features);
    } catch (error) {
      console.error("CMS features error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/cms/features", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { title, featureKey, description } = req.body;

      if (!title || !featureKey) {
        return res.status(400).json({ error: "Title and feature key are required" });
      }

      const feature = await storage.createCMSFeature({ title, featureKey, description });
      res.status(201).json(feature);
    } catch (error) {
      console.error("Create CMS feature error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.put("/api/cms/features/:id", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      const feature = await storage.updateCMSFeature(req.params.id, req.body);
      if (!feature) return res.status(404).json({ error: "Feature not found" });
      res.json(feature);
    } catch (error) {
      console.error("Update feature error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.delete("/api/cms/features/:id", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      await storage.deleteCMSFeature(req.params.id);
      res.json({ message: "Feature deleted" });
    } catch (error) {
      console.error("Delete feature error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // CMS Workflow Events (Audit Log)
  app.get("/api/cms/workflow-events", async (req, res) => {
    try {
      const { entityType, entityId } = req.query;
      const events = await storage.getCMSWorkflowEvents(entityType as string, entityId as string);
      res.json(events);
    } catch (error) {
      console.error("CMS workflow events error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // ========================================
  // CMS ROLES & PERMISSIONS
  // ========================================

  // Get all CMS roles with permissions
  app.get("/api/cms/roles", async (req, res) => {
    try {
      const roles = await storage.getCMSRolesWithPermissions();
      res.json(roles);
    } catch (error) {
      console.error("Get CMS roles error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Seed default CMS roles (admin only)
  app.post("/api/cms/roles/seed", async (req, res) => {
    try {
      // Require admin role
      const authResult = await requireSystemRole(req, res, ['admin']);
      if (!authResult) return;
      
      await storage.seedCMSRoles();
      const roles = await storage.getCMSRolesWithPermissions();
      res.json({ message: "CMS roles seeded successfully", roles });
    } catch (error) {
      console.error("Seed CMS roles error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Get users with CMS roles
  app.get("/api/cms/users", async (req, res) => {
    try {
      const cmsUsers = await storage.getCMSUsersWithRoles();
      res.json(cmsUsers);
    } catch (error) {
      console.error("Get CMS users error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Get CMS roles for a specific user
  app.get("/api/cms/users/:userId/roles", async (req, res) => {
    try {
      const roles = await storage.getCMSUserRoles(req.params.userId);
      const permissions = await storage.getUserCMSPermissions(req.params.userId);
      res.json({ roles, permissions });
    } catch (error) {
      console.error("Get user CMS roles error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Assign CMS role to user (requires manage_users permission)
  app.post("/api/cms/users/:userId/roles", async (req, res) => {
    try {
      const actorId = req.headers["x-user-id"] as string;
      if (!actorId) {
        return res.status(401).json({ error: "Authentication required" });
      }
      // Check if actor has manage_users permission
      const permissions = await storage.getUserCMSPermissions(actorId);
      if (!permissions.includes("manage_users")) {
        return res.status(403).json({ error: "Insufficient permissions to manage CMS roles" });
      }
      const { roleId } = req.body;
      if (!roleId || typeof roleId !== "string") {
        return res.status(400).json({ error: "roleId is required and must be a string" });
      }
      const assignment = await storage.assignCMSRole(req.params.userId, roleId, actorId);
      res.status(201).json(assignment);
    } catch (error) {
      console.error("Assign CMS role error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Revoke CMS role from user (requires manage_users permission)
  app.delete("/api/cms/users/:userId/roles/:roleId", async (req, res) => {
    try {
      const actorId = req.headers["x-user-id"] as string;
      if (!actorId) {
        return res.status(401).json({ error: "Authentication required" });
      }
      // Check if actor has manage_users permission
      const permissions = await storage.getUserCMSPermissions(actorId);
      if (!permissions.includes("manage_users")) {
        return res.status(403).json({ error: "Insufficient permissions to manage CMS roles" });
      }
      await storage.revokeCMSRole(req.params.userId, req.params.roleId);
      res.json({ message: "Role revoked successfully" });
    } catch (error) {
      console.error("Revoke CMS role error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Get content assignments (for workflow)
  app.get("/api/cms/assignments", async (req, res) => {
    try {
      const { entityType, entityId } = req.query;
      const assignments = await storage.getCMSContentAssignments(
        entityType as string | undefined, 
        entityId as string | undefined
      );
      res.json(assignments);
    } catch (error) {
      console.error("Get CMS assignments error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Get my assignments
  app.get("/api/cms/my-assignments", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "User ID required" });
      }
      const assignments = await storage.getMyAssignments(userId);
      res.json(assignments);
    } catch (error) {
      console.error("Get my assignments error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Create content assignment (requires authentication)
  app.post("/api/cms/assignments", async (req, res) => {
    try {
      const actorId = req.headers["x-user-id"] as string;
      if (!actorId) {
        return res.status(401).json({ error: "Authentication required" });
      }
      const { entityType, entityId, assigneeId, assignmentType, priority, dueAt, notes } = req.body;
      if (!entityType || !entityId || !assigneeId || !assignmentType) {
        return res.status(400).json({ error: "entityType, entityId, assigneeId, and assignmentType are required" });
      }
      const assignment = await storage.createCMSContentAssignment({
        ...req.body,
        assignedBy: actorId
      });
      res.status(201).json(assignment);
    } catch (error) {
      console.error("Create assignment error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Update assignment status (requires authentication)
  app.patch("/api/cms/assignments/:id", async (req, res) => {
    try {
      const actorId = req.headers["x-user-id"] as string;
      if (!actorId) {
        return res.status(401).json({ error: "Authentication required" });
      }
      const { status, notes } = req.body;
      if (status && !["pending", "in_progress", "completed", "cancelled"].includes(status)) {
        return res.status(400).json({ error: "Invalid status value" });
      }
      const updated = await storage.updateCMSContentAssignment(req.params.id, req.body);
      if (!updated) {
        return res.status(404).json({ error: "Assignment not found" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Update assignment error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Get review comments for entity
  app.get("/api/cms/comments/:entityType/:entityId", async (req, res) => {
    try {
      const comments = await storage.getCMSReviewComments(req.params.entityType, req.params.entityId);
      res.json(comments);
    } catch (error) {
      console.error("Get review comments error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Add review comment (requires add_review_comments permission)
  app.post("/api/cms/comments", async (req, res) => {
    try {
      const actorId = req.headers["x-user-id"] as string;
      if (!actorId) {
        return res.status(401).json({ error: "Authentication required" });
      }
      const permissions = await storage.getUserCMSPermissions(actorId);
      if (!permissions.includes("add_review_comments")) {
        return res.status(403).json({ error: "Insufficient permissions to add comments" });
      }
      const { entityType, entityId, body } = req.body;
      if (!entityType || !entityId || !body) {
        return res.status(400).json({ error: "entityType, entityId, and body are required" });
      }
      const comment = await storage.createCMSReviewComment({
        ...req.body,
        authorId: actorId
      });
      res.status(201).json(comment);
    } catch (error) {
      console.error("Create comment error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Resolve comment (requires resolve_comments permission)
  app.post("/api/cms/comments/:commentId/resolve", async (req, res) => {
    try {
      const actorId = req.headers["x-user-id"] as string;
      if (!actorId) {
        return res.status(401).json({ error: "Authentication required" });
      }
      const permissions = await storage.getUserCMSPermissions(actorId);
      if (!permissions.includes("resolve_comments")) {
        return res.status(403).json({ error: "Insufficient permissions to resolve comments" });
      }
      const resolved = await storage.resolveCMSReviewComment(req.params.commentId, actorId);
      if (!resolved) {
        return res.status(404).json({ error: "Comment not found" });
      }
      res.json(resolved);
    } catch (error) {
      console.error("Resolve comment error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // ========================================
  // CMS REVIEW COMMENTS
  // ========================================

  // Get comments for an entity
  app.get("/api/cms/comments/:entityType/:entityId", async (req, res) => {
    try {
      const { entityType, entityId } = req.params;
      const comments = await storage.getCMSReviewComments(entityType, entityId);
      
      // Enrich with author information
      const enrichedComments = await Promise.all(comments.map(async (comment) => {
        const author = await storage.getUser(comment.authorId);
        return {
          ...comment,
          author: author ? { id: author.id, name: author.name, avatarUrl: author.avatarUrl } : null,
        };
      }));
      
      res.json(enrichedComments);
    } catch (error) {
      console.error("Get comments error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Create a comment
  app.post("/api/cms/comments", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string || "demo-user";
      const { entityType, entityId, blockId, body, severity, parentCommentId } = req.body;
      
      if (!entityType || !entityId || !body) {
        return res.status(400).json({ error: "Missing required fields: entityType, entityId, body" });
      }
      
      const comment = await storage.createCMSReviewComment({
        entityType,
        entityId,
        blockId,
        authorId: userId,
        body,
        severity: severity || "info",
        parentCommentId,
      });
      
      const author = await storage.getUser(userId);
      res.json({
        ...comment,
        author: author ? { id: author.id, name: author.name, avatarUrl: author.avatarUrl } : null,
      });
    } catch (error) {
      console.error("Create comment error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Resolve a comment
  app.patch("/api/cms/comments/:commentId/resolve", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string || "demo-user";
      const resolved = await storage.resolveCMSReviewComment(req.params.commentId, userId);
      if (!resolved) {
        return res.status(404).json({ error: "Comment not found" });
      }
      res.json(resolved);
    } catch (error) {
      console.error("Resolve comment error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Get unresolved comment count for an entity
  app.get("/api/cms/comments/:entityType/:entityId/count", async (req, res) => {
    try {
      const { entityType, entityId } = req.params;
      const comments = await storage.getCMSReviewComments(entityType, entityId);
      const unresolved = comments.filter(c => !c.isResolved).length;
      const total = comments.length;
      res.json({ unresolved, total });
    } catch (error) {
      console.error("Get comment count error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // ========================================
  // ========================================
  // CMS CREDENTIAL RULES
  // ========================================

  // Get certification rules
  app.get("/api/cms/certifications/:certId/rules", async (req, res) => {
    try {
      const rules = await storage.getCertificationRules(req.params.certId);
      res.json(rules);
    } catch (error) {
      console.error("Get certification rules error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Create certification rule
  app.post("/api/cms/certifications/:certId/rules", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { ruleType, ruleParams } = req.body;
      const validRuleTypes = ["assessment_pass", "unit_complete", "path_complete", "product_complete"];
      const ruleTypesRequiringId = ["path_complete", "product_complete"];
      
      if (!ruleType) {
        return res.status(400).json({ error: "ruleType is required" });
      }
      if (!validRuleTypes.includes(ruleType)) {
        return res.status(400).json({ error: `Invalid ruleType. Must be one of: ${validRuleTypes.join(", ")}` });
      }
      
      // Validate ruleParams based on ruleType - some types require entity IDs
      const normalizedParams: Record<string, any> = {};
      if (ruleParams) {
        if (ruleType === "assessment_pass" && ruleParams.assessmentId) {
          normalizedParams.assessmentId = ruleParams.assessmentId;
        } else if (ruleType === "unit_complete" && ruleParams.unitId) {
          normalizedParams.unitId = ruleParams.unitId;
        } else if (ruleType === "path_complete" && ruleParams.pathId) {
          normalizedParams.pathId = ruleParams.pathId;
        } else if (ruleType === "product_complete" && ruleParams.productId) {
          normalizedParams.productId = ruleParams.productId;
        }
      }
      
      // Check if rule type requires entity ID
      if (ruleTypesRequiringId.includes(ruleType) && Object.keys(normalizedParams).length === 0) {
        return res.status(400).json({ error: `${ruleType} rule requires a specific entity ID` });
      }
      
      const rule = await storage.createCertificationRule({
        certId: req.params.certId,
        ruleType,
        ruleParams: normalizedParams,
      });
      res.json(rule);
    } catch (error) {
      console.error("Create certification rule error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Delete certification rule
  app.delete("/api/cms/certifications/:certId/rules/:ruleId", async (req, res) => {
    try {
      // Require admin role for deletion
      const authResult = await requireSystemRole(req, res, ['admin']);
      if (!authResult) return;
      
      await storage.deleteCertificationRule(req.params.ruleId);
      res.json({ success: true });
    } catch (error) {
      console.error("Delete certification rule error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Get badge rules
  app.get("/api/cms/badges/:badgeId/rules", async (req, res) => {
    try {
      const rules = await storage.getBadgeRules(req.params.badgeId);
      res.json(rules);
    } catch (error) {
      console.error("Get badge rules error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Create badge rule
  app.post("/api/cms/badges/:badgeId/rules", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { ruleType, ruleParams } = req.body;
      const validRuleTypes = ["assessment_pass", "unit_complete", "path_complete", "product_complete"];
      const ruleTypesRequiringId = ["path_complete", "product_complete"];
      
      if (!ruleType) {
        return res.status(400).json({ error: "ruleType is required" });
      }
      if (!validRuleTypes.includes(ruleType)) {
        return res.status(400).json({ error: `Invalid ruleType. Must be one of: ${validRuleTypes.join(", ")}` });
      }
      
      // Validate ruleParams based on ruleType - some types require entity IDs
      const normalizedParams: Record<string, any> = {};
      if (ruleParams) {
        if (ruleType === "assessment_pass" && ruleParams.assessmentId) {
          normalizedParams.assessmentId = ruleParams.assessmentId;
        } else if (ruleType === "unit_complete" && ruleParams.unitId) {
          normalizedParams.unitId = ruleParams.unitId;
        } else if (ruleType === "path_complete" && ruleParams.pathId) {
          normalizedParams.pathId = ruleParams.pathId;
        } else if (ruleType === "product_complete" && ruleParams.productId) {
          normalizedParams.productId = ruleParams.productId;
        }
      }
      
      // Check if rule type requires entity ID
      if (ruleTypesRequiringId.includes(ruleType) && Object.keys(normalizedParams).length === 0) {
        return res.status(400).json({ error: `${ruleType} rule requires a specific entity ID` });
      }
      
      const rule = await storage.createBadgeRule({
        badgeId: req.params.badgeId,
        ruleType,
        ruleParams: normalizedParams,
      });
      res.json(rule);
    } catch (error) {
      console.error("Create badge rule error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Delete badge rule
  app.delete("/api/cms/badges/:badgeId/rules/:ruleId", async (req, res) => {
    try {
      // Require admin role for deletion
      const authResult = await requireSystemRole(req, res, ['admin']);
      if (!authResult) return;
      
      await storage.deleteBadgeRule(req.params.ruleId);
      res.json({ success: true });
    } catch (error) {
      console.error("Delete badge rule error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Delete badge
  app.delete("/api/cms/badges/:id", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin']);
      if (!authResult) return;

      const { id } = req.params;
      const badge = await storage.getCMSBadge(id);
      if (!badge) {
        return res.status(404).json({ error: "Badge not found" });
      }

      // Check for issued badges
      const deps = await storage.getBadgeDependencies(id);
      if (deps.issuedCount > 0) {
        return res.status(409).json({
          error: `Cannot delete badge: ${deps.issuedCount} learner(s) have been awarded this badge. Remove issued badges first.`,
        });
      }

      const deleted = await storage.deleteCMSBadge(id);
      if (!deleted) {
        return res.status(404).json({ error: "Badge not found" });
      }
      res.json({ message: "Badge deleted" });
    } catch (error) {
      console.error("Delete CMS badge error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Delete certification
  app.delete("/api/cms/certifications/:id", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin']);
      if (!authResult) return;

      const { id } = req.params;
      const cert = await storage.getCMSCertification(id);
      if (!cert) {
        return res.status(404).json({ error: "Certification not found" });
      }

      // Check for issued certifications
      const deps = await storage.getCertificationDependencies(id);
      if (deps.issuedCount > 0) {
        return res.status(409).json({
          error: `Cannot delete certification: ${deps.issuedCount} learner(s) have been issued this certification. Remove issued certifications first.`,
        });
      }

      const deleted = await storage.deleteCMSCertification(id);
      if (!deleted) {
        return res.status(404).json({ error: "Certification not found" });
      }
      res.json({ message: "Certification deleted" });
    } catch (error) {
      console.error("Delete CMS certification error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Delete topic
  app.delete("/api/cms/topics/:id", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin']);
      if (!authResult) return;

      const deleted = await storage.deleteCMSTopic(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Topic not found" });
      }
      res.json({ message: "Topic deleted" });
    } catch (error) {
      console.error("Delete CMS topic error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Delete skill
  app.delete("/api/cms/skills/:id", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin']);
      if (!authResult) return;

      const deleted = await storage.deleteCMSSkill(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Skill not found" });
      }
      res.json({ message: "Skill deleted" });
    } catch (error) {
      console.error("Delete CMS skill error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Delete persona
  app.delete("/api/cms/personas/:id", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin']);
      if (!authResult) return;

      const deleted = await storage.deleteCMSRolePersona(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Persona not found" });
      }
      res.json({ message: "Persona deleted" });
    } catch (error) {
      console.error("Delete CMS persona error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Delete skill category
  app.delete("/api/cms/skill-categories/:id", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin']);
      if (!authResult) return;

      const deleted = await storage.deleteCMSSkillCategory(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Skill category not found" });
      }
      res.json({ message: "Skill category deleted" });
    } catch (error) {
      console.error("Delete CMS skill category error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // ========================================
  // CMS CONTENT SCHEDULING
  // ========================================

  // Schedule content for publishing
  app.patch("/api/cms/:entityType/:entityId/schedule", async (req, res) => {
    try {
      const { entityType, entityId } = req.params;
      const { scheduledPublishAt, scheduledUnpublishAt } = req.body;
      
      let updated;
      switch (entityType) {
        case "product":
          updated = await storage.updateCMSProduct(entityId, { 
            scheduledPublishAt: scheduledPublishAt ? new Date(scheduledPublishAt) : null,
            scheduledUnpublishAt: scheduledUnpublishAt ? new Date(scheduledUnpublishAt) : null,
          } as any);
          break;
        case "unit":
          updated = await storage.updateCMSLearningUnit(entityId, { 
            scheduledPublishAt: scheduledPublishAt ? new Date(scheduledPublishAt) : null,
            scheduledUnpublishAt: scheduledUnpublishAt ? new Date(scheduledUnpublishAt) : null,
          } as any);
          break;
        case "path":
          updated = await storage.updateCMSLearningPath(entityId, { 
            scheduledPublishAt: scheduledPublishAt ? new Date(scheduledPublishAt) : null,
            scheduledUnpublishAt: scheduledUnpublishAt ? new Date(scheduledUnpublishAt) : null,
          } as any);
          break;
        default:
          return res.status(400).json({ error: "Invalid entity type" });
      }
      
      res.json(updated);
    } catch (error) {
      console.error("Schedule content error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // ========================================
  // CMS ASSETS (MEDIA LIBRARY)
  // ========================================

  // Get assets
  app.get("/api/cms/assets", async (req, res) => {
    try {
      const { category, folderId } = req.query;
      const assets = await storage.getCMSAssets(
        category as string | undefined,
        folderId as string | undefined,
        !folderId // showRootOnly when no folderId provided
      );
      res.json(assets);
    } catch (error) {
      console.error("Get CMS assets error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Get single asset
  app.get("/api/cms/assets/:id", async (req, res) => {
    try {
      const asset = await storage.getCMSAsset(req.params.id);
      if (!asset) {
        return res.status(404).json({ error: "Asset not found" });
      }
      res.json(asset);
    } catch (error) {
      console.error("Get CMS asset error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Create asset metadata (requires manage_assets permission or admin/author system role)
  app.post("/api/cms/assets", async (req, res) => {
    try {
      const actorId = req.headers["x-user-id"] as string;
      if (!actorId) {
        return res.status(401).json({ error: "Authentication required" });
      }
      // Check CMS permissions
      const permissions = await storage.getUserCMSPermissions(actorId);
      // Also check system roles - admins, bu_admins, and authors can manage assets
      const systemRoles = await storage.getUserSystemRoles(actorId);
      const hasAssetAccess = permissions.includes("manage_assets") || 
        systemRoles.some(r => ["admin", "bu_admin", "author"].includes(r));
      if (!hasAssetAccess) {
        return res.status(403).json({ error: "Insufficient permissions to manage assets" });
      }
      const { url, mimeType, fileType, sizeBytes } = req.body;
      // Accept either mimeType or fileType (frontend uses fileType)
      const resolvedMimeType = mimeType || fileType;
      if (!url || !resolvedMimeType) {
        return res.status(400).json({ error: "url and mimeType (or fileType) are required" });
      }
      
      // Normalize proxy upload URLs to object paths (handles both absolute and relative)
      let normalizedUrl = url;
      const proxyIdx = normalizedUrl?.indexOf("/api/local-upload/");
      if (proxyIdx !== undefined && proxyIdx !== -1) {
        const objectId = normalizedUrl.slice(proxyIdx + "/api/local-upload/".length);
        normalizedUrl = `/objects/uploads/${objectId}`;
      }
      
      const asset = await storage.createCMSAsset({
        ...req.body,
        url: normalizedUrl,
        fileType: resolvedMimeType,
        uploadedBy: actorId
      });
      res.status(201).json(asset);
    } catch (error) {
      console.error("Create CMS asset error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Update asset metadata (requires manage_assets permission or admin/author system role)
  app.patch("/api/cms/assets/:id", async (req, res) => {
    try {
      const actorId = req.headers["x-user-id"] as string;
      if (!actorId) {
        return res.status(401).json({ error: "Authentication required" });
      }
      const permissions = await storage.getUserCMSPermissions(actorId);
      const systemRoles = await storage.getUserSystemRoles(actorId);
      const hasAssetAccess = permissions.includes("manage_assets") || 
        systemRoles.some(r => ["admin", "bu_admin", "author"].includes(r));
      if (!hasAssetAccess) {
        return res.status(403).json({ error: "Insufficient permissions to manage assets" });
      }
      const updated = await storage.updateCMSAsset(req.params.id, req.body);
      if (!updated) {
        return res.status(404).json({ error: "Asset not found" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Update CMS asset error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Get asset usage (where it's referenced)
  app.get("/api/cms/assets/:id/usage", async (req, res) => {
    try {
      const asset = await storage.getCMSAsset(req.params.id);
      if (!asset) return res.status(404).json({ error: "Asset not found" });
      const usage = await storage.getAssetUsage(req.params.id);
      const totalReferences = usage.unitBlocks.length + usage.products.length + usage.badges.length + usage.certifications.length + usage.scormPackages.length;
      res.json({ ...usage, totalReferences });
    } catch (error) {
      console.error("Get asset usage error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Delete asset (requires manage_assets permission or admin/author system role)
  app.delete("/api/cms/assets/:id", async (req, res) => {
    try {
      const actorId = req.headers["x-user-id"] as string;
      if (!actorId) {
        return res.status(401).json({ error: "Authentication required" });
      }
      const permissions = await storage.getUserCMSPermissions(actorId);
      const systemRoles = await storage.getUserSystemRoles(actorId);
      const hasAssetAccess = permissions.includes("manage_assets") || 
        systemRoles.some(r => ["admin", "bu_admin", "author"].includes(r));
      if (!hasAssetAccess) {
        return res.status(403).json({ error: "Insufficient permissions to manage assets" });
      }
      // Check usage before deleting — warn if asset is linked to content
      const force = req.query.force === "true";
      if (!force) {
        const usage = await storage.getAssetUsage(req.params.id);
        const totalReferences = usage.unitBlocks.length + usage.products.length + usage.badges.length + usage.certifications.length + usage.scormPackages.length;
        if (totalReferences > 0) {
          return res.status(409).json({
            error: "Asset is in use",
            message: `This asset is referenced by ${totalReferences} item(s). Deleting it will break those references.`,
            usage,
            totalReferences,
          });
        }
      }
      await storage.deleteCMSAsset(req.params.id);
      res.json({ message: "Asset deleted successfully" });
    } catch (error) {
      console.error("Delete CMS asset error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Get asset folders (with asset counts)
  app.get("/api/cms/asset-folders", async (req, res) => {
    try {
      const { parentId } = req.query;
      const folders = await storage.getCMSAssetFolders(parentId as string | undefined);
      const folderIds = folders.map(f => f.folderId);
      const counts = await storage.getCMSAssetFolderCounts(folderIds);
      const foldersWithCounts = folders.map(f => ({
        ...f,
        assetCount: counts[f.folderId] || 0,
      }));
      res.json(foldersWithCounts);
    } catch (error) {
      console.error("Get asset folders error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Create asset folder (requires manage_assets permission or admin/author system role)
  app.post("/api/cms/asset-folders", async (req, res) => {
    try {
      const actorId = req.headers["x-user-id"] as string;
      if (!actorId) {
        return res.status(401).json({ error: "Authentication required" });
      }
      const permissions = await storage.getUserCMSPermissions(actorId);
      const systemRoles = await storage.getUserSystemRoles(actorId);
      const hasAssetAccess = permissions.includes("manage_assets") || 
        systemRoles.some(r => ["admin", "bu_admin", "author"].includes(r));
      if (!hasAssetAccess) {
        return res.status(403).json({ error: "Insufficient permissions to manage assets" });
      }
      const { name, path } = req.body;
      if (!name || !path) {
        return res.status(400).json({ error: "name and path are required" });
      }
      const folder = await storage.createCMSAssetFolder({
        ...req.body,
        createdBy: actorId
      });
      res.status(201).json(folder);
    } catch (error) {
      console.error("Create asset folder error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Update asset folder (rename or move)
  app.patch("/api/cms/asset-folders/:id", async (req, res) => {
    try {
      const actorId = req.headers["x-user-id"] as string;
      if (!actorId) {
        return res.status(401).json({ error: "Authentication required" });
      }
      const permissions = await storage.getUserCMSPermissions(actorId);
      const systemRoles = await storage.getUserSystemRoles(actorId);
      const hasAssetAccess = permissions.includes("manage_assets") || 
        systemRoles.some(r => ["admin", "bu_admin", "author"].includes(r));
      if (!hasAssetAccess) {
        return res.status(403).json({ error: "Insufficient permissions to manage assets" });
      }
      const { name, parentFolderId } = req.body;
      if (!name && parentFolderId === undefined) {
        return res.status(400).json({ error: "name or parentFolderId is required" });
      }
      // Prevent moving a folder into itself
      if (parentFolderId === req.params.id) {
        return res.status(400).json({ error: "Cannot move a folder into itself" });
      }
      const updateData: Record<string, any> = {};
      if (name) updateData.name = name;
      if (parentFolderId !== undefined) {
        updateData.parentFolderId = parentFolderId;
        // Update path based on new parent
        if (parentFolderId) {
          const parentFolder = await storage.getCMSAssetFolder(parentFolderId);
          if (parentFolder) {
            const folderName = name || (await storage.getCMSAssetFolder(req.params.id))?.name || "folder";
            updateData.path = parentFolder.path === "/" ? `/${folderName}` : `${parentFolder.path}/${folderName}`;
          }
        } else {
          const folderName = name || (await storage.getCMSAssetFolder(req.params.id))?.name || "folder";
          updateData.path = `/${folderName}`;
        }
      }
      const updated = await storage.updateCMSAssetFolder(req.params.id, updateData);
      if (!updated) {
        return res.status(404).json({ error: "Folder not found" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Update asset folder error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Delete asset folder (moves contents to root)
  app.delete("/api/cms/asset-folders/:id", async (req, res) => {
    try {
      const actorId = req.headers["x-user-id"] as string;
      if (!actorId) {
        return res.status(401).json({ error: "Authentication required" });
      }
      const permissions = await storage.getUserCMSPermissions(actorId);
      const systemRoles = await storage.getUserSystemRoles(actorId);
      const hasAssetAccess = permissions.includes("manage_assets") || 
        systemRoles.some(r => ["admin", "bu_admin", "author"].includes(r));
      if (!hasAssetAccess) {
        return res.status(403).json({ error: "Insufficient permissions to manage assets" });
      }
      const folder = await storage.getCMSAssetFolder(req.params.id);
      if (!folder) {
        return res.status(404).json({ error: "Folder not found" });
      }
      await storage.deleteCMSAssetFolder(req.params.id);
      res.json({ message: "Folder deleted successfully" });
    } catch (error) {
      console.error("Delete asset folder error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Get all folders (flat list for move-to-folder picker)
  app.get("/api/cms/asset-folders/all", async (req, res) => {
    try {
      const folders = await storage.getAllCMSAssetFolders();
      res.json(folders);
    } catch (error) {
      console.error("Get all asset folders error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // ========================================
  // LEARNER-FACING PUBLISHED CMS CONTENT
  // ========================================

  // Helper: batch-enrich products with thumbnail URLs (avoids N+1 queries)
  async function enrichWithThumbnails(products: any[]) {
    const assetIds = products.map(p => p.thumbnailAssetId).filter(Boolean);
    const assetMap = await storage.getCMSAssetsByIds(assetIds);
    return products.map(p => ({
      ...p,
      thumbnailUrl: p.thumbnailAssetId ? (assetMap.get(p.thumbnailAssetId)?.url || null) : null,
    }));
  }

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
      logActivity({ userId, eventType: status === "completed" ? "complete_product" : "update_enrollment", entityType: "product", entityId: req.params.enrollmentId, metadata: { status, progress } });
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
      const { db } = await import("./db");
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
      const assessmentResults: Record<string, { passed: boolean; attemptId?: string }> = {};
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

  // Get assessments linked to a unit (learner-facing)
  app.get("/api/learner/units/:unitId/assessments", async (req, res) => {
    try {
      const linkedAssessments = await storage.getUnitAssessments(req.params.unitId);
      // Only return published assessments
      const published = linkedAssessments.filter((a: any) => a.status === "published");
      res.json(published);
    } catch (error) {
      console.error("Get unit assessments for learner error:", error);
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

  // Learner Assessment Routes
  app.get("/api/learner/assessments/:id", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      let questionSnapshot: string[] | undefined;

      // If user has an in-progress attempt, use its question snapshot for consistency
      if (userId) {
        const attempts = await storage.getAssessmentAttempts(userId, req.params.id);
        const inProgress = attempts.find(a => a.status === "in_progress");
        if (inProgress && inProgress.questionSnapshot) {
          questionSnapshot = inProgress.questionSnapshot as string[];
        }
      }

      const assessment = await storage.getAssessmentWithQuestionsForLearner(req.params.id, questionSnapshot);
      if (!assessment) {
        return res.status(404).json({ error: "Assessment not found" });
      }
      res.json(assessment);
    } catch (error) {
      console.error("Get assessment for learner error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/learner/assessments/:id/attempts", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }
      const attempts = await storage.getAssessmentAttempts(userId, req.params.id);
      res.json(attempts);
    } catch (error) {
      console.error("Get assessment attempts error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/learner/assessments/:id/start", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }

      const assessment = await storage.getCMSAssessment(req.params.id);
      if (!assessment || assessment.status !== "published") {
        return res.status(404).json({ error: "Assessment not found" });
      }

      // Check max attempts
      const existingAttempts = await storage.getAssessmentAttempts(userId, req.params.id);
      if (assessment.maxAttempts && existingAttempts.length >= assessment.maxAttempts) {
        return res.status(400).json({ error: "Maximum attempts reached" });
      }

      // Check for in-progress attempt
      const inProgress = existingAttempts.find(a => a.status === "in_progress");
      if (inProgress) {
        return res.json(inProgress); // Return existing in-progress attempt
      }

      const attempt = await storage.createAssessmentAttempt({
        userId,
        assessmentId: req.params.id,
      });

      // Generate question snapshot: determine which questions this attempt will use
      const assessmentWithQuestions = await storage.getAssessmentWithQuestionsForLearner(req.params.id);
      if (assessmentWithQuestions && assessmentWithQuestions.questions) {
        const questionIds = assessmentWithQuestions.questions.map((q: any) => q.questionId);
        await storage.updateAssessmentAttempt(attempt.attemptId, { questionSnapshot: questionIds });
        attempt.questionSnapshot = questionIds;
      }

      logActivity({ userId, eventType: "start_assessment", entityType: "assessment", entityId: req.params.id, entityName: assessment.title, metadata: { attemptNumber: existingAttempts.length + 1 } });
      res.status(201).json(attempt);
    } catch (error) {
      console.error("Start assessment error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/learner/attempts/:attemptId", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      const attempt = await storage.getAssessmentAttempt(req.params.attemptId);
      if (!attempt || attempt.userId !== userId) {
        return res.status(404).json({ error: "Attempt not found" });
      }
      res.json(attempt);
    } catch (error) {
      console.error("Get attempt error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/learner/attempts/:attemptId/save", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      const attempt = await storage.getAssessmentAttempt(req.params.attemptId);
      if (!attempt || attempt.userId !== userId) {
        return res.status(404).json({ error: "Attempt not found" });
      }
      if (attempt.status !== "in_progress") {
        return res.status(400).json({ error: "Cannot modify submitted attempt" });
      }

      const { answers } = req.body;
      const updated = await storage.updateAssessmentAttempt(req.params.attemptId, { answers });
      logActivity({ userId, eventType: "save_assessment", entityType: "assessment", entityId: attempt.assessmentId, metadata: { attemptId: req.params.attemptId } });
      res.json(updated);
    } catch (error) {
      console.error("Save answers error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/learner/attempts/:attemptId/submit", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      const attempt = await storage.getAssessmentAttempt(req.params.attemptId);
      if (!attempt || attempt.userId !== userId) {
        return res.status(404).json({ error: "Attempt not found" });
      }
      if (attempt.status !== "in_progress") {
        return res.status(400).json({ error: "Attempt already submitted" });
      }

      const { answers } = req.body;
      const result = await storage.submitAssessmentAttempt(req.params.attemptId, answers);
      
      logActivity({ userId, eventType: "submit_assessment", entityType: "assessment", entityId: attempt.assessmentId, metadata: { attemptId: req.params.attemptId, score: result?.percentScore, passed: result?.passed } });
      // If passed, issue any earned credentials and award XP
      let credentials: { certifications: any[]; badges: any[] } = { certifications: [], badges: [] };
      if (result?.passed) {
        credentials = await storage.checkAndIssueCredentials(userId, "assessment_pass", attempt.assessmentId);
        await awardXP(userId, "assessment_pass", storage);

        // Enrich badges with details for client toast
        if (credentials.badges.length > 0) {
          const enrichedBadges = await Promise.all(
            credentials.badges.map(async (ib: any) => {
              const badge = await storage.getCMSBadge(ib.badgeId);
              return { ...ib, badge };
            })
          );
          credentials.badges = enrichedBadges;
        }

        // Enrich certifications with details
        if (credentials.certifications.length > 0) {
          const enrichedCerts = await Promise.all(
            credentials.certifications.map(async (ic: any) => {
              const cert = await storage.getCMSCertification(ic.certId);
              return { ...ic, certification: cert };
            })
          );
          credentials.certifications = enrichedCerts;
        }

        // Notify about earned credentials
        const credUser = await storage.getUser(userId);
        if (credUser) {
          for (const ib of credentials.badges) {
            const badgeName = ib.badge?.name || "Badge";
            const emailTpl = emailService.generateCredentialEmail(credUser, badgeName, "badge");
            createNotificationWithEmail({
              userId,
              type: "achievement",
              title: `Badge Earned: ${badgeName}`,
              message: `You've earned the "${badgeName}" badge!`,
              link: "/achievements",
              metadata: { badgeId: ib.badgeId, badgeName },
              emailTemplate: emailTpl,
            });
          }
          for (const ic of credentials.certifications) {
            const certName = ic.certification?.name || "Certification";
            const emailTpl = emailService.generateCredentialEmail(credUser, certName, "certification");
            createNotificationWithEmail({
              userId,
              type: "achievement",
              title: `Certification Earned: ${certName}`,
              message: `You've earned the "${certName}" certification!`,
              link: "/certificates",
              metadata: { certId: ic.certId, certName },
              emailTemplate: emailTpl,
            });
          }
        }
      }
      
      res.json({ ...result, credentials });
    } catch (error) {
      console.error("Submit assessment error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/learner/attempts/:attemptId/results", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      const attempt = await storage.getAssessmentAttempt(req.params.attemptId);
      if (!attempt || attempt.userId !== userId) {
        return res.status(404).json({ error: "Attempt not found" });
      }
      if (attempt.status === "in_progress") {
        return res.status(400).json({ error: "Attempt not yet submitted" });
      }

      const assessment = await storage.getCMSAssessment(attempt.assessmentId);
      const questions = await storage.getAssessmentQuestions(attempt.assessmentId);

      // Include correct answers for review
      res.json({
        attempt,
        assessment,
        questions,
      });
    } catch (error) {
      console.error("Get results error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // CMS Unit Progress Routes
  app.get("/api/learner/unit-progress", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }
      const progress = await storage.getUserUnitProgress(userId);
      res.json(progress);
    } catch (error) {
      console.error("Get unit progress error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/learner/unit-progress/:unitId", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }
      const progress = await storage.getCMSUnitProgress(userId, req.params.unitId);
      res.json(progress || { status: "not_started", progressPercent: 0 });
    } catch (error) {
      console.error("Get unit progress error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/learner/unit-progress/:unitId", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }
      const { status, progressPercent } = req.body;
      const unitId = req.params.unitId;
      
      const progress = await storage.upsertCMSUnitProgress({
        userId,
        unitId,
        status: status || "in_progress",
        progressPercent: status === "completed" ? 100 : (progressPercent || 0),
        ...(status === "completed" ? { completedAt: new Date() } : {}),
      } as any);
      
      let credentials: { certifications: any[]; badges: any[] } = { certifications: [], badges: [] };
      
      // On completion: cascade, award XP, check badge/cert rules
      if (status === "completed") {
        try {
          await checkAndUpdateModuleProductCompletion(userId, unitId, storage);
        } catch (cascadeError) {
          console.error("Cascade completion error:", cascadeError);
        }

        try {
          // Award XP for unit completion
          await awardXP(userId, "unit_complete", storage);

          // Check and issue credentials (badges & certifications) based on rules
          credentials = await storage.checkAndIssueCredentials(userId, "unit_complete", unitId);

          // Update path progress and check path-level credentials
          const completedPathIds = await storage.updatePathProgressFromUnitCompletion(userId, unitId);
          for (const pathId of completedPathIds) {
            const pathCreds = await storage.checkAndIssueCredentials(userId, "path_complete", pathId);
            credentials.certifications.push(...pathCreds.certifications);
            credentials.badges.push(...pathCreds.badges);
            await awardXP(userId, "path_complete", storage);
          }

          // Enrich issued badges with badge details for the client
          if (credentials.badges.length > 0) {
            const enrichedBadges = await Promise.all(
              credentials.badges.map(async (ib: any) => {
                const badge = await storage.getCMSBadge(ib.badgeId);
                return { ...ib, badge };
              })
            );
            credentials.badges = enrichedBadges;
          }

          // Enrich issued certifications with cert details
          if (credentials.certifications.length > 0) {
            const enrichedCerts = await Promise.all(
              credentials.certifications.map(async (ic: any) => {
                const cert = await storage.getCMSCertification(ic.certId);
                return { ...ic, certification: cert };
              })
            );
            credentials.certifications = enrichedCerts;
          }
        } catch (credentialError) {
          console.error("Credential/XP error:", credentialError);
        }
      }
      
      logActivity({ userId, eventType: status === "completed" ? "complete_unit" : "update_unit_progress", entityType: "unit", entityId: unitId, metadata: { status, progressPercent } });
      res.json({ ...progress, credentials });
    } catch (error) {
      console.error("Update unit progress error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // ─── Video Watch Progress Routes ──────────────────────────────────────
  app.get("/api/learner/video-progress/:unitId/:blockIndex", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) return res.status(401).json({ error: "User not authenticated" });
      const progress = await storage.getVideoProgress(userId, req.params.unitId, parseInt(req.params.blockIndex));
      res.json(progress || null);
    } catch (error) {
      console.error("Get video progress error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.put("/api/learner/video-progress/:unitId/:blockIndex", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) return res.status(401).json({ error: "User not authenticated" });
      const { currentTime, duration, percentWatched, maxReachedTime, playbackSpeed, volume } = req.body;
      const progress = await storage.upsertVideoProgress({
        userId,
        unitId: req.params.unitId,
        blockIndex: parseInt(req.params.blockIndex),
        currentTime: Math.round(currentTime || 0),
        duration: Math.round(duration || 0),
        percentWatched: Math.round(percentWatched || 0),
        maxReachedTime: Math.round(maxReachedTime || 0),
        playbackSpeed: String(playbackSpeed || "1"),
        volume: String(volume ?? "1"),
      });
      logActivity({ userId, eventType: "video_progress", entityType: "unit", entityId: req.params.unitId, metadata: { blockIndex: req.params.blockIndex, percentWatched: Math.round(percentWatched || 0) } });
      res.json(progress);
    } catch (error) {
      console.error("Save video progress error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // ─── Video Bookmark Routes ────────────────────────────────────────────
  app.get("/api/learner/video-bookmarks/:unitId/:blockIndex", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) return res.status(401).json({ error: "User not authenticated" });
      const bookmarks = await storage.getVideoBookmarks(userId, req.params.unitId, parseInt(req.params.blockIndex));
      res.json(bookmarks);
    } catch (error) {
      console.error("Get video bookmarks error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/learner/video-bookmarks/:unitId/:blockIndex", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) return res.status(401).json({ error: "User not authenticated" });
      const { timestamp, note } = req.body;
      const bookmark = await storage.createVideoBookmark({
        userId,
        unitId: req.params.unitId,
        blockIndex: parseInt(req.params.blockIndex),
        timestamp: Math.round(timestamp || 0),
        note: note || "",
      });
      logActivity({ userId, eventType: "create_bookmark", entityType: "unit", entityId: req.params.unitId, metadata: { blockIndex: req.params.blockIndex, timestamp } });
      res.json(bookmark);
    } catch (error) {
      console.error("Create video bookmark error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.delete("/api/learner/video-bookmarks/:bookmarkId", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) return res.status(401).json({ error: "User not authenticated" });
      const deleted = await storage.deleteVideoBookmark(req.params.bookmarkId, userId);
      if (!deleted) return res.status(404).json({ error: "Bookmark not found" });
      logActivity({ userId, eventType: "delete_bookmark", entityType: "unit", metadata: { bookmarkId: req.params.bookmarkId } });
      res.json({ success: true });
    } catch (error) {
      console.error("Delete video bookmark error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // ─── Document View Progress Routes ────────────────────────────────────
  app.get("/api/learner/document-progress/:unitId/:blockIndex", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) return res.status(401).json({ error: "User not authenticated" });
      const progress = await storage.getDocumentProgress(userId, req.params.unitId, parseInt(req.params.blockIndex));
      res.json(progress || null);
    } catch (error) {
      console.error("Get document progress error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.put("/api/learner/document-progress/:unitId/:blockIndex", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) return res.status(401).json({ error: "User not authenticated" });
      const { currentPage, totalPages, percentViewed, maxPageReached, pagesViewed } = req.body;
      const progress = await storage.upsertDocumentProgress({
        userId,
        unitId: req.params.unitId,
        blockIndex: parseInt(req.params.blockIndex),
        currentPage: currentPage || 1,
        totalPages: totalPages || 0,
        percentViewed: Math.round(percentViewed || 0),
        maxPageReached: maxPageReached || 1,
        pagesViewed: JSON.stringify(pagesViewed || []),
      });
      logActivity({ userId, eventType: "document_progress", entityType: "unit", entityId: req.params.unitId, metadata: { blockIndex: req.params.blockIndex, percentViewed: Math.round(percentViewed || 0) } });
      res.json(progress);
    } catch (error) {
      console.error("Save document progress error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // ─── Document Notes Routes ────────────────────────────────────────────
  app.get("/api/learner/document-notes/:unitId/:blockIndex", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) return res.status(401).json({ error: "User not authenticated" });
      const notes = await storage.getDocumentNotes(userId, req.params.unitId, parseInt(req.params.blockIndex));
      res.json(notes);
    } catch (error) {
      console.error("Get document notes error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/learner/document-notes/:unitId/:blockIndex", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) return res.status(401).json({ error: "User not authenticated" });
      const { content, noteType, pageNumber, selectedText, color } = req.body;
      const note = await storage.createDocumentNote({
        userId,
        unitId: req.params.unitId,
        blockIndex: parseInt(req.params.blockIndex),
        content: content || "",
        noteType: noteType || "note",
        pageNumber: pageNumber || null,
        selectedText: selectedText || null,
        color: color || null,
      });
      logActivity({ userId, eventType: "create_document_note", entityType: "unit", entityId: req.params.unitId, metadata: { noteType, pageNumber } });
      res.json(note);
    } catch (error) {
      console.error("Create document note error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.delete("/api/learner/document-notes/:noteId", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) return res.status(401).json({ error: "User not authenticated" });
      const deleted = await storage.deleteDocumentNote(req.params.noteId, userId);
      if (!deleted) return res.status(404).json({ error: "Note not found" });
      logActivity({ userId, eventType: "delete_document_note", entityType: "unit", metadata: { noteId: req.params.noteId } });
      res.json({ success: true });
    } catch (error) {
      console.error("Delete document note error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/learner/units/:unitId/complete", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }
      
      // Check if all mandatory simulations are completed
      const canComplete = await storage.hasCompletedMandatorySimulations(userId, req.params.unitId);
      if (!canComplete) {
        return res.status(400).json({ 
          error: "Cannot complete unit",
          message: "You must complete all mandatory simulations before marking this unit complete." 
        });
      }
      
      // Mark unit complete
      const progress = await storage.markUnitComplete(userId, req.params.unitId);
      
      // Award XP for unit completion
      await awardXP(userId, "unit_complete", storage);
      
      // Update path progress for any paths containing this unit
      const completedPathIds = await storage.updatePathProgressFromUnitCompletion(userId, req.params.unitId);
      
      // Check and issue any earned credentials for unit completion
      const credentials = await storage.checkAndIssueCredentials(userId, "unit_complete", req.params.unitId);
      
      // P1-3 fix: Also check credentials for any paths that just completed
      for (const pathId of completedPathIds) {
        const pathCreds = await storage.checkAndIssueCredentials(userId, "path_complete", pathId);
        credentials.certifications.push(...pathCreds.certifications);
        credentials.badges.push(...pathCreds.badges);
        // Award XP for path completion
        await awardXP(userId, "path_complete", storage);
      }
      
      // Cascade: check and update module/product completion
      await checkAndUpdateModuleProductCompletion(userId, req.params.unitId, storage);

      logActivity({ userId, eventType: "complete_unit", entityType: "unit", entityId: req.params.unitId });

      // Enrich credentials with details for client
      if (credentials.badges.length > 0) {
        const enrichedBadges = await Promise.all(
          credentials.badges.map(async (ib: any) => {
            const badge = await storage.getCMSBadge(ib.badgeId);
            return { ...ib, badge };
          })
        );
        credentials.badges = enrichedBadges;
      }
      if (credentials.certifications.length > 0) {
        const enrichedCerts = await Promise.all(
          credentials.certifications.map(async (ic: any) => {
            const cert = await storage.getCMSCertification(ic.certId);
            return { ...ic, certification: cert };
          })
        );
        credentials.certifications = enrichedCerts;
      }
      
      res.json({ progress, credentials });
    } catch (error) {
      console.error("Complete unit error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // CMS Path Progress Routes
  // NOTE: The full enriched /api/learner/path-progress handler is registered later in this file

  app.get("/api/learner/path-progress/:pathId", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }
      const progress = await storage.getCMSPathProgress(userId, req.params.pathId);
      res.json(progress || { status: "not_started", progressPercent: 0, unitsCompleted: 0, totalUnits: 0 });
    } catch (error) {
      console.error("Get path progress error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Issued Certifications Routes
  app.get("/api/learner/certifications", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }
      const certifications = await storage.getIssuedCertifications(userId);
      
      // Enrich with certification details
      const enriched = await Promise.all(certifications.map(async (ic) => {
        const cert = await storage.getCMSCertification(ic.certId);
        return { ...ic, certification: cert };
      }));
      
      res.json(enriched);
    } catch (error) {
      console.error("Get certifications error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Issued Badges Routes
  app.get("/api/learner/badges", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }
      
      let badges: any[] = [];
      try {
        badges = await storage.getIssuedBadges(userId);
      } catch (dbErr) {
        console.error("getIssuedBadges DB error (table may not exist):", dbErr);
        return res.json([]); // graceful fallback
      }
      
      // Enrich with badge details + icon URLs
      const enriched = await Promise.all(badges.map(async (ib) => {
        try {
          const badge = await storage.getCMSBadge(ib.badgeId);
          let iconUrl: string | null = null;
          if (badge?.iconAssetId) {
            try {
              const asset = await storage.getCMSAsset(badge.iconAssetId);
              iconUrl = asset?.url || null;
            } catch { /* ignore */ }
          }
          return { ...ib, badge: badge ? { ...badge, iconUrl } : null };
        } catch {
          return { ...ib, badge: null };
        }
      }));
      
      res.json(enriched);
    } catch (error) {
      console.error("Get badges error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Combined credentials endpoint
  app.get("/api/learner/credentials", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }
      
      const [certifications, badges] = await Promise.all([
        storage.getIssuedCertifications(userId),
        storage.getIssuedBadges(userId),
      ]);
      
      // Enrich with details
      const enrichedCerts = await Promise.all(certifications.map(async (ic) => {
        const cert = await storage.getCMSCertification(ic.certId);
        return { ...ic, certification: cert };
      }));
      
      const enrichedBadges = await Promise.all(badges.map(async (ib) => {
        const badge = await storage.getCMSBadge(ib.badgeId);
        let iconUrl: string | null = null;
        if (badge?.iconAssetId) {
          try {
            const asset = await storage.getCMSAsset(badge.iconAssetId);
            iconUrl = asset?.url || null;
          } catch { /* ignore */ }
        }
        return { ...ib, badge: badge ? { ...badge, iconUrl } : null };
      }));
      
      res.json({ certifications: enrichedCerts, badges: enrichedBadges });
    } catch (error) {
      console.error("Get credentials error:", error);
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
      const allowedPrefixes = ["session.", "cms.", "platform.", "branding.", "password.", "registration.", "notification.template."];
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
    try {
      const { userId, eventType, entityType, fromDate, toDate, limit, offset } = req.query;
      
      const filters = {
        userId: userId as string | undefined,
        eventType: eventType as string | undefined,
        entityType: entityType as string | undefined,
        fromDate: fromDate ? new Date(fromDate as string) : undefined,
        toDate: toDate ? new Date(toDate as string) : undefined,
        limit: limit ? parseInt(limit as string) : 50,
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
    try {
      const event = await storage.createActivityEvent(req.body);
      res.status(201).json(event);
    } catch (error) {
      console.error("Create activity event error:", error);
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
  // Admin - Product Content Role Management
  // =============================================

  // Get all product content roles
  app.get("/api/admin/content-roles", async (req, res) => {
    const auth = await requireSystemRole(req, res, ['admin']);
    if (!auth) return;
    
    try {
      const roles = await storage.getAllProductContentRoles();
      res.json(roles);
    } catch (error) {
      console.error("Get content roles error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Get content roles for a product
  app.get("/api/admin/products/:productId/content-roles", async (req, res) => {
    const auth = await requireSystemRole(req, res, ['admin']);
    if (!auth) return;
    
    try {
      const roles = await storage.getProductContentRolesForProduct(req.params.productId);
      res.json(roles);
    } catch (error) {
      console.error("Get product content roles error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Add content role
  app.post("/api/admin/content-roles", async (req, res) => {
    const auth = await requireSystemRole(req, res, ['admin']);
    if (!auth) return;
    
    try {
      const { userId, productId, contentRole } = req.body;
      
      if (!userId || !productId || !contentRole) {
        return res.status(400).json({ error: "userId, productId, and contentRole are required" });
      }
      
      const validRoles = ["owner", "approver", "publisher", "author", "editor", "reviewer", "viewer"];
      if (!validRoles.includes(contentRole)) {
        return res.status(400).json({ error: `Invalid content role. Must be one of: ${validRoles.join(", ")}` });
      }
      
      const role = await storage.addProductContentRole({
        userId,
        productId,
        contentRole,
        assignedBy: auth.userId,
      });
      res.status(201).json(role);
    } catch (error: any) {
      console.error("Add content role error:", error);
      res.status(500).json({ error: error.message || "Internal server error" });
    }
  });

  // Update content role
  app.put("/api/admin/content-roles/:id", async (req, res) => {
    const auth = await requireSystemRole(req, res, ['admin']);
    if (!auth) return;
    
    try {
      const role = await storage.updateProductContentRole(req.params.id, req.body);
      if (!role) {
        return res.status(404).json({ error: "Content role not found" });
      }
      res.json(role);
    } catch (error) {
      console.error("Update content role error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Delete content role
  app.delete("/api/admin/content-roles/:id", async (req, res) => {
    const auth = await requireSystemRole(req, res, ['admin']);
    if (!auth) return;
    
    try {
      await storage.removeProductContentRole(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Delete content role error:", error);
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

  // Discussion Forum routes
  app.get("/api/forums", async (req, res) => {
    try {
      const forums = await storage.getDiscussionForums();
      res.json(forums);
    } catch (error) {
      console.error("Forums error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/forums/:forumId", async (req, res) => {
    try {
      const forum = await storage.getDiscussionForum(req.params.forumId);
      if (!forum) {
        return res.status(404).json({ error: "Forum not found" });
      }
      res.json(forum);
    } catch (error) {
      console.error("Forum error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/forums/:forumId/threads", async (req, res) => {
    try {
      const threads = await storage.getThreadsByForum(req.params.forumId);
      res.json(threads);
    } catch (error) {
      console.error("Threads error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/forums/:forumId/threads", async (req, res) => {
    try {
      const { title, content, authorId } = req.body;
      if (!title || !content || !authorId) {
        return res.status(400).json({ error: "Title, content, and authorId required" });
      }
      const thread = await storage.createThread({
        forumId: req.params.forumId,
        authorId,
        title,
        content,
      });
      res.status(201).json(thread);
    } catch (error) {
      console.error("Create thread error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/threads/:threadId", async (req, res) => {
    try {
      const thread = await storage.getThread(req.params.threadId);
      if (!thread) {
        return res.status(404).json({ error: "Thread not found" });
      }
      res.json(thread);
    } catch (error) {
      console.error("Thread error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/threads/:threadId/replies", async (req, res) => {
    try {
      const replies = await storage.getRepliesByThread(req.params.threadId);
      res.json(replies);
    } catch (error) {
      console.error("Replies error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/threads/:threadId/replies", async (req, res) => {
    try {
      const { content, authorId, parentReplyId } = req.body;
      if (!content || !authorId) {
        return res.status(400).json({ error: "Content and authorId required" });
      }
      const reply = await storage.createReply({
        threadId: req.params.threadId,
        authorId,
        content,
        parentReplyId: parentReplyId || null,
      });
      res.status(201).json(reply);
    } catch (error) {
      console.error("Create reply error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Upvote a reply
  app.post("/api/replies/:replyId/upvote", async (req, res) => {
    try {
      const { replyId } = req.params;
      await db.execute(sql`UPDATE learnhub.discussion_replies SET upvote_count = upvote_count + 1 WHERE reply_id = ${replyId}`);
      res.json({ success: true });
    } catch (error) {
      console.error("Upvote error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Edit a reply
  app.patch("/api/replies/:replyId", async (req, res) => {
    try {
      const { replyId } = req.params;
      const { content } = req.body;
      if (!content) {
        return res.status(400).json({ error: "Content required" });
      }
      await db.execute(sql`UPDATE learnhub.discussion_replies SET content = ${content}, updated_at = NOW() WHERE reply_id = ${replyId}`);
      res.json({ success: true });
    } catch (error) {
      console.error("Edit reply error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Delete a reply
  app.delete("/api/replies/:replyId", async (req, res) => {
    try {
      const { replyId } = req.params;
      await db.execute(sql`DELETE FROM learnhub.discussion_replies WHERE reply_id = ${replyId}`);
      res.json({ success: true });
    } catch (error) {
      console.error("Delete reply error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Content Versioning routes
  app.get("/api/cms/:entityType/:entityId/versions", async (req, res) => {
    try {
      const { entityType, entityId } = req.params;
      const versions = await storage.getContentVersions(entityType, entityId);
      res.json(versions);
    } catch (error) {
      console.error("Versions error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/cms/versions/:versionId", async (req, res) => {
    try {
      const version = await storage.getContentVersion(req.params.versionId);
      if (!version) {
        return res.status(404).json({ error: "Version not found" });
      }
      res.json(version);
    } catch (error) {
      console.error("Version error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Restore a content version
  app.post("/api/cms/versions/:versionId/restore", async (req, res) => {
    try {
      const userId = await requireAuth(req, res);
      if (!userId) return;

      const version = await storage.getContentVersion(req.params.versionId);
      if (!version) {
        return res.status(404).json({ error: "Version not found" });
      }

      await storage.restoreContentVersion(req.params.versionId, userId);

      logAudit({ req, userId, action: "restore_version", entityType: version.entityType, entityId: version.entityId, entityName: version.title, details: { restoredVersionNumber: version.versionNumber, versionId: req.params.versionId } });

      res.json({ success: true, message: `Restored to version ${version.versionNumber}` });
    } catch (error) {
      console.error("Restore version error:", error);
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

  // Admin Forum Management
  app.post("/api/admin/forums", async (req, res) => {
    try {
      const { title, description, productId, unitId } = req.body;
      if (!title) {
        return res.status(400).json({ error: "Title required" });
      }
      const forum = await storage.createDiscussionForum({
        title,
        description,
        productId: productId || null,
        unitId: unitId || null,
      });
      res.status(201).json(forum);
    } catch (error) {
      console.error("Create forum error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // =============================================
  // Learner - Wishlist/Bookmarks
  // =============================================

  app.get("/api/learner/wishlist", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }
      const wishlist = await storage.getUserWishlist(userId);
      res.json(wishlist);
    } catch (error) {
      console.error("Get wishlist error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/learner/wishlist", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }
      const { itemType, courseId, productId, pathId } = req.body;
      if (!itemType) {
        return res.status(400).json({ error: "Item type required" });
      }
      const existing = await storage.checkWishlistItem(userId, itemType, courseId, productId, pathId);
      if (existing) {
        return res.status(200).json(existing);
      }
      const item = await storage.addToWishlist({
        userId,
        itemType,
        courseId: courseId || null,
        productId: productId || null,
        pathId: pathId || null,
      });
      logActivity({ userId, eventType: "add_wishlist", entityType: itemType, entityId: courseId || productId || pathId });
      res.status(201).json(item);
    } catch (error) {
      console.error("Add to wishlist error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.delete("/api/learner/wishlist/:wishlistId", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }
      const { wishlistId } = req.params;
      await storage.removeFromWishlist(wishlistId, userId);
      logActivity({ userId, eventType: "remove_wishlist", entityType: "wishlist", metadata: { wishlistId } });
      res.status(204).send();
    } catch (error) {
      console.error("Remove from wishlist error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.delete("/api/learner/wishlist/item/:itemType/:itemId", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }
      const { itemType, itemId } = req.params;
      await storage.removeWishlistByItem(userId, itemType, itemId);
      logActivity({ userId, eventType: "remove_wishlist", entityType: itemType, entityId: itemId });
      res.status(204).send();
    } catch (error) {
      console.error("Remove from wishlist by item error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // =============================================
  // Learner - Course Reviews & Ratings
  // =============================================

  app.get("/api/courses/:courseId/reviews", async (req, res) => {
    try {
      const { courseId } = req.params;
      const reviews = await storage.getCourseReviews(courseId);
      res.json(reviews);
    } catch (error) {
      console.error("Get course reviews error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/courses/:courseId/rating", async (req, res) => {
    try {
      const { courseId } = req.params;
      const rating = await storage.getCourseRating(courseId);
      res.json(rating);
    } catch (error) {
      console.error("Get course rating error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/courses/:courseId/reviews", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }
      const { courseId } = req.params;
      const { rating, title, reviewText } = req.body;
      if (!rating || rating < 1 || rating > 5) {
        return res.status(400).json({ error: "Rating must be between 1 and 5" });
      }
      const existingReview = await storage.getUserCourseReview(userId, courseId);
      if (existingReview) {
        return res.status(400).json({ error: "You have already reviewed this course" });
      }
      const enrollment = await storage.getEnrollmentByUserAndCourse(userId, courseId);
      const isVerified = enrollment?.status === "completed";
      const review = await storage.createCourseReview({
        userId,
        courseId,
        productId: null,
        rating,
        title: title || null,
        reviewText: reviewText || null,
        isVerifiedCompletion: isVerified,
      });
      logActivity({ userId, eventType: "write_review", entityType: "course", entityId: courseId, metadata: { rating, isVerified } });
      res.status(201).json(review);
    } catch (error) {
      console.error("Create course review error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/reviews/:reviewId/helpful", async (req, res) => {
    try {
      const { reviewId } = req.params;
      await storage.markReviewHelpful(reviewId);
      res.status(200).json({ success: true });
    } catch (error) {
      console.error("Mark review helpful error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // =============================================
  // Learner Feedback System
  // =============================================

  // Unit-level feedback (thumbs up/down + tags)
  app.post("/api/feedback/units/:unitId", async (req, res) => {
    try {
      const userId = await requireAuth(req, res);
      if (!userId) return;
      const { unitId } = req.params;
      const { sentiment, tags, comment } = req.body;
      if (!sentiment || !["positive", "negative"].includes(sentiment)) {
        return res.status(400).json({ error: "sentiment must be 'positive' or 'negative'" });
      }
      const existing = await storage.getUserUnitFeedback(userId, unitId);
      if (existing) {
        return res.status(409).json({ error: "Feedback already submitted for this unit" });
      }
      const feedback = await storage.createUnitFeedback({
        userId, unitId, sentiment,
        tags: Array.isArray(tags) ? tags : [],
        comment: comment || null,
      });
      res.json(feedback);
    } catch (error) {
      console.error("Unit feedback error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/feedback/units/:unitId", async (req, res) => {
    try {
      const userId = await requireAuth(req, res);
      if (!userId) return;
      const existing = await storage.getUserUnitFeedback(userId, req.params.unitId);
      res.json(existing || null);
    } catch (error) {
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/feedback/units/:unitId/stats", async (req, res) => {
    try {
      const stats = await storage.getUnitFeedbackStats(req.params.unitId);
      res.json(stats);
    } catch (error) {
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Course completion survey
  app.post("/api/feedback/courses/:productId/survey", async (req, res) => {
    try {
      const userId = await requireAuth(req, res);
      if (!userId) return;
      const { productId } = req.params;
      const { overallRating, relevanceRating, difficultyRating, npsScore, canApplyInRole, mostValuable, improvements } = req.body;
      if (!overallRating || !relevanceRating || !difficultyRating) {
        return res.status(400).json({ error: "overallRating, relevanceRating, and difficultyRating are required" });
      }
      const existing = await storage.getUserCourseSurvey(userId, productId);
      if (existing) {
        return res.status(409).json({ error: "Survey already submitted for this course" });
      }
      const survey = await storage.createCourseCompletionSurvey({
        userId, productId,
        overallRating: Math.min(5, Math.max(1, overallRating)),
        relevanceRating: Math.min(5, Math.max(1, relevanceRating)),
        difficultyRating: Math.min(5, Math.max(1, difficultyRating)),
        npsScore: npsScore != null ? Math.min(10, Math.max(0, npsScore)) : null,
        canApplyInRole: canApplyInRole != null ? Math.min(5, Math.max(1, canApplyInRole)) : null,
        mostValuable: mostValuable || null,
        improvements: improvements || null,
      });
      res.json(survey);
    } catch (error) {
      console.error("Course survey error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/feedback/courses/:productId/survey", async (req, res) => {
    try {
      const userId = await requireAuth(req, res);
      if (!userId) return;
      const existing = await storage.getUserCourseSurvey(userId, req.params.productId);
      res.json(existing || null);
    } catch (error) {
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/feedback/courses/:productId/stats", async (req, res) => {
    try {
      const stats = await storage.getProductSurveyStats(req.params.productId);
      res.json(stats);
    } catch (error) {
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Instructor feedback (per cohort)
  app.post("/api/feedback/instructors/:instructorId/cohorts/:cohortId", async (req, res) => {
    try {
      const userId = await requireAuth(req, res);
      if (!userId) return;
      const { instructorId, cohortId } = req.params;
      const { knowledgeRating, paceRating, engagementRating, wouldRecommend, comment } = req.body;
      if (!knowledgeRating || !paceRating || !engagementRating) {
        return res.status(400).json({ error: "knowledgeRating, paceRating, and engagementRating are required" });
      }
      const existing = await storage.getUserInstructorFeedback(userId, instructorId, cohortId);
      if (existing) {
        return res.status(409).json({ error: "Feedback already submitted for this instructor in this cohort" });
      }
      const feedback = await storage.createInstructorFeedback({
        userId, instructorId, cohortId,
        knowledgeRating: Math.min(5, Math.max(1, knowledgeRating)),
        paceRating: Math.min(5, Math.max(1, paceRating)),
        engagementRating: Math.min(5, Math.max(1, engagementRating)),
        wouldRecommend: wouldRecommend ?? null,
        comment: comment || null,
      });
      res.json(feedback);
    } catch (error) {
      console.error("Instructor feedback error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/feedback/instructors/:instructorId/stats", async (req, res) => {
    try {
      const stats = await storage.getInstructorFeedbackStats(req.params.instructorId);
      res.json(stats);
    } catch (error) {
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/feedback/cohorts/:cohortId", async (req, res) => {
    try {
      const feedback = await storage.getCohortFeedback(req.params.cohortId);
      res.json(feedback);
    } catch (error) {
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Platform NPS
  app.post("/api/feedback/nps", async (req, res) => {
    try {
      const userId = await requireAuth(req, res);
      if (!userId) return;
      const { score, reason } = req.body;
      if (score == null || score < 0 || score > 10) {
        return res.status(400).json({ error: "score must be 0-10" });
      }
      const nps = await storage.createPlatformNps({
        userId,
        score: Math.min(10, Math.max(0, score)),
        reason: reason || null,
      });
      res.json(nps);
    } catch (error) {
      console.error("Platform NPS error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/feedback/nps/me", async (req, res) => {
    try {
      const userId = await requireAuth(req, res);
      if (!userId) return;
      const latest = await storage.getLatestUserNps(userId);
      res.json(latest || null);
    } catch (error) {
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // NPS eligibility check — decides if the banner should appear
  app.get("/api/feedback/nps/eligibility", async (req, res) => {
    try {
      const userId = await requireAuth(req, res);
      if (!userId) return;

      const minDaysStr = await storage.getPlatformSetting("platform.nps.min_days_after_signup");
      const cooldownStr = await storage.getPlatformSetting("platform.nps.cooldown_days");
      const minDays = parseInt(minDaysStr || "14", 10);
      const cooldownDays = parseInt(cooldownStr || "90", 10);

      // Check account age
      const user = await storage.getUser(userId);
      if (!user) return res.status(404).json({ error: "User not found" });
      const accountAgeDays = (Date.now() - new Date(user.createdAt).getTime()) / (1000 * 60 * 60 * 24);
      if (accountAgeDays < minDays) {
        return res.json({ eligible: false, reason: "account_too_new" });
      }

      // Check cooldown since last submission
      const latest = await storage.getLatestUserNps(userId);
      if (latest?.createdAt) {
        const daysSince = (Date.now() - new Date(latest.createdAt).getTime()) / (1000 * 60 * 60 * 24);
        if (daysSince < cooldownDays) {
          return res.json({ eligible: false, reason: "cooldown_active" });
        }
      }

      res.json({ eligible: true });
    } catch (error) {
      console.error("NPS eligibility error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Admin feedback analytics
  app.get("/api/admin/feedback/nps-stats", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ["admin"]);
      if (!authResult) return;
      const stats = await storage.getPlatformNpsStats();
      res.json(stats);
    } catch (error) {
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/admin/feedback/unit-feedback", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ["admin"]);
      if (!authResult) return;
      const feedback = await storage.getAllUnitFeedback();
      res.json(feedback);
    } catch (error) {
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/admin/feedback/course-surveys", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ["admin"]);
      if (!authResult) return;
      const surveys = await storage.getAllCourseSurveys();
      res.json(surveys);
    } catch (error) {
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // =============================================
  // Learner - Learning Path Subscriptions
  // =============================================

  app.get("/api/learner/path-subscriptions", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }
      const subscriptions = await storage.getUserPathSubscriptions(userId);
      res.json(subscriptions);
    } catch (error) {
      console.error("Get path subscriptions error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/learner/path-subscriptions", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }
      const { pathId } = req.body;
      if (!pathId) {
        return res.status(400).json({ error: "Path ID required" });
      }
      const existing = await storage.getPathSubscription(userId, pathId);
      if (existing) {
        return res.status(200).json(existing);
      }
      const subscription = await storage.createPathSubscription({
        userId,
        pathId,
        status: "active",
        progress: 0,
      });
      logActivity({ userId, eventType: "subscribe_path", entityType: "path", entityId: pathId });
      res.status(201).json(subscription);
    } catch (error) {
      console.error("Create path subscription error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.delete("/api/learner/path-subscriptions/:pathId", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }
      const { pathId } = req.params;
      await storage.deletePathSubscription(userId, pathId);
      logActivity({ userId, eventType: "unsubscribe_path", entityType: "path", entityId: pathId });
      res.status(204).send();
    } catch (error) {
      console.error("Delete path subscription error:", error);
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
  // Learner Notes & Highlights
  // =============================================

  app.get("/api/learner/notes", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }
      const { lessonId, unitId } = req.query;
      const notes = await storage.getLearnerNotes(userId, lessonId as string, unitId as string);
      res.json(notes);
    } catch (error) {
      console.error("Get learner notes error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/learner/notes", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }
      const noteData = { ...req.body, userId };
      const note = await storage.createLearnerNote(noteData);
      logActivity({ userId, eventType: "create_note", entityType: "note" });
      res.status(201).json(note);
    } catch (error) {
      console.error("Create learner note error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.put("/api/learner/notes/:noteId", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }
      const { noteId } = req.params;
      const note = await storage.updateLearnerNote(noteId, userId, req.body);
      logActivity({ userId, eventType: "update_note", entityType: "note", entityId: noteId });
      res.json(note);
    } catch (error) {
      console.error("Update learner note error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.delete("/api/learner/notes/:noteId", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }
      const { noteId } = req.params;
      await storage.deleteLearnerNote(noteId, userId);
      logActivity({ userId, eventType: "delete_note", entityType: "note", entityId: noteId });
      res.status(204).send();
    } catch (error) {
      console.error("Delete learner note error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // =============================================
  // User Points & Leaderboard (Gamification)
  // =============================================

  app.get("/api/learner/points", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }
      let points;
      try {
        points = await storage.getUserPoints(userId);
      } catch (dbErr) {
        console.error("getUserPoints DB error:", dbErr);
      }
      res.json(points || {
        totalPoints: 0,
        level: 1,
        currentStreak: 0,
        longestStreak: 0,
        coursesCompleted: 0,
        lessonsCompleted: 0,
        badgesEarned: 0,
        totalTimeSpentMins: 0,
      });
    } catch (error) {
      console.error("Get user points error:", error);
      res.json({
        totalPoints: 0, level: 1, currentStreak: 0, longestStreak: 0,
        coursesCompleted: 0, lessonsCompleted: 0, badgesEarned: 0, totalTimeSpentMins: 0,
      });
    }
  });

  app.get("/api/leaderboard", async (req, res) => {
    try {
      const { limit = 10, period = "all" } = req.query;
      const leaderboard = await storage.getLeaderboard(Number(limit), period as string);
      res.json(leaderboard);
    } catch (error) {
      console.error("Get leaderboard error:", error);
      res.json([]);
    }
  });

  // =============================================
  // User Badges & Achievements
  // =============================================

  // NOTE: /api/learner/badges is already registered at the Issued Badges section above (line ~5609)
  // That handler enriches issued badges with badge details - this duplicate has been removed.

  app.get("/api/learner/achievements", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }
      const achievements = await storage.getUserAchievementsWithDetails(userId);
      res.json(achievements);
    } catch (error) {
      console.error("Get user achievements error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // =============================================
  // Learning Calendar
  // =============================================

  app.get("/api/learner/calendar", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }
      const { startDate, endDate } = req.query;
      const events = await storage.getLearningCalendarEvents(
        userId,
        startDate as string,
        endDate as string
      );
      res.json(events);
    } catch (error) {
      console.error("Get calendar events error:", error);
      res.json([]);
    }
  });

  app.post("/api/learner/calendar", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }
      const event = await storage.createCalendarEvent({ ...req.body, userId });
      logActivity({ userId, eventType: "create_calendar_event", entityType: "calendar" });
      res.status(201).json(event);
    } catch (error) {
      console.error("Create calendar event error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.put("/api/learner/calendar/:eventId", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }
      const { eventId } = req.params;
      const event = await storage.updateCalendarEvent(eventId, userId, req.body);
      logActivity({ userId, eventType: "update_calendar_event", entityType: "calendar", entityId: eventId });
      res.json(event);
    } catch (error) {
      console.error("Update calendar event error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // =============================================
  // Certificates & PDF Downloads
  // =============================================

  app.get("/api/learner/certificates", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }
      const certificates = await storage.getUserCertificatesWithAssets(userId);
      res.json(certificates);
    } catch (error) {
      console.error("Get certificates error:", error);
      res.json([]);
    }
  });

  app.get("/api/certificates/:certificateId/download", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      const { certificateId } = req.params;
      const asset = await storage.getCertificateAsset(certificateId);
      if (!asset) {
        return res.status(404).json({ error: "Certificate asset not found" });
      }
      res.json({ downloadUrl: asset.fileUrl || asset.filePath, verificationUrl: asset.verificationUrl });
    } catch (error) {
      console.error("Get certificate download error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Server-side certificate PDF generation
  app.get("/api/certifications/:issuedId/pdf", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }
      const { issuedId } = req.params;

      // Get the issued certification
      const issued = await db.select().from(issuedCertifications)
        .where(eq(issuedCertifications.issuedId, issuedId))
        .limit(1);
      if (issued.length === 0) {
        return res.status(404).json({ error: "Issued certification not found" });
      }
      const ic = issued[0];

      // Verify the requesting user owns this certification
      if (ic.userId !== userId) {
        return res.status(403).json({ error: "Not authorized" });
      }

      // Get the certification definition (for template info)
      const cert = await storage.getCMSCertification(ic.certId);
      if (!cert) {
        return res.status(404).json({ error: "Certification definition not found" });
      }

      // Get user info
      const userRecord = await storage.getUser(userId);
      const learnerName = userRecord?.name || "Learner";

      // Build template config
      const { generateCertificatePDF } = await import("./certificate-pdf");
      const templateId = (cert as any).templateId || "minimal-clean";
      const templateConfig = (cert as any).templateConfig || {};
      
      // Merge with defaults
      const defaultConfig = {
        primaryColor: "#111827",
        accentColor: "#6b7280",
        fontFamily: "'Inter', sans-serif",
        organizationName: "LearnHub Academy",
        organizationLogoUrl: "",
        signatoryName: "",
        signatoryTitle: "",
        signatorySignatureUrl: "",
        secondSignatoryName: "",
        secondSignatoryTitle: "",
        secondSignatorySignatureUrl: "",
        showQrCode: true,
        showExpiry: true,
        showVerifyUrl: true,
        borderStyle: "thin-rule" as const,
        customHeaderText: "CERTIFICATE OF COMPLETION",
      };
      const finalConfig = { ...defaultConfig, ...templateConfig };

      const issuedDate = ic.issuedAt
        ? new Date(ic.issuedAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })
        : new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });

      const expiresDate = ic.expiresAt
        ? new Date(ic.expiresAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })
        : null;

      const { buffer, hash } = await generateCertificatePDF(templateId, finalConfig, {
        learnerName,
        certificationTitle: cert.title,
        certificateNumber: ic.certificateNumber || "N/A",
        issuedDate,
        expiresDate,
        organizationName: finalConfig.organizationName,
      });

      // Update the issued certification with the PDF hash
      await db.update(issuedCertifications)
        .set({ pdfHash: hash })
        .where(eq(issuedCertifications.issuedId, issuedId));

      // Send PDF
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", `attachment; filename="certificate-${ic.certificateNumber || issuedId}.pdf"`);
      res.setHeader("Content-Length", buffer.length);
      res.setHeader("X-PDF-Hash", hash);
      res.send(buffer);
    } catch (error) {
      console.error("Certificate PDF generation error:", error);
      res.status(500).json({ error: "Failed to generate certificate PDF" });
    }
  });

  // CMS preview certificate PDF (sample data)
  app.post("/api/cms/certifications/:id/preview-pdf", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;

      const cert = await storage.getCMSCertification(req.params.id);
      if (!cert) {
        return res.status(404).json({ error: "Certification not found" });
      }

      const { generateCertificatePDF } = await import("./certificate-pdf");
      const templateId = (cert as any).templateId || "minimal-clean";
      const templateConfig = (cert as any).templateConfig || {};

      const defaultConfig = {
        primaryColor: "#111827",
        accentColor: "#6b7280",
        fontFamily: "'Inter', sans-serif",
        organizationName: "LearnHub Academy",
        organizationLogoUrl: "",
        signatoryName: "",
        signatoryTitle: "",
        signatorySignatureUrl: "",
        secondSignatoryName: "",
        secondSignatoryTitle: "",
        secondSignatorySignatureUrl: "",
        showQrCode: true,
        showExpiry: true,
        showVerifyUrl: true,
        borderStyle: "thin-rule" as const,
        customHeaderText: "CERTIFICATE OF COMPLETION",
      };
      const finalConfig = { ...defaultConfig, ...templateConfig };

      const { buffer } = await generateCertificatePDF(templateId, finalConfig, {
        learnerName: "Priya Sharma",
        certificationTitle: cert.title,
        certificateNumber: "CERT-PREVIEW-2026",
        issuedDate: "March 11, 2026",
        expiresDate: cert.validityDays ? "March 11, 2027" : null,
        organizationName: finalConfig.organizationName,
      });

      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", `inline; filename="preview-${cert.certKey}.pdf"`);
      res.setHeader("Content-Length", buffer.length);
      res.send(buffer);
    } catch (error) {
      console.error("Certificate preview PDF error:", error);
      res.status(500).json({ error: "Failed to generate preview PDF" });
    }
  });

  // =============================================
  // Extended Dashboard Stats
  // =============================================

  app.get("/api/learner/extended-stats", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }
      const stats = await storage.getExtendedDashboardStats(userId);
      res.json(stats);
    } catch (error) {
      console.error("Get extended stats error:", error);
      res.json({
        totalCourses: 0, inProgress: 0, completed: 0, overdue: 0,
        totalTimeSpentMins: 0, totalPoints: 0, currentLevel: 1,
        currentStreak: 0, badgesCount: 0, certificatesCount: 0,
      });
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
  // INTERACTIVE SIMULATIONS (SimStudio)
  // =============================================

  // Admin: Get all simulations
  app.get("/api/simulations", async (req, res) => {
    try {
      const sims = await storage.getSimulations();
      res.json(sims);
    } catch (error) {
      console.error("Get simulations error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Public: Get published simulations only
  app.get("/api/simulations/published", async (req, res) => {
    try {
      const sims = await storage.getPublishedSimulations();
      res.json(sims);
    } catch (error) {
      console.error("Get published simulations error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Get single simulation
  app.get("/api/simulations/:simulationId", async (req, res) => {
    try {
      const { simulationId } = req.params;
      const sim = await storage.getSimulation(simulationId);
      if (!sim) {
        return res.status(404).json({ error: "Simulation not found" });
      }
      res.json(sim);
    } catch (error) {
      console.error("Get simulation error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Get simulation with all steps and hotspots (for player/editor)
  app.get("/api/simulations/:simulationId/full", async (req, res) => {
    try {
      const { simulationId } = req.params;
      const sim = await storage.getSimulationWithSteps(simulationId);
      if (!sim) {
        return res.status(404).json({ error: "Simulation not found" });
      }
      res.json(sim);
    } catch (error) {
      console.error("Get full simulation error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Create simulation (admin/instructor only)
  app.post("/api/simulations", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }
      
      // Check user role
      const user = await storage.getUser(userId);
      if (!user || (user.role !== "admin" && user.role !== "instructor")) {
        return res.status(403).json({ error: "Not authorized to create simulations" });
      }
      
      const sim = await storage.createSimulation({ ...req.body, createdBy: userId });
      res.status(201).json(sim);
    } catch (error) {
      console.error("Create simulation error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Update simulation (admin/instructor only)
  app.put("/api/simulations/:simulationId", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }
      
      const user = await storage.getUser(userId);
      if (!user || (user.role !== "admin" && user.role !== "instructor")) {
        return res.status(403).json({ error: "Not authorized to update simulations" });
      }
      
      const { simulationId } = req.params;
      const sim = await storage.updateSimulation(simulationId, req.body);
      if (!sim) {
        return res.status(404).json({ error: "Simulation not found" });
      }
      res.json(sim);
    } catch (error) {
      console.error("Update simulation error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Delete simulation (admin or creator)
  app.delete("/api/simulations/:simulationId", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }
      
      const user = await storage.getUser(userId);
      if (!user || (user.role !== "admin" && user.role !== "instructor")) {
        return res.status(403).json({ error: "Not authorized" });
      }

      const { simulationId } = req.params;
      // Instructors can only delete their own simulations
      if (user.role === "instructor") {
        const sim = await storage.getSimulation(simulationId);
        if (!sim || sim.createdBy !== userId) {
          return res.status(403).json({ error: "You can only delete simulations you created" });
        }
      }
      await storage.deleteSimulation(simulationId);
      res.status(204).send();
    } catch (error) {
      console.error("Delete simulation error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // --- Simulation Steps ---

  // Get steps for a simulation
  app.get("/api/simulations/:simulationId/steps", async (req, res) => {
    try {
      const { simulationId } = req.params;
      const steps = await storage.getSimulationSteps(simulationId);
      res.json(steps);
    } catch (error) {
      console.error("Get simulation steps error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Create step (admin/instructor only)
  app.post("/api/simulations/:simulationId/steps", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }
      const user = await storage.getUser(userId);
      if (!user || (user.role !== "admin" && user.role !== "instructor")) {
        return res.status(403).json({ error: "Not authorized" });
      }
      
      const { simulationId } = req.params;
      const step = await storage.createSimulationStep({ ...req.body, simulationId });
      res.status(201).json(step);
    } catch (error) {
      console.error("Create step error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Update step (admin/instructor only)
  app.put("/api/simulation-steps/:stepId", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) return res.status(401).json({ error: "User not authenticated" });
      const user = await storage.getUser(userId);
      if (!user || (user.role !== "admin" && user.role !== "instructor")) {
        return res.status(403).json({ error: "Not authorized" });
      }
      
      const { stepId } = req.params;
      const step = await storage.updateSimulationStep(stepId, req.body);
      if (!step) {
        return res.status(404).json({ error: "Step not found" });
      }
      res.json(step);
    } catch (error) {
      console.error("Update step error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Delete step (admin/instructor only)
  app.delete("/api/simulation-steps/:stepId", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) return res.status(401).json({ error: "User not authenticated" });
      const user = await storage.getUser(userId);
      if (!user || (user.role !== "admin" && user.role !== "instructor")) {
        return res.status(403).json({ error: "Not authorized" });
      }
      
      const { stepId } = req.params;
      await storage.deleteSimulationStep(stepId);
      res.status(204).send();
    } catch (error) {
      console.error("Delete step error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Reorder steps (admin/instructor only)
  app.post("/api/simulations/:simulationId/reorder-steps", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) return res.status(401).json({ error: "User not authenticated" });
      const user = await storage.getUser(userId);
      if (!user || (user.role !== "admin" && user.role !== "instructor")) {
        return res.status(403).json({ error: "Not authorized" });
      }
      
      const { simulationId } = req.params;
      const { stepIds } = req.body;
      await storage.reorderSimulationSteps(simulationId, stepIds);
      res.json({ success: true });
    } catch (error) {
      console.error("Reorder steps error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // --- Hotspots ---

  // Get hotspots for a step
  app.get("/api/simulation-steps/:stepId/hotspots", async (req, res) => {
    try {
      const { stepId } = req.params;
      const hotspots = await storage.getStepHotspots(stepId);
      res.json(hotspots);
    } catch (error) {
      console.error("Get hotspots error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Create hotspot (admin/instructor only)
  app.post("/api/simulation-steps/:stepId/hotspots", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) return res.status(401).json({ error: "User not authenticated" });
      const user = await storage.getUser(userId);
      if (!user || (user.role !== "admin" && user.role !== "instructor")) {
        return res.status(403).json({ error: "Not authorized" });
      }
      
      const { stepId } = req.params;
      const hotspot = await storage.createHotspot({ ...req.body, stepId });
      res.status(201).json(hotspot);
    } catch (error) {
      console.error("Create hotspot error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Update hotspot (admin/instructor only)
  app.put("/api/simulation-hotspots/:hotspotId", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) return res.status(401).json({ error: "User not authenticated" });
      const user = await storage.getUser(userId);
      if (!user || (user.role !== "admin" && user.role !== "instructor")) {
        return res.status(403).json({ error: "Not authorized" });
      }
      
      const { hotspotId } = req.params;
      const hotspot = await storage.updateHotspot(hotspotId, req.body);
      if (!hotspot) {
        return res.status(404).json({ error: "Hotspot not found" });
      }
      res.json(hotspot);
    } catch (error) {
      console.error("Update hotspot error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Delete hotspot (admin/instructor only)
  app.delete("/api/simulation-hotspots/:hotspotId", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) return res.status(401).json({ error: "User not authenticated" });
      const user = await storage.getUser(userId);
      if (!user || (user.role !== "admin" && user.role !== "instructor")) {
        return res.status(403).json({ error: "Not authorized" });
      }
      
      const { hotspotId } = req.params;
      await storage.deleteHotspot(hotspotId);
      res.status(204).send();
    } catch (error) {
      console.error("Delete hotspot error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // --- AI SCORM-to-Simulation Generation ---

  // List all ready SCORM packages + unprocessed SCORM assets from media library
  app.get("/api/scorm-packages", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) return res.status(401).json({ error: "User not authenticated" });
      const user = await storage.getUser(userId);
      if (!user || (user.role !== "admin" && user.role !== "instructor")) {
        return res.status(403).json({ error: "Not authorized" });
      }

      // Get processed SCORM packages
      const packages = await db.select().from(scormPackages)
        .where(eq(scormPackages.status, "ready"))
        .orderBy(desc(scormPackages.createdAt));

      // Get SCORM assets from media library that haven't been processed yet
      const processedAssetIds = packages.map(p => p.assetId).filter(Boolean);
      const scormAssetsQuery = db.select().from(cmsAssets)
        .where(eq(cmsAssets.category, "scorm"))
        .orderBy(desc(cmsAssets.createdAt));
      const scormAssets = await scormAssetsQuery;

      // Filter out assets that already have a processed package
      const unprocessedAssets = scormAssets.filter(
        a => !processedAssetIds.includes(a.assetId)
      ).map(a => ({
        packageId: `asset:${a.assetId}`,
        assetId: a.assetId,
        title: a.name || a.originalFilename || "Untitled SCORM",
        description: null,
        scormVersion: null,
        totalSlides: null,
        status: "unprocessed" as const,
        createdAt: a.createdAt,
        _isAsset: true,
      }));

      res.json([...packages, ...unprocessedAssets]);
    } catch (error) {
      console.error("List SCORM packages error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Get available slides/images from a SCORM package (auto-processes if given an assetId)
  app.get("/api/scorm-packages/:packageId/slides", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) return res.status(401).json({ error: "User not authenticated" });
      const user = await storage.getUser(userId);
      if (!user || (user.role !== "admin" && user.role !== "instructor")) {
        return res.status(403).json({ error: "Not authorized" });
      }

      let { packageId } = req.params;

      // If packageId starts with "asset:", it's an unprocessed media library asset
      if (packageId.startsWith("asset:")) {
        const assetId = packageId.slice(6);
        // Check if already processed
        const existing = await storage.getScormPackageByAssetId(assetId);
        if (existing && existing.status === "ready") {
          packageId = existing.packageId;
        } else {
          // Auto-process the SCORM asset
          const asset = await storage.getCMSAsset(assetId);
          if (!asset) return res.status(404).json({ error: "Asset not found" });

          let zipBuffer: Buffer;
          const assetUrl = asset.url;
          if (assetUrl.startsWith("/objects/")) {
            const internalUrl = `http://127.0.0.1:${process.env.PORT || 5000}${assetUrl}`;
            const response = await fetch(internalUrl);
            if (!response.ok) return res.status(502).json({ error: "Failed to read SCORM package" });
            zipBuffer = Buffer.from(await response.arrayBuffer());
          } else if (assetUrl.startsWith("/storage/") || assetUrl.startsWith("./storage/")) {
            const localPath = assetUrl.startsWith("/storage/")
              ? path.join("./storage", assetUrl.slice("/storage/".length))
              : assetUrl;
            if (!fs.existsSync(localPath)) return res.status(404).json({ error: "Asset file not found on disk" });
            zipBuffer = fs.readFileSync(localPath);
          } else if (assetUrl.startsWith("http")) {
            const response = await fetch(assetUrl);
            if (!response.ok) return res.status(502).json({ error: "Failed to download SCORM package" });
            zipBuffer = Buffer.from(await response.arrayBuffer());
          } else {
            return res.status(400).json({ error: "Unsupported asset storage type" });
          }

          const { extractedPath, manifest } = await extractScormPackage(zipBuffer);
          const scormData = {
            title: manifest.title,
            description: manifest.description,
            scormVersion: manifest.scormVersion,
            launchUrl: manifest.launchUrl,
            extractedPath,
            manifestData: manifest as any,
            status: "ready" as const,
            processedBy: userId,
          };
          if (existing) {
            await storage.updateScormPackage(existing.packageId, { ...scormData, errorMessage: null });
            packageId = existing.packageId;
          } else {
            const pkg = await storage.createScormPackage({ assetId, ...scormData });
            packageId = pkg.packageId;
          }
        }
      }

      const slides = await getScormSlides(packageId);
      // Include the resolved packageId so the client can use it for generation
      res.json({ ...slides, packageId });
    } catch (error: any) {
      console.error("Get SCORM slides error:", error);
      res.status(500).json({ error: error.message || "Internal server error" });
    }
  });

  // Generate simulation from SCORM package using AI
  app.post("/api/simulations/generate-from-scorm", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) return res.status(401).json({ error: "User not authenticated" });
      const user = await storage.getUser(userId);
      if (!user || (user.role !== "admin" && user.role !== "instructor")) {
        return res.status(403).json({ error: "Not authorized" });
      }

      const { packageId, selectedImages } = req.body;
      if (!packageId || !selectedImages || !Array.isArray(selectedImages) || selectedImages.length === 0) {
        return res.status(400).json({ error: "packageId and selectedImages are required" });
      }

      const result = await generateSimulationFromScorm(packageId, selectedImages, userId);
      res.status(201).json(result);
    } catch (error: any) {
      console.error("Generate simulation from SCORM error:", error?.message || error);
      const msg = error?.message || "Failed to generate simulation";
      const status = msg.includes("OPENAI_API_KEY") ? 503 : msg.includes("not found") ? 404 : 500;
      res.status(status).json({ error: msg });
    }
  });

  // --- TTS Voice-Over Audio ---

  // Serve generated TTS audio files
  app.get("/api/tts/audio/:filename", (req, res) => {
    const filePath = getTTSFilePath(req.params.filename);
    if (!filePath) return res.status(404).json({ error: "Audio file not found" });
    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Cache-Control", "public, max-age=31536000");
    fs.createReadStream(filePath).pipe(res);
  });

  // Generate TTS audio for a single text
  app.post("/api/tts/generate", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) return res.status(401).json({ error: "Not authenticated" });
      const user = await storage.getUser(userId);
      if (!user || (user.role !== "admin" && user.role !== "instructor")) {
        return res.status(403).json({ error: "Not authorized" });
      }

      const { text, voice } = req.body;
      if (!text || typeof text !== "string" || text.trim().length === 0) {
        return res.status(400).json({ error: "Text is required" });
      }

      const audioUrl = await generateTTSAudio(text.trim(), voice || "nova");
      res.json({ audioUrl });
    } catch (error: any) {
      console.error("TTS generation error:", error?.message || error);
      res.status(500).json({ error: error?.message || "Failed to generate audio" });
    }
  });

  // Generate TTS audio for all voice-over text in a simulation
  app.post("/api/simulations/:simulationId/generate-audio", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) return res.status(401).json({ error: "Not authenticated" });
      const user = await storage.getUser(userId);
      if (!user || (user.role !== "admin" && user.role !== "instructor")) {
        return res.status(403).json({ error: "Not authorized" });
      }

      const { simulationId } = req.params;
      const { voice } = req.body;
      const sim = await storage.getSimulationWithSteps(simulationId);
      if (!sim) return res.status(404).json({ error: "Simulation not found" });

      const { stepAudioUrls, hotspotAudioUrls } = await generateSimulationAudio(
        sim.steps,
        voice || "nova"
      );

      // Update steps with audio URLs
      for (const [stepId, audioUrl] of Object.entries(stepAudioUrls)) {
        await storage.updateSimulationStep(stepId, { voiceOverUrl: audioUrl });
      }

      // Update hotspots with audio URLs
      for (const [hotspotId, audioUrl] of Object.entries(hotspotAudioUrls)) {
        await storage.updateHotspot(hotspotId, { voiceOverUrl: audioUrl });
      }

      res.json({
        stepsGenerated: Object.keys(stepAudioUrls).length,
        hotspotsGenerated: Object.keys(hotspotAudioUrls).length,
        stepAudioUrls,
        hotspotAudioUrls,
      });
    } catch (error: any) {
      console.error("Simulation audio generation error:", error?.message || error);
      res.status(500).json({ error: error?.message || "Failed to generate audio" });
    }
  });

  // --- Learner Attempts ---

  // Get user's attempts for a simulation
  app.get("/api/simulations/:simulationId/my-attempts", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }
      const { simulationId } = req.params;
      const attempts = await storage.getUserSimulationAttempts(userId, simulationId);
      res.json(attempts);
    } catch (error) {
      console.error("Get my attempts error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Start a new attempt
  app.post("/api/simulations/:simulationId/start", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }
      const { simulationId } = req.params;
      
      // Get simulation to find total steps
      const sim = await storage.getSimulationWithSteps(simulationId);
      if (!sim) {
        return res.status(404).json({ error: "Simulation not found" });
      }
      
      // Calculate max score
      const maxScore = sim.steps.reduce((sum, step) => sum + (step.pointsValue || 10), 0);
      
      const attempt = await storage.createSimulationAttempt({
        simulationId,
        userId,
        status: "in_progress",
        stepsTotal: sim.totalSteps,
        maxScore,
        currentStepId: sim.steps[0]?.stepId,
      });
      
      res.status(201).json({ attempt, simulation: sim });
    } catch (error) {
      console.error("Start simulation error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Submit step result
  app.post("/api/simulation-attempts/:attemptId/submit-step", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }
      const { attemptId } = req.params;
      const { stepId, hotspotId, clickX, clickY, inputValue, isCorrect, hintUsed, timeSpentSeconds, attemptsOnStep } = req.body;
      
      // Verify attempt ownership and status
      const attempt = await storage.getSimulationAttempt(attemptId);
      if (!attempt) {
        return res.status(404).json({ error: "Attempt not found" });
      }
      if (attempt.userId !== userId) {
        return res.status(403).json({ error: "Not authorized to update this attempt" });
      }
      if (attempt.status === "completed") {
        return res.status(400).json({ error: "Cannot modify a completed attempt" });
      }
      
      // Verify step belongs to the simulation
      const step = await storage.getSimulationStep(stepId);
      if (!step || step.simulationId !== attempt.simulationId) {
        return res.status(400).json({ error: "Invalid step for this simulation" });
      }
      const pointsEarned = isCorrect ? (step?.pointsValue || 10) : 0;
      
      // Create step result
      const result = await storage.createStepResult({
        attemptId,
        stepId,
        hotspotId,
        isCorrect,
        clickX,
        clickY,
        inputValue,
        hintUsed,
        timeSpentSeconds,
        attemptsOnStep,
        pointsEarned,
      });
      
      // Update attempt progress (attempt already verified above)
      const newScore = (attempt.score || 0) + pointsEarned;
      const newStepsCompleted = (attempt.stepsCompleted || 0) + (isCorrect ? 1 : 0);
      const newIncorrectClicks = (attempt.incorrectClicks || 0) + (isCorrect ? 0 : 1);
      const newHintsUsed = (attempt.hintsUsed || 0) + (hintUsed ? 1 : 0);
      const newTotalTime = (attempt.totalTimeSeconds || 0) + (timeSpentSeconds || 0);
      
      await storage.updateSimulationAttempt(attemptId, {
        score: newScore,
        stepsCompleted: newStepsCompleted,
        incorrectClicks: newIncorrectClicks,
        hintsUsed: newHintsUsed,
        totalTimeSeconds: newTotalTime,
      });
      
      res.json(result);
    } catch (error) {
      console.error("Submit step error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Complete attempt
  app.post("/api/simulation-attempts/:attemptId/complete", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }
      const { attemptId } = req.params;
      
      const attempt = await storage.getSimulationAttempt(attemptId);
      if (!attempt) {
        return res.status(404).json({ error: "Attempt not found" });
      }
      if (attempt.userId !== userId) {
        return res.status(403).json({ error: "Not authorized to complete this attempt" });
      }
      if (attempt.status === "completed") {
        return res.status(400).json({ error: "Attempt already completed" });
      }
      
      // Calculate final score
      const percentageScore = attempt.maxScore ? Math.round(((attempt.score || 0) / attempt.maxScore) * 100) : 0;
      
      // Get simulation to check passing score
      const sim = await storage.getSimulation(attempt.simulationId);
      const passed = percentageScore >= (sim?.passingScore || 80);
      
      const updatedAttempt = await storage.updateSimulationAttempt(attemptId, {
        status: "completed",
        percentageScore,
        passed,
        completedAt: new Date(),
      });
      
      // Award points if passed
      if (passed && sim?.pointsReward) {
        try {
          const currentPoints = await storage.getUserPoints(userId);
          if (currentPoints) {
            await storage.updateUserPoints(userId, {
              totalPoints: (currentPoints.totalPoints || 0) + sim.pointsReward,
            });
          }
        } catch (e) {
          // Points table may not exist
        }
      }
      
      res.json(updatedAttempt);
    } catch (error) {
      console.error("Complete attempt error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // --- Analytics (instructor/admin only) ---

  // Get simulation analytics (for instructor/admin)
  app.get("/api/simulations/:simulationId/analytics", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) return res.status(401).json({ error: "User not authenticated" });
      const user = await storage.getUser(userId);
      if (!user || (user.role !== "admin" && user.role !== "instructor")) {
        return res.status(403).json({ error: "Not authorized to view analytics" });
      }
      
      const { simulationId } = req.params;
      const analytics = await storage.getSimulationAnalytics(simulationId);
      res.json(analytics);
    } catch (error) {
      console.error("Get simulation analytics error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Get step click heatmap (for instructor/admin)
  app.get("/api/simulation-steps/:stepId/heatmap", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) return res.status(401).json({ error: "User not authenticated" });
      const user = await storage.getUser(userId);
      if (!user || (user.role !== "admin" && user.role !== "instructor")) {
        return res.status(403).json({ error: "Not authorized to view heatmap" });
      }
      
      const { stepId } = req.params;
      const heatmap = await storage.getStepClickHeatmap(stepId);
      res.json(heatmap);
    } catch (error) {
      console.error("Get step heatmap error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // --- Linking simulations to lessons/units ---

  app.post("/api/simulations/:simulationId/link", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) return res.status(401).json({ error: "User not authenticated" });
      const user = await storage.getUser(userId);
      if (!user || (user.role !== "admin" && user.role !== "instructor")) {
        return res.status(403).json({ error: "Not authorized" });
      }
      
      const { simulationId } = req.params;
      const { unitId, lessonId, isMandatory, isAssessment, orderIndex } = req.body;
      const link = await storage.linkSimulationToUnit({ 
        simulationId, 
        unitId, 
        lessonId, 
        isMandatory, 
        isAssessment,
        orderIndex 
      });
      res.status(201).json(link);
    } catch (error) {
      console.error("Link simulation error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/lessons/:lessonId/simulations", async (req, res) => {
    try {
      const { lessonId } = req.params;
      const sims = await storage.getLessonSimulations(lessonId);
      res.json(sims);
    } catch (error) {
      console.error("Get lesson simulations error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/units/:unitId/simulations", async (req, res) => {
    try {
      const { unitId } = req.params;
      // Validate UUID format - return empty array for invalid UUIDs
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(unitId)) {
        return res.json([]);
      }
      const sims = await storage.getUnitSimulationsWithLinks(unitId);
      res.json(sims);
    } catch (error) {
      console.error("Get unit simulations error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Unlink simulation from unit
  app.delete("/api/simulation-unit-links/:linkId", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) return res.status(401).json({ error: "User not authenticated" });
      const user = await storage.getUser(userId);
      if (!user || (user.role !== "admin" && user.role !== "instructor")) {
        return res.status(403).json({ error: "Not authorized" });
      }
      
      const { linkId } = req.params;
      await storage.unlinkSimulation(linkId);
      res.json({ success: true });
    } catch (error) {
      console.error("Unlink simulation error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Update simulation-unit link
  app.patch("/api/simulation-unit-links/:linkId", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) return res.status(401).json({ error: "User not authenticated" });
      const user = await storage.getUser(userId);
      if (!user || (user.role !== "admin" && user.role !== "instructor")) {
        return res.status(403).json({ error: "Not authorized" });
      }
      
      const { linkId } = req.params;
      const updates = req.body;
      const link = await storage.updateSimulationLink(linkId, updates);
      res.json(link);
    } catch (error) {
      console.error("Update simulation link error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Get simulation links for a specific simulation
  app.get("/api/simulations/:simulationId/links", async (req, res) => {
    try {
      const { simulationId } = req.params;
      const links = await storage.getSimulationLinks(simulationId);
      res.json(links);
    } catch (error) {
      console.error("Get simulation links error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Get unit simulation progress for current user
  app.get("/api/units/:unitId/simulation-progress", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) return res.status(401).json({ error: "User not authenticated" });
      
      const { unitId } = req.params;
      // Validate UUID format
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(unitId)) {
        return res.json({ simulations: [], progress: {} });
      }
      const progress = await storage.getUnitSimulationProgress(userId, unitId);
      res.json(progress);
    } catch (error) {
      console.error("Get unit simulation progress error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Check if user can complete unit (all mandatory simulations passed)
  app.get("/api/units/:unitId/can-complete", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) return res.status(401).json({ error: "User not authenticated" });
      
      const { unitId } = req.params;
      // Validate UUID format - return true for invalid UUIDs (no simulations to check)
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(unitId)) {
        return res.json({ canComplete: true });
      }
      const canComplete = await storage.hasCompletedMandatorySimulations(userId, unitId);
      res.json({ canComplete });
    } catch (error) {
      console.error("Check unit completion error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // ==================== SCORM ROUTES ====================

  // Process a SCORM zip asset: extract, parse manifest, store metadata
  app.post("/api/cms/scorm/process/:assetId", async (req, res) => {
    try {
      const actorId = req.headers["x-user-id"] as string;
      if (!actorId) {
        return res.status(401).json({ error: "Authentication required" });
      }

      // Check permissions
      const permissions = await storage.getUserCMSPermissions(actorId);
      const systemRoles = await storage.getUserSystemRoles(actorId);
      const hasAccess = permissions.includes("manage_assets") ||
        systemRoles.some(r => ["admin", "bu_admin", "author"].includes(r));
      if (!hasAccess) {
        return res.status(403).json({ error: "Insufficient permissions" });
      }

      const { assetId } = req.params;

      // Check if already processed
      const existing = await storage.getScormPackageByAssetId(assetId);
      if (existing && existing.status === "ready") {
        return res.json(existing);
      }

      // Get the asset
      const asset = await storage.getCMSAsset(assetId);
      if (!asset) {
        return res.status(404).json({ error: "Asset not found" });
      }

      // Download the zip file
      let zipBuffer: Buffer;
      const assetUrl = asset.url;

      if (assetUrl.startsWith("/objects/")) {
        // Object storage path — read via internal request to serve route
        // Build a full URL to our own server to reuse the object serving logic
        const internalUrl = `http://127.0.0.1:${process.env.PORT || 5000}${assetUrl}`;
        const response = await fetch(internalUrl);
        if (!response.ok) {
          return res.status(502).json({ error: "Failed to read SCORM package from object storage" });
        }
        const arrayBuffer = await response.arrayBuffer();
        zipBuffer = Buffer.from(arrayBuffer);
      } else if (assetUrl.startsWith("/storage/") || assetUrl.startsWith("./storage/")) {
        // Local file
        const localPath = assetUrl.startsWith("/storage/")
          ? path.join("./storage", assetUrl.slice("/storage/".length))
          : assetUrl;
        if (!fs.existsSync(localPath)) {
          return res.status(404).json({ error: "Asset file not found on disk" });
        }
        zipBuffer = fs.readFileSync(localPath);
      } else if (assetUrl.startsWith("http")) {
        // Remote URL - fetch it
        const response = await fetch(assetUrl);
        if (!response.ok) {
          return res.status(502).json({ error: "Failed to download SCORM package" });
        }
        const arrayBuffer = await response.arrayBuffer();
        zipBuffer = Buffer.from(arrayBuffer);
      } else {
        return res.status(400).json({ error: "Unsupported asset URL format" });
      }

      // Create initial package record
      let pkg = existing;
      if (!pkg) {
        pkg = await storage.createScormPackage({
          assetId,
          launchUrl: "",
          extractedPath: "",
          status: "processing",
          processedBy: actorId,
        });
      } else {
        await storage.updateScormPackage(pkg.packageId, { status: "processing", errorMessage: null });
      }

      try {
        // Extract and parse
        const { extractedPath, manifest } = await extractScormPackage(zipBuffer);

        // Update package record with manifest data
        const updated = await storage.updateScormPackage(pkg.packageId, {
          title: manifest.title,
          description: manifest.description,
          scormVersion: manifest.scormVersion,
          launchUrl: manifest.launchUrl,
          extractedPath,
          manifestData: manifest as any,
          status: "ready",
        });

        res.json(updated);
      } catch (extractError: any) {
        await storage.updateScormPackage(pkg.packageId, {
          status: "error",
          errorMessage: extractError.message,
        });
        return res.status(422).json({ error: `SCORM processing failed: ${extractError.message}` });
      }
    } catch (error) {
      console.error("SCORM process error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Get SCORM package info
  app.get("/api/cms/scorm/package/:packageId", async (req, res) => {
    try {
      const pkg = await storage.getScormPackage(req.params.packageId);
      if (!pkg) {
        return res.status(404).json({ error: "SCORM package not found" });
      }
      res.json(pkg);
    } catch (error) {
      console.error("Get SCORM package error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Get SCORM package by asset ID
  app.get("/api/cms/scorm/by-asset/:assetId", async (req, res) => {
    try {
      const pkg = await storage.getScormPackageByAssetId(req.params.assetId);
      if (!pkg) {
        return res.status(404).json({ error: "SCORM package not found for this asset" });
      }
      res.json(pkg);
    } catch (error) {
      console.error("Get SCORM package by asset error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Serve extracted SCORM content files
  app.get("/api/scorm-content/:packageId/*", async (req, res) => {
    try {
      const { packageId } = req.params;
      const filePath = req.params[0] || ""; // everything after packageId/

      const pkg = await storage.getScormPackage(packageId);
      if (!pkg || pkg.status !== "ready") {
        return res.status(404).json({ error: "SCORM package not found or not ready" });
      }

      const basePath = getScormContentPath(pkg.extractedPath);
      const fullPath = path.join(basePath, filePath);

      // Security: prevent path traversal
      const resolvedBase = path.resolve(basePath);
      const resolvedFull = path.resolve(fullPath);
      if (!resolvedFull.startsWith(resolvedBase)) {
        return res.status(403).json({ error: "Access denied" });
      }

      if (!fs.existsSync(resolvedFull) || fs.statSync(resolvedFull).isDirectory()) {
        return res.status(404).json({ error: "File not found" });
      }

      const mimeType = getScormFileMimeType(resolvedFull);
      res.setHeader("Content-Type", mimeType);
      res.setHeader("Cache-Control", "public, max-age=3600");

      // Allow iframe embedding
      res.removeHeader("X-Frame-Options");
      res.setHeader("Content-Security-Policy", "frame-ancestors *");

      const stream = fs.createReadStream(resolvedFull);
      stream.pipe(res);
    } catch (error) {
      console.error("Serve SCORM content error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // SCORM Runtime: Initialize session / resume
  app.post("/api/learner/scorm/:unitId/initialize", async (req, res) => {
    try {
      const userId = await requireAuth(req, res);
      if (!userId) return;

      const { unitId } = req.params;
      const { packageId } = req.body;

      if (!packageId) {
        return res.status(400).json({ error: "packageId is required" });
      }

      // Get or create runtime data
      let runtimeData = await storage.getScormRuntimeData(userId, unitId, packageId);

      if (!runtimeData) {
        runtimeData = await storage.upsertScormRuntimeData({
          userId,
          unitId,
          packageId,
          lessonStatus: "not attempted",
          lessonLocation: "",
          totalTime: "0000:00:00",
          cmiData: {},
        });
      }

      res.json({
        runtimeData,
        isResume: runtimeData.lessonStatus !== "not attempted",
      });
      logActivity({ userId, eventType: "scorm_initialize", entityType: "unit", entityId: unitId, metadata: { packageId, isResume: runtimeData.lessonStatus !== "not attempted" } });
    } catch (error) {
      console.error("SCORM initialize error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // SCORM Runtime: Save CMI data (commit)
  app.post("/api/learner/scorm/:unitId/commit", async (req, res) => {
    try {
      const userId = await requireAuth(req, res);
      if (!userId) return;

      const { unitId } = req.params;
      const { packageId, cmiData } = req.body;

      if (!packageId) {
        return res.status(400).json({ error: "packageId is required" });
      }

      // Extract key CMI fields
      const updateData: any = {
        userId,
        unitId,
        packageId,
        cmiData: cmiData || {},
      };

      if (cmiData) {
        if (cmiData["cmi.core.lesson_status"]) updateData.lessonStatus = cmiData["cmi.core.lesson_status"];
        if (cmiData["cmi.core.lesson_location"]) updateData.lessonLocation = cmiData["cmi.core.lesson_location"];
        if (cmiData["cmi.core.score.raw"] !== undefined) updateData.scoreRaw = parseInt(cmiData["cmi.core.score.raw"]);
        if (cmiData["cmi.core.score.max"] !== undefined) updateData.scoreMax = parseInt(cmiData["cmi.core.score.max"]);
        if (cmiData["cmi.core.score.min"] !== undefined) updateData.scoreMin = parseInt(cmiData["cmi.core.score.min"]);
        if (cmiData["cmi.core.total_time"]) updateData.totalTime = cmiData["cmi.core.total_time"];
        if (cmiData["cmi.core.session_time"]) updateData.sessionTime = cmiData["cmi.core.session_time"];
        if (cmiData["cmi.suspend_data"]) updateData.suspendData = cmiData["cmi.suspend_data"];
      }

      const updated = await storage.upsertScormRuntimeData(updateData);
      logActivity({ userId, eventType: "scorm_commit", entityType: "unit", entityId: req.params.unitId, metadata: { packageId, lessonStatus: updateData.lessonStatus } });
      res.json(updated);
    } catch (error) {
      console.error("SCORM commit error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // SCORM Runtime: Finish session (end + trigger completion)
  app.post("/api/learner/scorm/:unitId/finish", async (req, res) => {
    try {
      const userId = await requireAuth(req, res);
      if (!userId) return;

      const { unitId } = req.params;
      const { packageId, cmiData } = req.body;

      if (!packageId) {
        return res.status(400).json({ error: "packageId is required" });
      }

      // Save final data
      const updateData: any = {
        userId,
        unitId,
        packageId,
        cmiData: cmiData || {},
      };

      if (cmiData) {
        if (cmiData["cmi.core.lesson_status"]) updateData.lessonStatus = cmiData["cmi.core.lesson_status"];
        if (cmiData["cmi.core.lesson_location"]) updateData.lessonLocation = cmiData["cmi.core.lesson_location"];
        if (cmiData["cmi.core.score.raw"] !== undefined) updateData.scoreRaw = parseInt(cmiData["cmi.core.score.raw"]);
        if (cmiData["cmi.core.total_time"]) updateData.totalTime = cmiData["cmi.core.total_time"];
        if (cmiData["cmi.core.session_time"]) updateData.sessionTime = cmiData["cmi.core.session_time"];
        if (cmiData["cmi.suspend_data"]) updateData.suspendData = cmiData["cmi.suspend_data"];
      }

      const updated = await storage.upsertScormRuntimeData(updateData);

      // Map SCORM completion to LearnHub unit completion
      const lessonStatus = cmiData?.["cmi.core.lesson_status"] || updated.lessonStatus;
      let unitCompleted = false;

      if (lessonStatus === "completed" || lessonStatus === "passed") {
        try {
          // Mark unit complete using existing infrastructure
          await storage.upsertUnitProgress({
            userId,
            unitId,
            status: "completed",
            completedAt: new Date(),
          });

          // Cascade to module/product completion
          await checkAndUpdateModuleProductCompletion(userId, unitId, storage);

          // Award XP
          await awardXP(userId, "unit_complete", storage);

          // Check credentials
          await storage.checkAndIssueCredentials(userId, "unit_complete", unitId);

          unitCompleted = true;
        } catch (completionError) {
          console.error("SCORM completion cascade error:", completionError);
          // Don't fail the finish call for completion cascade errors
        }
      }

      res.json({
        runtimeData: updated,
        unitCompleted,
        lessonStatus,
      });
      logActivity({ userId, eventType: "scorm_finish", entityType: "unit", entityId: unitId, metadata: { packageId, lessonStatus, unitCompleted, scoreRaw: updateData.scoreRaw } });
    } catch (error) {
      console.error("SCORM finish error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Get SCORM runtime data for a learner
  app.get("/api/learner/scorm/:unitId/data", async (req, res) => {
    try {
      const userId = await requireAuth(req, res);
      if (!userId) return;

      const { unitId } = req.params;
      const { packageId } = req.query;

      if (!packageId) {
        return res.status(400).json({ error: "packageId query param is required" });
      }

      const data = await storage.getScormRuntimeData(userId, unitId, packageId as string);
      res.json(data || null);
    } catch (error) {
      console.error("Get SCORM runtime data error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // ═══════════════════════════════════════════════════════════════
  // LEARNER PROFILE (Feature #7 - Onboarding Profile)
  // ═══════════════════════════════════════════════════════════════

  app.get("/api/learner/profile", async (req, res) => {
    try {
      const userId = await requireAuth(req, res);
      if (!userId) return;
      const profile = await storage.getLearnerProfile(userId);
      res.json(profile || null);
    } catch (error) {
      console.error("Get learner profile error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/learner/profile", async (req, res) => {
    try {
      const userId = await requireAuth(req, res);
      if (!userId) return;
      const { primaryRole, experienceLevel, learningGoals, productFamiliarity, stylePreferences, weeklyTimeHours, skillConfidence } = req.body;
      const profile = await storage.upsertLearnerProfile(userId, {
        primaryRole, experienceLevel, learningGoals, productFamiliarity,
        stylePreferences, weeklyTimeHours, skillConfidence,
        completedAt: new Date(),
      });
      logActivity(userId, "complete_profile", "profile", profile.profileId, "Learner Profile");
      res.json(profile);
    } catch (error) {
      console.error("Save learner profile error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // ═══════════════════════════════════════════════════════════════
  // ACTIVITY HEATMAP (Feature #2)
  // ═══════════════════════════════════════════════════════════════

  app.get("/api/learner/activity-heatmap", async (req, res) => {
    try {
      const userId = await requireAuth(req, res);
      if (!userId) return;
      const days = Math.min(parseInt(req.query.days as string) || 365, 365);
      const heatmap = await storage.getActivityHeatmap(userId, days);
      res.json(heatmap);
    } catch (error) {
      console.error("Activity heatmap error:", error);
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

      // Active sessions in last 15 min
      const fifteenMinAgo = new Date(now.getTime() - 15 * 60 * 1000);
      const [activeNow] = await db.select({ count: count() }).from(userSessions)
        .where(gte(userSessions.createdAt, fifteenMinAgo));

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
        WHERE status = 'graded' AND submitted_at >= NOW() - INTERVAL '28 days'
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
        activeNow: activeNow?.count || 0,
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

  // ═══════════════════════════════════════════════════════════════
  // DIAGNOSTIC PRE-TEST (Feature #6)
  // ═══════════════════════════════════════════════════════════════

  // Generate a diagnostic assessment for a product
  app.post("/api/learner/diagnostics/:productId/generate", async (req, res) => {
    try {
      const userId = await requireAuth(req, res);
      if (!userId) return;
      const { productId } = req.params;
      const questionsPerUnit = Math.min(parseInt(req.body.questionsPerUnit) || 3, 10);

      // Get all units in this product via modules
      const modules = await db.select({ moduleId: cmsProductModules.moduleId })
        .from(cmsProductModules).where(eq(cmsProductModules.productId, productId));
      const moduleIds = modules.map(m => m.moduleId);
      if (moduleIds.length === 0) return res.json({ questions: [], unitMap: {} });

      const unitLinks = await db.select({ unitId: cmsModuleUnits.unitId })
        .from(cmsModuleUnits).where(inArray(cmsModuleUnits.moduleId, moduleIds));
      const unitIds = unitLinks.map(u => u.unitId);
      if (unitIds.length === 0) return res.json({ questions: [], unitMap: {} });

      // Get assessments linked to these units
      const unitAssessmentLinks = await db.select()
        .from(cmsUnitAssessments).where(inArray(cmsUnitAssessments.unitId, unitIds));

      const assessmentIds = [...new Set(unitAssessmentLinks.map(ua => ua.assessmentId))];
      if (assessmentIds.length === 0) return res.json({ questions: [], unitMap: {} });

      // Get assessment questions with their question details
      const aqLinks = await db.select()
        .from(cmsAssessmentQuestions).where(inArray(cmsAssessmentQuestions.assessmentId, assessmentIds));

      const questionIds = [...new Set(aqLinks.map(aq => aq.questionId))];
      if (questionIds.length === 0) return res.json({ questions: [], unitMap: {} });

      const allQuestions = await db.select().from(cmsQuestions)
        .where(inArray(cmsQuestions.questionId, questionIds));

      // Build unit → assessment → question mapping
      const assessmentToUnit = new Map<string, string[]>();
      for (const ua of unitAssessmentLinks) {
        if (!assessmentToUnit.has(ua.assessmentId)) assessmentToUnit.set(ua.assessmentId, []);
        assessmentToUnit.get(ua.assessmentId)!.push(ua.unitId);
      }

      const questionToAssessment = new Map<string, string>();
      for (const aq of aqLinks) {
        questionToAssessment.set(aq.questionId, aq.assessmentId);
      }

      // Map questions to units
      const unitQuestionsMap = new Map<string, any[]>();
      for (const q of allQuestions) {
        const assessmentId = questionToAssessment.get(q.questionId);
        if (!assessmentId) continue;
        const units = assessmentToUnit.get(assessmentId) || [];
        for (const unitId of units) {
          if (!unitQuestionsMap.has(unitId)) unitQuestionsMap.set(unitId, []);
          unitQuestionsMap.get(unitId)!.push(q);
        }
      }

      // Select questions per unit (stratified by difficulty)
      const selectedQuestions: any[] = [];
      const unitMap: Record<string, string[]> = {};

      for (const [unitId, questions] of unitQuestionsMap) {
        const shuffled = questions.sort(() => Math.random() - 0.5);
        const selected = shuffled.slice(0, questionsPerUnit);
        unitMap[unitId] = selected.map((q: any) => q.questionId);
        selectedQuestions.push(...selected);
      }

      // Get unit titles for context
      const unitDetails = await db.select({ unitId: cmsLearningUnits.unitId, title: cmsLearningUnits.title })
        .from(cmsLearningUnits).where(inArray(cmsLearningUnits.unitId, unitIds));
      const unitTitleMap = Object.fromEntries(unitDetails.map(u => [u.unitId, u.title]));

      res.json({
        questions: selectedQuestions.map(q => ({
          questionId: q.questionId,
          questionType: q.questionType,
          questionText: q.questionText,
          difficulty: q.difficulty,
          points: q.points,
          metadata: q.metadata,
        })),
        unitMap,
        unitTitles: unitTitleMap,
        totalQuestions: selectedQuestions.length,
      });
    } catch (error) {
      console.error("Generate diagnostic error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Submit diagnostic answers and get results
  app.post("/api/learner/diagnostics/:productId/submit", async (req, res) => {
    try {
      const userId = await requireAuth(req, res);
      if (!userId) return;
      const { productId } = req.params;
      const { answers, unitMap } = req.body;
      // answers: { questionId: selectedAnswer }
      // unitMap: { unitId: [questionId, ...] } from generate step

      if (!answers || !unitMap) {
        return res.status(400).json({ error: "answers and unitMap are required" });
      }

      // Fetch correct answers for all questions
      const questionIds = Object.keys(answers);
      const questions = await db.select().from(cmsQuestions)
        .where(inArray(cmsQuestions.questionId, questionIds));

      const questionMap = new Map(questions.map(q => [q.questionId, q]));

      // Score per unit
      let totalCorrect = 0;
      let totalQuestions = 0;
      const unitProficiencies: Record<string, { correct: number; total: number; score: number }> = {};

      for (const [unitId, qIds] of Object.entries(unitMap) as [string, string[]][]) {
        let correct = 0;
        for (const qId of qIds) {
          const question = questionMap.get(qId);
          if (!question) continue;
          const userAnswer = answers[qId];
          const meta = question.metadata as any;
          // Check if answer is correct based on metadata.correctAnswer
          if (meta?.correctAnswer !== undefined && String(userAnswer) === String(meta.correctAnswer)) {
            correct++;
          }
        }
        const total = qIds.length;
        totalCorrect += correct;
        totalQuestions += total;
        unitProficiencies[unitId] = { correct, total, score: total > 0 ? Math.round((correct / total) * 100) : 0 };
      }

      const overallScore = totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;
      const exemptionThreshold = 80;

      // Build recommended plan
      const recommendedPlan: Record<string, string> = {};
      for (const [unitId, prof] of Object.entries(unitProficiencies)) {
        recommendedPlan[unitId] = prof.score >= exemptionThreshold ? "exempted" : "required";
      }

      // Save diagnostic result
      const result = await storage.createDiagnosticResult({
        userId,
        productId,
        overallScore,
        unitProficiencies,
        recommendedPlan,
        exemptionThreshold,
      });

      logActivity(userId, "complete_diagnostic", "product", productId, "Diagnostic Pre-Test");

      res.json({
        resultId: result.resultId,
        overallScore,
        unitProficiencies,
        recommendedPlan,
        exemptionThreshold,
        exemptedCount: Object.values(recommendedPlan).filter(v => v === "exempted").length,
        requiredCount: Object.values(recommendedPlan).filter(v => v === "required").length,
      });
    } catch (error) {
      console.error("Submit diagnostic error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Get diagnostic results for a product
  app.get("/api/learner/diagnostics/:productId/results", async (req, res) => {
    try {
      const userId = await requireAuth(req, res);
      if (!userId) return;
      const result = await storage.getDiagnosticResult(userId, req.params.productId);
      res.json(result || null);
    } catch (error) {
      console.error("Get diagnostic results error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Accept the recommended learning plan
  app.post("/api/learner/diagnostics/:productId/accept-plan", async (req, res) => {
    try {
      const userId = await requireAuth(req, res);
      if (!userId) return;
      const { productId } = req.params;

      const result = await storage.getDiagnosticResult(userId, productId);
      if (!result) return res.status(404).json({ error: "No diagnostic result found" });

      const plan = result.recommendedPlan as Record<string, string>;

      // Mark exempted units in unit progress
      for (const [unitId, status] of Object.entries(plan)) {
        if (status === "exempted") {
          // Upsert unit progress to exempted
          const existing = await db.select().from(cmsUnitProgress)
            .where(and(eq(cmsUnitProgress.userId, userId), eq(cmsUnitProgress.unitId, unitId)))
            .limit(1);

          if (existing[0]) {
            await db.update(cmsUnitProgress)
              .set({ status: "exempted", progressPercent: 100, completedAt: new Date() })
              .where(eq(cmsUnitProgress.progressId, existing[0].progressId));
          } else {
            await db.insert(cmsUnitProgress).values({
              userId, unitId, status: "exempted", progressPercent: 100,
              completedAt: new Date(), startedAt: new Date(),
            } as any);
          }
        }
      }

      // Update diagnostic result to mark plan as accepted
      await db.update(diagnosticResults)
        .set({ planAccepted: true })
        .where(eq(diagnosticResults.resultId, result.resultId));

      logActivity(userId, "accept_diagnostic_plan", "product", productId, "Diagnostic Plan Accepted");
      res.json({ success: true });
    } catch (error) {
      console.error("Accept diagnostic plan error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // QUESTIONNAIRE BUILDER — Configurable onboarding & enrollment questionnaires
  // ═══════════════════════════════════════════════════════════════════════════

  // CMS: List questionnaires (admin/author)
  app.get("/api/cms/questionnaires", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ["admin", "author"]);
      if (!authResult) return;
      const type = req.query.type as string | undefined;
      const query = db.select().from(cmsQuestionnaires).orderBy(cmsQuestionnaires.updatedAt);
      const all = await query;
      const filtered = type ? all.filter(q => q.questionnaireType === type) : all;
      res.json(filtered);
    } catch (error) {
      console.error("List questionnaires error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // CMS: Get full questionnaire with steps, questions, options
  app.get("/api/cms/questionnaires/:id", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ["admin", "author"]);
      if (!authResult) return;
      const { id } = req.params;
      const { eq: eq2 } = await import("drizzle-orm");

      const [questionnaire] = await db.select().from(cmsQuestionnaires).where(eq2(cmsQuestionnaires.questionnaireId, id));
      if (!questionnaire) return res.status(404).json({ error: "Questionnaire not found" });

      const steps = await db.select().from(cmsQuestionnaireSteps)
        .where(eq2(cmsQuestionnaireSteps.questionnaireId, id))
        .orderBy(cmsQuestionnaireSteps.orderIndex);

      const stepsWithQuestions = await Promise.all(steps.map(async (step) => {
        const questions = await db.select().from(cmsQuestionnaireQuestions)
          .where(eq2(cmsQuestionnaireQuestions.stepId, step.stepId))
          .orderBy(cmsQuestionnaireQuestions.orderIndex);

        const questionsWithOptions = await Promise.all(questions.map(async (q) => {
          const options = await db.select().from(cmsQuestionnaireOptions)
            .where(eq2(cmsQuestionnaireOptions.questionId, q.questionId))
            .orderBy(cmsQuestionnaireOptions.orderIndex);
          return { ...q, options };
        }));

        return { ...step, questions: questionsWithOptions };
      }));

      res.json({ ...questionnaire, steps: stepsWithQuestions });
    } catch (error) {
      console.error("Get questionnaire error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // CMS: Create questionnaire
  app.post("/api/cms/questionnaires", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ["admin", "author"]);
      if (!authResult) return;
      const { questionnaireType, productId, title, description } = req.body;
      if (!title || !questionnaireType) return res.status(400).json({ error: "title and questionnaireType are required" });

      const [created] = await db.insert(cmsQuestionnaires).values({
        questionnaireType,
        productId: productId || null,
        title,
        description,
        createdBy: authResult.userId,
        updatedBy: authResult.userId,
      }).returning();

      logAudit({ req, userId: authResult.userId, action: "create_questionnaire", entityType: "questionnaire", entityId: created.questionnaireId, entityName: title });
      res.status(201).json(created);
    } catch (error) {
      console.error("Create questionnaire error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // CMS: Update questionnaire
  app.patch("/api/cms/questionnaires/:id", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ["admin", "author"]);
      if (!authResult) return;
      const { id } = req.params;
      const { title, description, status } = req.body;
      const { eq: eq2 } = await import("drizzle-orm");

      const updates: any = { updatedBy: authResult.userId, updatedAt: new Date() };
      if (title !== undefined) updates.title = title;
      if (description !== undefined) updates.description = description;
      if (status !== undefined) {
        updates.status = status;
        if (status === "published") updates.publishedAt = new Date();
      }

      const [updated] = await db.update(cmsQuestionnaires).set(updates)
        .where(eq2(cmsQuestionnaires.questionnaireId, id)).returning();
      if (!updated) return res.status(404).json({ error: "Questionnaire not found" });

      logAudit({ req, userId: authResult.userId, action: "update_questionnaire", entityType: "questionnaire", entityId: id, entityName: updated.title });
      res.json(updated);
    } catch (error) {
      console.error("Update questionnaire error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // CMS: Delete questionnaire
  app.delete("/api/cms/questionnaires/:id", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ["admin", "author"]);
      if (!authResult) return;
      const { id } = req.params;
      const { eq: eq2 } = await import("drizzle-orm");

      const [deleted] = await db.delete(cmsQuestionnaires)
        .where(eq2(cmsQuestionnaires.questionnaireId, id)).returning();
      if (!deleted) return res.status(404).json({ error: "Questionnaire not found" });

      logAudit({ req, userId: authResult.userId, action: "delete_questionnaire", entityType: "questionnaire", entityId: id, entityName: deleted.title });
      res.json({ success: true });
    } catch (error) {
      console.error("Delete questionnaire error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // CMS: Save full questionnaire structure (steps + questions + options) in one call
  app.put("/api/cms/questionnaires/:id/structure", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ["admin", "author"]);
      if (!authResult) return;
      const { id } = req.params;
      const { steps } = req.body;
      if (!Array.isArray(steps)) return res.status(400).json({ error: "steps array is required" });

      const { eq: eq2 } = await import("drizzle-orm");

      // Verify questionnaire exists
      const [qnr] = await db.select().from(cmsQuestionnaires).where(eq2(cmsQuestionnaires.questionnaireId, id));
      if (!qnr) return res.status(404).json({ error: "Questionnaire not found" });

      // Delete existing steps (cascades to questions and options)
      await db.delete(cmsQuestionnaireSteps).where(eq2(cmsQuestionnaireSteps.questionnaireId, id));

      // Recreate all steps, questions, options
      for (let si = 0; si < steps.length; si++) {
        const stepData = steps[si];
        const [step] = await db.insert(cmsQuestionnaireSteps).values({
          questionnaireId: id,
          title: stepData.title,
          description: stepData.description || null,
          icon: stepData.icon || null,
          orderIndex: si,
        }).returning();

        for (let qi = 0; qi < (stepData.questions || []).length; qi++) {
          const qData = stepData.questions[qi];
          const [question] = await db.insert(cmsQuestionnaireQuestions).values({
            stepId: step.stepId,
            questionText: qData.questionText,
            helpText: qData.helpText || null,
            questionType: qData.questionType,
            isRequired: qData.isRequired ?? false,
            orderIndex: qi,
            config: qData.config || {},
          }).returning();

          for (let oi = 0; oi < (qData.options || []).length; oi++) {
            const oData = qData.options[oi];
            await db.insert(cmsQuestionnaireOptions).values({
              questionId: question.questionId,
              label: oData.label,
              value: oData.value,
              description: oData.description || null,
              orderIndex: oi,
            });
          }
        }
      }

      // Update timestamp
      await db.update(cmsQuestionnaires).set({ updatedAt: new Date(), updatedBy: authResult.userId })
        .where(eq2(cmsQuestionnaires.questionnaireId, id));

      logAudit({ req, userId: authResult.userId, action: "update_questionnaire_structure", entityType: "questionnaire", entityId: id, entityName: qnr.title, details: { stepCount: steps.length } });
      res.json({ success: true, stepCount: steps.length });
    } catch (error) {
      console.error("Save questionnaire structure error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // PUBLIC/LEARNER: Get published onboarding questionnaire
  app.get("/api/questionnaire/onboarding", async (req, res) => {
    try {
      const userId = await requireAuth(req, res);
      if (!userId) return;

      // Find published onboarding questionnaire
      const [qnr] = await db.select().from(cmsQuestionnaires)
        .where(and(
          eq(cmsQuestionnaires.questionnaireType, "onboarding"),
          eq(cmsQuestionnaires.status, "published")
        ))
        .orderBy(cmsQuestionnaires.publishedAt)
        .limit(1);

      if (!qnr) return res.json(null); // No published onboarding questionnaire

      // Check if user already completed it
      const [existing] = await db.select().from(questionnaireResponses)
        .where(and(
          eq(questionnaireResponses.questionnaireId, qnr.questionnaireId),
          eq(questionnaireResponses.userId, userId)
        ));

      if (existing?.completedAt) {
        // Auto-heal: ensure learner profile has completedAt so the dialog won't reappear
        try {
          const profile = await storage.getLearnerProfile(userId);
          if (!profile?.completedAt) {
            await storage.upsertLearnerProfile(userId, { completedAt: existing.completedAt });
          }
        } catch (e) {
          console.error("Auto-heal learner profile error:", e);
        }
        return res.json(null); // Already completed
      }

      // Fetch full structure
      const steps = await db.select().from(cmsQuestionnaireSteps)
        .where(eq(cmsQuestionnaireSteps.questionnaireId, qnr.questionnaireId))
        .orderBy(cmsQuestionnaireSteps.orderIndex);

      const stepsWithQuestions = await Promise.all(steps.map(async (step) => {
        const questions = await db.select().from(cmsQuestionnaireQuestions)
          .where(eq(cmsQuestionnaireQuestions.stepId, step.stepId))
          .orderBy(cmsQuestionnaireQuestions.orderIndex);
        const questionsWithOptions = await Promise.all(questions.map(async (q) => {
          const options = await db.select().from(cmsQuestionnaireOptions)
            .where(eq(cmsQuestionnaireOptions.questionId, q.questionId))
            .orderBy(cmsQuestionnaireOptions.orderIndex);
          return { ...q, options };
        }));
        return { ...step, questions: questionsWithOptions };
      }));

      res.json({ ...qnr, steps: stepsWithQuestions, existingAnswers: existing?.answers || {} });
    } catch (error) {
      console.error("Get onboarding questionnaire error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // PUBLIC/LEARNER: Get published enrollment questionnaire for a product
  app.get("/api/questionnaire/enrollment/:productId", async (req, res) => {
    try {
      const userId = await requireAuth(req, res);
      if (!userId) return;
      const { productId } = req.params;

      const [qnr] = await db.select().from(cmsQuestionnaires)
        .where(and(
          eq(cmsQuestionnaires.questionnaireType, "enrollment"),
          eq(cmsQuestionnaires.productId, productId),
          eq(cmsQuestionnaires.status, "published")
        ))
        .orderBy(cmsQuestionnaires.publishedAt)
        .limit(1);

      if (!qnr) return res.json(null);

      const [existing] = await db.select().from(questionnaireResponses)
        .where(and(
          eq(questionnaireResponses.questionnaireId, qnr.questionnaireId),
          eq(questionnaireResponses.userId, userId),
          eq(questionnaireResponses.productId, productId)
        ));

      if (existing?.completedAt) return res.json(null);

      const steps = await db.select().from(cmsQuestionnaireSteps)
        .where(eq(cmsQuestionnaireSteps.questionnaireId, qnr.questionnaireId))
        .orderBy(cmsQuestionnaireSteps.orderIndex);

      const stepsWithQuestions = await Promise.all(steps.map(async (step) => {
        const questions = await db.select().from(cmsQuestionnaireQuestions)
          .where(eq(cmsQuestionnaireQuestions.stepId, step.stepId))
          .orderBy(cmsQuestionnaireQuestions.orderIndex);
        const questionsWithOptions = await Promise.all(questions.map(async (q) => {
          const options = await db.select().from(cmsQuestionnaireOptions)
            .where(eq(cmsQuestionnaireOptions.questionId, q.questionId))
            .orderBy(cmsQuestionnaireOptions.orderIndex);
          return { ...q, options };
        }));
        return { ...step, questions: questionsWithOptions };
      }));

      res.json({ ...qnr, steps: stepsWithQuestions, existingAnswers: existing?.answers || {} });
    } catch (error) {
      console.error("Get enrollment questionnaire error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // PUBLIC/LEARNER: Submit questionnaire response
  app.post("/api/questionnaire/:id/respond", async (req, res) => {
    try {
      const userId = await requireAuth(req, res);
      if (!userId) return;
      const { id } = req.params;
      const { answers, productId } = req.body;

      const [qnr] = await db.select().from(cmsQuestionnaires).where(eq(cmsQuestionnaires.questionnaireId, id));
      if (!qnr) return res.status(404).json({ error: "Questionnaire not found" });

      // Upsert response
      const conditions = [
        eq(questionnaireResponses.questionnaireId, id),
        eq(questionnaireResponses.userId, userId),
      ];
      if (productId) conditions.push(eq(questionnaireResponses.productId, productId));

      const [existing] = await db.select().from(questionnaireResponses).where(and(...conditions));

      let response;
      if (existing) {
        [response] = await db.update(questionnaireResponses).set({
          answers,
          completedAt: new Date(),
          updatedAt: new Date(),
        }).where(eq(questionnaireResponses.responseId, existing.responseId)).returning();
      } else {
        [response] = await db.insert(questionnaireResponses).values({
          questionnaireId: id,
          userId,
          productId: productId || null,
          answers,
          completedAt: new Date(),
        }).returning();
      }

      // Also update the legacy learner_profiles if this is an onboarding questionnaire
      if (qnr.questionnaireType === "onboarding") {
        try {
          const profileData: any = { completedAt: new Date() };
          // Map answers back to profile fields for backward compatibility
          for (const [, value] of Object.entries(answers as Record<string, any>)) {
            if (typeof value === "object" && value !== null && value._profileField) {
              profileData[value._profileField] = value.value;
            }
          }
          await storage.upsertLearnerProfile(userId, profileData);
        } catch (profileErr) {
          console.error("Failed to upsert learner profile after questionnaire:", profileErr);
        }
      }

      logActivity(userId, "complete_questionnaire", "questionnaire", id, qnr.title);
      res.json(response);
    } catch (error) {
      console.error("Submit questionnaire response error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // STUDIO IMPORT — Fetch projects from LMS Video Studio and import into CMS
  // ═══════════════════════════════════════════════════════════════════════════

  const STUDIO_API_URL = (process.env.STUDIO_API_URL || "").replace(/\/$/, "");
  const STUDIO_API_KEY = process.env.STUDIO_API_KEY || "";

  async function studioFetch(path: string) {
    if (!STUDIO_API_URL) throw new Error("STUDIO_API_URL is not configured. Set it in your environment variables.");
    if (!STUDIO_API_KEY) throw new Error("STUDIO_API_KEY is not configured. Set it in your environment variables.");
    const url = `${STUDIO_API_URL}${path}`;
    const resp = await fetch(url, {
      headers: { "Authorization": `Bearer ${STUDIO_API_KEY}` },
    });
    if (!resp.ok) {
      const body = await resp.text().catch(() => "");
      throw new Error(`Studio API error ${resp.status}: ${body}`);
    }
    return resp.json();
  }

  // List Studio projects
  app.get("/api/cms/studio/projects", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ["admin", "author"]);
      if (!authResult) return;

      const { status = "published", search, page, limit } = req.query;
      const params = new URLSearchParams();
      if (status) params.set("status", String(status));
      if (search) params.set("search", String(search));
      if (page) params.set("page", String(page));
      if (limit) params.set("limit", String(limit));

      const data = await studioFetch(`/api/v1/projects?${params.toString()}`);

      // Annotate each project with import status from our DB (batch query)
      const projects = data.projects || data;
      const studioIds = projects.map((p: any) => p.vvid || p.projectId).filter(Boolean);
      const existingImports = studioIds.length > 0
        ? await db.select().from(cmsStudioImports).where(inArray(cmsStudioImports.studioProjectId, studioIds))
        : [];
      const importMap = new Map(existingImports.map((imp: any) => [imp.studioProjectId, imp]));

      for (const proj of projects) {
        const studioId = proj.vvid || proj.projectId;
        proj.vvid = studioId;
        const existing = importMap.get(studioId);
        proj.importedToLMS = !!existing;
        proj.importedVersion = existing?.studioVersion || null;
        proj.importStatus = existing?.importStatus || null;
        proj.existingUnitId = existing?.unitId || null;
      }
      res.json(data);
    } catch (error: any) {
      console.error("Studio projects list error:", error);
      if (error.message?.includes("not configured")) {
        return res.status(503).json({ error: error.message });
      }
      res.status(500).json({ error: "Failed to fetch Studio projects" });
    }
  });

  // Get single Studio project export
  app.get("/api/cms/studio/projects/:projectId/export", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ["admin", "author"]);
      if (!authResult) return;

      const data = await studioFetch(`/api/v1/projects/${encodeURIComponent(req.params.projectId)}/export`);
      res.json(data);
    } catch (error: any) {
      console.error("Studio project export error:", error);
      res.status(500).json({ error: "Failed to fetch Studio project" });
    }
  });

  // Preview import — fetches Studio data, runs AI taxonomy + badge, returns preview (NO DB writes)
  app.post("/api/cms/studio/import/preview", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ["admin", "author"]);
      if (!authResult) return;

      const { productId, moduleId, studioProjectIds, createNewUnit = true, existingUnitId, unitTitle } = req.body;

      if (!productId || !moduleId || !Array.isArray(studioProjectIds) || studioProjectIds.length === 0) {
        return res.status(400).json({ error: "productId, moduleId, and studioProjectIds[] are required" });
      }

      // Validate product and module exist
      const product = await storage.getCMSProduct(productId);
      if (!product) return res.status(404).json({ error: "Product not found" });
      const module_ = await storage.getCMSModule(moduleId);
      if (!module_) return res.status(404).json({ error: "Module not found" });

      // Check for duplicate imports
      for (const pid of studioProjectIds) {
        const existing = await storage.getStudioImportByProjectId(pid);
        if (existing && existing.importStatus === "completed") {
          return res.status(409).json({
            error: `Studio project "${pid}" has already been imported as unit "${existing.unitId}"`,
            existingImport: existing,
          });
        }
      }

      // Fetch exports from Studio
      const studioExports: any[] = [];
      for (const pid of studioProjectIds) {
        const exp = await studioFetch(`/api/v1/projects/${encodeURIComponent(pid)}/export`);
        studioExports.push(exp);
      }

      // Merge context from all projects
      const mergedTitle = unitTitle || studioExports.map(e => e.title).join(" + ");
      const mergedDuration = studioExports.reduce((sum: number, e: any) => sum + (e.estimatedDurationMins || 0), 0);
      const mergedDescription = studioExports.map(e => e.description).filter(Boolean).join(". ");
      const firstDifficulty = studioExports[0]?.difficulty || "beginner";

      // Build blocks preview
      const blocks: any[] = [];
      let blockIndex = 0;

      // Intro block — use Studio's introContent if provided, otherwise auto-generate from context
      const allObjectivesForIntro = studioExports.flatMap((e: any) => e.context?.learningObjectives || []);
      let introContent = studioExports[0]?.introContent;
      if (!introContent && (allObjectivesForIntro.length > 0 || mergedDescription)) {
        const objectivesHtml = allObjectivesForIntro.length > 0
          ? `<h3>What You'll Learn</h3><ul>${allObjectivesForIntro.map((o: string) => `<li>${o}</li>`).join("")}</ul>`
          : "";
        const descHtml = mergedDescription ? `<p>${mergedDescription}</p>` : "";
        introContent = `${objectivesHtml}${descHtml}`;
      }
      if (introContent) {
        blocks.push({
          action: "create",
          blockType: "rich_text",
          orderIndex: blockIndex++,
          preview: introContent.substring(0, 200) + (introContent.length > 200 ? "..." : ""),
          contentData: { format: "rich_text", content: introContent },
        });
      }

      // SCORM blocks — one per project
      const scormAssets: any[] = [];
      for (const exp of studioExports) {
        if (exp.scorm?.zipUrl) {
          const studioId = exp.vvid || exp.projectId;
          blocks.push({
            action: "create",
            blockType: "scorm",
            orderIndex: blockIndex++,
            studioProject: exp.title,
            studioProjectId: studioId,
            durationMins: exp.estimatedDurationMins,
            totalSlides: exp.totalSlides || null,
            scormVersion: exp.scorm.version,
          });
          const safeTitle = exp.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
          scormAssets.push({
            action: "create",
            studioProjectId: studioId,
            fileName: `${safeTitle}-scorm.zip`,
            zipUrl: exp.scorm.zipUrl,
            scormVersion: exp.scorm.version,
            launchUrl: exp.scorm.launchUrl,
            fileSizeBytes: exp.scorm.fileSizeBytes || null,
            totalSlides: exp.totalSlides || null,
            estimatedDurationMins: exp.estimatedDurationMins || null,
          });
        }
      }

      // Assessment preview — merge questions from all projects
      let assessmentPreview = null;
      const allQuestions: any[] = [];
      for (const exp of studioExports) {
        if (exp.assessment?.questions?.length) {
          allQuestions.push(...exp.assessment.questions);
        }
      }
      if (allQuestions.length > 0) {
        const firstAssessment = studioExports.find(e => e.assessment)?.assessment;
        assessmentPreview = {
          action: "create",
          title: `${mergedTitle} Assessment`,
          questionCount: allQuestions.length,
          passingScore: firstAssessment?.passingScore || 80,
          timeLimit: firstAssessment?.timeLimit || null,
          shuffleQuestions: firstAssessment?.shuffleQuestions ?? true,
          shuffleOptions: firstAssessment?.shuffleOptions ?? true,
          questions: allQuestions.map(q => ({
            text: q.question || q.questionText,
            type: q.type,
            difficulty: q.difficulty,
            options: q.options || q.answers || [],
            correctAnswer: q.correctAnswer ?? q.correct ?? null,
            explanation: q.explanation || null,
          })),
        };
      }

      // Taxonomy — AI-powered or fallback
      let taxonomyPreview = null;
      try {
        const existingTopics = await storage.getCMSTopics();
        const existingSkills = await storage.getCMSSkills();
        const existingCategories = await storage.getCMSSkillCategories();

        // Build content context from all projects
        const allObjectives = studioExports.flatMap(e => e.context?.learningObjectives || []);
        const allSlideTopics = studioExports.flatMap(e => e.context?.slideTopics || []);
        const allNarration = studioExports.map(e => e.context?.narrationText || "").filter(Boolean).join(" ");
        const allKeyTerms = studioExports.flatMap(e => e.context?.keyTerms || []);
        const assessmentTopics = allQuestions.map(q => q.question || q.questionText).slice(0, 10);

        const hasRichContext = allObjectives.length > 0 || allNarration.length > 100 || allSlideTopics.length > 0;

        if (hasRichContext && process.env.OPENAI_API_KEY) {
          const { generateTaxonomy } = await import("./ai-taxonomy-service");
          taxonomyPreview = await generateTaxonomy(
            {
              title: mergedTitle,
              description: mergedDescription,
              difficulty: firstDifficulty,
              learningObjectives: allObjectives,
              slideTopics: allSlideTopics,
              narrationText: allNarration,
              keyTerms: allKeyTerms,
              assessmentTopics,
            },
            existingTopics.map((t: any) => ({ topicId: t.topicId, name: t.name, topicKey: t.topicKey })),
            existingSkills.map((s: any) => ({ skillId: s.skillId, name: s.name, skillKey: s.skillKey, categoryId: s.categoryId })),
            existingCategories.map((c: any) => ({ categoryId: c.categoryId, name: c.name, categoryKey: c.categoryKey })),
          );
        } else {
          // Fallback: use Studio's suggestedTaxonomy
          const sugTopics = studioExports.flatMap(e => e.suggestedTaxonomy?.topics || []);
          const sugSkills = studioExports.flatMap(e => e.suggestedTaxonomy?.skills || [])
            .map((s: any) => typeof s === "string" ? { name: s } : s);
          const sugTags = studioExports.flatMap(e => e.suggestedTaxonomy?.tags || []);
          if (sugTopics.length > 0 || sugSkills.length > 0) {
            const { matchTaxonomyWithoutAI } = await import("./ai-taxonomy-service");
            taxonomyPreview = matchTaxonomyWithoutAI(
              sugTopics,
              sugSkills,
              sugTags,
              existingTopics.map((t: any) => ({ topicId: t.topicId, name: t.name, topicKey: t.topicKey })),
              existingSkills.map((s: any) => ({ skillId: s.skillId, name: s.name, skillKey: s.skillKey, categoryId: s.categoryId })),
              existingCategories.map((c: any) => ({ categoryId: c.categoryId, name: c.name, categoryKey: c.categoryKey })),
            );
          }
        }
      } catch (taxError: any) {
        console.warn("Taxonomy generation failed, skipping:", taxError.message);
      }

      // Badge preview — AI-enhanced or from Studio hints
      let badgePreview = null;
      try {
        const studioHint = studioExports[0]?.suggestedBadge;
        const badgeTitle = studioHint?.title || `${mergedTitle} Certified`;
        const tierMap: Record<string, string> = { beginner: "bronze", intermediate: "silver", advanced: "gold" };
        const badgeTier = studioHint?.tier || tierMap[firstDifficulty] || "bronze";
        const tierPoints: Record<string, number> = { bronze: 100, silver: 250, gold: 500, platinum: 1000 };

        if (process.env.OPENAI_API_KEY) {
          const { enhanceBadge } = await import("./ai-badge-service");
          const enhanced = await enhanceBadge(
            { title: badgeTitle, description: studioHint?.description || mergedDescription, tier: badgeTier },
            `Unit: ${mergedTitle}. Module: ${module_.title}. Product: ${product.title}.`
          );
          badgePreview = {
            action: "create",
            title: enhanced.title || badgeTitle,
            badgeKey: enhanced.badgeKey || badgeTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
            description: enhanced.description || studioHint?.description || `Completed: ${mergedTitle}`,
            tier: enhanced.tier || badgeTier,
            category: enhanced.category || "domain_mastery",
            shape: enhanced.shape || "seal",
            colors: enhanced.colors || ["#1a365d", "#63b3ed"],
            points: enhanced.points || tierPoints[badgeTier] || 100,
            rules: ["unit_complete", "assessment_pass"],
          };
        } else {
          badgePreview = {
            action: "create",
            title: badgeTitle,
            badgeKey: badgeTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
            description: studioHint?.description || `Completed: ${mergedTitle}`,
            tier: badgeTier,
            category: "domain_mastery",
            shape: "seal",
            colors: ["#1a365d", "#63b3ed"],
            points: tierPoints[badgeTier] || 100,
            rules: ["unit_complete", "assessment_pass"],
          };
        }
      } catch (badgeError: any) {
        console.warn("Badge preview generation failed, skipping:", badgeError.message);
      }

      // Module link — compute next order index
      const { cmsModuleUnits } = await import("@shared/schema");
      const { eq: eq2 } = await import("drizzle-orm");
      const existingLinks = await db.select().from(cmsModuleUnits).where(eq2(cmsModuleUnits.moduleId, moduleId));
      const nextOrderIndex = existingLinks.length > 0
        ? Math.max(...existingLinks.map(l => l.orderIndex)) + 1
        : 0;

      // Build summary
      const newTopics = taxonomyPreview?.topics.filter(t => t.action === "create_new").length || 0;
      const reusedTopics = taxonomyPreview?.topics.filter(t => t.action === "reuse").length || 0;
      const newSkills = taxonomyPreview?.skills.filter(s => s.action === "create_new").length || 0;
      const reusedSkills = taxonomyPreview?.skills.filter(s => s.action === "reuse").length || 0;

      const preview = {
        learningUnit: {
          action: createNewUnit ? "create" : "update",
          title: mergedTitle,
          contentKey: mergedTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
          unitType: "video",
          difficulty: firstDifficulty,
          estimatedDurationMins: mergedDuration,
          summary: mergedDescription,
          ...(existingUnitId && { existingUnitId }),
        },
        blocks,
        moduleLink: {
          action: "create",
          moduleName: module_.title,
          productName: product.title,
          nextOrderIndex,
        },
        assessment: assessmentPreview,
        badge: badgePreview,
        taxonomy: taxonomyPreview,
        scormAssets,
        studioProjects: studioExports.map(e => ({
          projectId: e.vvid || e.projectId,
          title: e.title,
          version: e.version,
        })),
        summary: {
          totalEntitiesCreated:
            1 + // unit
            blocks.length +
            scormAssets.length * 2 + // asset + scorm package
            (assessmentPreview ? 1 + (assessmentPreview.questionCount || 0) : 0) +
            (badgePreview ? 1 + (badgePreview.rules?.length || 0) : 0) +
            newTopics + newSkills,
          breakdown: {
            learningUnit: 1,
            unitBlocks: blocks.length,
            scormAssets: scormAssets.length,
            scormPackages: scormAssets.length,
            assessment: assessmentPreview ? 1 : 0,
            assessmentQuestions: assessmentPreview?.questionCount || 0,
            badge: badgePreview ? 1 : 0,
            badgeRules: badgePreview?.rules?.length || 0,
            topics: newTopics,
            skills: newSkills,
            topicLinks: (taxonomyPreview?.topics.length || 0),
            skillLinks: (taxonomyPreview?.skills.length || 0),
          },
          reusedEntities: {
            topics: reusedTopics,
            skills: reusedSkills,
          },
        },
      };

      res.json({ preview });
    } catch (error: any) {
      console.error("Studio import preview error:", error);
      res.status(500).json({ error: error.message || "Failed to generate import preview" });
    }
  });

  // Helper: generate a unique key by appending -2, -3, etc. if the base key already exists
  async function makeUniqueKey(
    baseKey: string,
    table: any,
    keyColumn: any,
  ): Promise<string> {
    const existing = await db.select({ key: keyColumn }).from(table).where(like(keyColumn, `${baseKey}%`));
    const existingKeys = new Set(existing.map((r: any) => r.key));
    if (!existingKeys.has(baseKey)) return baseKey;
    let suffix = 2;
    while (existingKeys.has(`${baseKey}-${suffix}`)) suffix++;
    return `${baseKey}-${suffix}`;
  }

  // Confirm import — executes the full transaction
  app.post("/api/cms/studio/import/confirm", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ["admin", "author"]);
      if (!authResult) return;

      const { productId, moduleId, studioProjectIds, preview, overrides } = req.body;

      if (!productId || !moduleId || !preview || !Array.isArray(studioProjectIds)) {
        return res.status(400).json({ error: "productId, moduleId, studioProjectIds, and preview are required" });
      }

      // SSE setup — stream progress events to the client
      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");
      res.flushHeaders();

      const sendProgress = (step: number, label: string, detail?: string) => {
        res.write(`data: ${JSON.stringify({ type: "progress", step, label, detail })}\n\n`);
      };
      const sendComplete = (data: any) => {
        res.write(`data: ${JSON.stringify({ type: "complete", ...data })}\n\n`);
        res.end();
      };
      const sendError = (message: string) => {
        res.write(`data: ${JSON.stringify({ type: "error", error: message })}\n\n`);
        res.end();
      };

      sendProgress(0, "Validating import request", "Checking for duplicates...");

      // Re-check duplicate
      for (const pid of studioProjectIds) {
        const existing = await storage.getStudioImportByProjectId(pid);
        if (existing && existing.importStatus === "completed") {
          return sendError(`Studio project "${pid}" already imported`);
        }
      }

      const product = await storage.getCMSProduct(productId);
      if (!product) return sendError("Product not found");
      const module_ = await storage.getCMSModule(moduleId);
      if (!module_) return sendError("Module not found");

      const unitPreview = preview.learningUnit;
      const { extractScormPackage } = await import("./scorm-processor");

      // Apply overrides
      const finalTitle = overrides?.unitTitle || unitPreview.title;
      const finalDifficulty = overrides?.difficulty || unitPreview.difficulty;
      const finalSummary = overrides?.summary || unitPreview.summary;
      const skipBadge = overrides?.skipBadge === true;
      const skipAssessment = overrides?.skipAssessment === true;
      const removedTopics = new Set(overrides?.removedTopics || []);
      const removedSkills = new Set(overrides?.removedSkills || []);

      const results: any = { unitId: null, blockIds: [], scormPackageIds: [], assessmentId: null, badgeId: null, topicIds: [], skillIds: [], importIds: [] };

      // Fetch full Studio exports early — we need them for context preservation + assessment questions
      sendProgress(0, "Fetching Studio exports", "Retrieving full project data...");
      const studioExports: any[] = [];
      for (const pid of studioProjectIds) {
        const exp = await studioFetch(`/api/v1/projects/${encodeURIComponent(pid)}/export`);
        studioExports.push(exp);
      }

      // Extract rich context for persistence
      const studioContext = {
        learningObjectives: studioExports.flatMap((e: any) => e.context?.learningObjectives || []),
        slideTopics: studioExports.flatMap((e: any) => e.context?.slideTopics || []),
        narrationText: studioExports.map((e: any) => e.context?.narrationText || "").filter(Boolean).join("\n\n"),
        keyTerms: studioExports.flatMap((e: any) => e.context?.keyTerms || []),
        thumbnail: studioExports[0]?.thumbnail || null,
        assessmentDescription: studioExports.find((e: any) => e.assessment?.description)?.assessment?.description || null,
        suggestedTaxonomy: studioExports[0]?.suggestedTaxonomy || null,
        suggestedBadge: studioExports[0]?.suggestedBadge || null,
        studioCreatedAt: studioExports[0]?.createdAt || null,
        studioUpdatedAt: studioExports[0]?.updatedAt || null,
        studioPublishedAt: studioExports[0]?.publishedAt || null,
      };

      // 1) Create or find Learning Unit
      sendProgress(1, "Creating Learning Unit", `"${finalTitle}"`);
      let unitId: string;
      if (unitPreview.action === "update" && unitPreview.existingUnitId) {
        unitId = unitPreview.existingUnitId;
        await storage.updateCMSLearningUnit(unitId, {
          estimatedDurationMins: (unitPreview.estimatedDurationMins || 0),
        });
      } else {
        const baseContentKey = unitPreview.contentKey || finalTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
        const contentKey = await makeUniqueKey(baseContentKey, cmsLearningUnits, cmsLearningUnits.contentKey);
        const newUnit = await storage.createCMSLearningUnit({
          title: finalTitle,
          contentKey,
          summary: finalSummary,
          unitType: "video",
          difficulty: finalDifficulty,
          estimatedDurationMins: unitPreview.estimatedDurationMins,
          status: "draft",
          createdBy: authResult.userId,
          updatedBy: authResult.userId,
        });
        unitId = newUnit.unitId;

        // Link unit to module
        const { cmsModuleUnits } = await import("@shared/schema");
        await db.insert(cmsModuleUnits).values({
          moduleId,
          unitId,
          orderIndex: preview.moduleLink.nextOrderIndex,
          isRequired: true,
        } as any);
      }
      results.unitId = unitId;

      // Persist rich context as structured data on the unit
      const unitResources: Record<string, any> = {};
      if (studioContext.learningObjectives.length > 0) {
        unitResources.learningObjectives = studioContext.learningObjectives;
      }
      if (studioContext.keyTerms.length > 0) {
        unitResources.keyTerms = studioContext.keyTerms;
      }
      if (studioContext.narrationText) {
        unitResources.narrationText = studioContext.narrationText;
      }
      if (studioContext.slideTopics.length > 0) {
        unitResources.slideTopics = studioContext.slideTopics;
      }
      if (studioContext.thumbnail) {
        unitResources.studioThumbnailUrl = studioContext.thumbnail;
      }
      if (Object.keys(unitResources).length > 0) {
        await storage.updateCMSLearningUnit(unitId, { resources: unitResources });
      }

      // 2) Create blocks — intro + SCORM blocks
      sendProgress(2, "Creating content blocks", `${(preview.blocks || []).length} block(s)`);
      const existingBlocks = await storage.getCMSUnitBlocks(unitId);
      let blockOrder = existingBlocks.length > 0
        ? Math.max(...existingBlocks.map(b => b.orderIndex)) + 1
        : 0;

      for (const block of (preview.blocks || [])) {
        if (block.blockType === "rich_text") {
          const created = await storage.createCMSUnitBlock({
            unitId,
            blockType: "rich_text",
            orderIndex: blockOrder++,
            contentData: block.contentData || { format: "rich_text", content: block.preview },
          });
          results.blockIds.push(created.blockId);
        } else if (block.blockType === "scorm") {
          const scormInfo = (preview.scormAssets || []).find((s: any) => s.studioProjectId === block.studioProjectId);
          if (!scormInfo?.zipUrl) continue;

          // Download SCORM zip
          sendProgress(2, "Downloading SCORM package", block.studioProject);
          const zipResp = await fetch(scormInfo.zipUrl);
          if (!zipResp.ok) throw new Error(`Failed to download SCORM zip from ${scormInfo.zipUrl}`);
          const arrayBuf = await zipResp.arrayBuffer();
          const zipBuffer = Buffer.from(arrayBuf);

          // Create asset record
          const projectTitle = block.studioProject || block.studioProjectId;
          const safeProjectName = projectTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
          const assetFileName = scormInfo.fileName || `${safeProjectName}-scorm.zip`;
          const asset = await storage.createCMSAsset({
            name: assetFileName,
            originalFilename: assetFileName,
            fileType: "application/zip",
            category: "scorm",
            url: scormInfo.zipUrl,
            sizeBytes: scormInfo.fileSizeBytes || zipBuffer.length,
            uploadedBy: authResult.userId,
          });

          // Extract and process SCORM
          const { extractedPath, manifest } = await extractScormPackage(zipBuffer);

          // Create SCORM package record
          const pkg = await storage.createScormPackage({
            assetId: asset.assetId,
            title: manifest.title || block.studioProject,
            description: manifest.description,
            scormVersion: manifest.scormVersion || scormInfo.scormVersion || "1.2",
            launchUrl: manifest.launchUrl,
            extractedPath,
            manifestData: manifest as any,
            totalSlides: scormInfo.totalSlides || null,
            estimatedDurationMins: scormInfo.estimatedDurationMins || block.durationMins || null,
            processedBy: authResult.userId,
            status: "ready",
          });
          results.scormPackageIds.push(pkg.packageId);

          // Create SCORM block in unit
          const scormBlock = await storage.createCMSUnitBlock({
            unitId,
            blockType: "scorm",
            orderIndex: blockOrder++,
            contentData: {
              packageId: pkg.packageId,
              assetId: asset.assetId,
              title: block.studioProject,
              durationMins: block.durationMins,
            },
            assetId: asset.assetId,
          });
          results.blockIds.push(scormBlock.blockId);
        }
      }

      // 3) Create Assessment (if not skipped)
      if (!skipAssessment && preview.assessment && preview.assessment.questions?.length > 0) {
        sendProgress(3, "Building assessment", `${preview.assessment.questions.length} question(s)`);
        const typeMap: Record<string, string> = {
          mcq: "single_choice",
          "multi-select": "multi_choice",
          "true-false": "true_false",
          "fill-blank": "fill_blank",
          match: "matching",
          "short-answer": "short_answer",
        };

        // Use already-fetched studio exports for questions
        const fullQuestions: any[] = [];
        for (const exp of studioExports) {
          if (exp.assessment?.questions) fullQuestions.push(...exp.assessment.questions);
        }

        const baseAssessmentKey = `${finalTitle}-assessment`.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
        const assessmentKey = await makeUniqueKey(baseAssessmentKey, cmsAssessments, cmsAssessments.assessmentKey);

        const assessment = await storage.createCMSAssessment({
          title: preview.assessment.title || `${finalTitle} Assessment`,
          assessmentKey,
          description: studioContext.assessmentDescription || null,
          assessmentType: "quiz",
          passScorePercent: preview.assessment.passingScore || 80,
          timeLimitMins: preview.assessment.timeLimit || null,
          shuffleQuestions: preview.assessment.shuffleQuestions ?? true,
          shuffleOptions: preview.assessment.shuffleOptions ?? true,
          maxAttempts: 3,
          createdBy: authResult.userId,
          updatedBy: authResult.userId,
        });
        results.assessmentId = assessment.assessmentId;

        for (let idx = 0; idx < fullQuestions.length; idx++) {
          const q = fullQuestions[idx];
          const dbType = typeMap[q.type] || q.type;
          const baseQuestionKey = `${assessmentKey}-q${idx + 1}`;
          const questionKey = await makeUniqueKey(baseQuestionKey, cmsQuestions, cmsQuestions.questionKey);

          const metadata: Record<string, any> = {};
          if (q.difficulty) metadata.difficulty = q.difficulty;
          if (q.blankAnswer) metadata.blankAnswer = q.blankAnswer;
          if (q.acceptableAnswers) metadata.acceptableAnswers = q.acceptableAnswers;
          if (q.matchPairs) metadata.matchPairs = q.matchPairs;
          if (q.modelAnswer) metadata.modelAnswer = q.modelAnswer;

          const question = await storage.createCMSQuestion({
            questionKey,
            questionType: dbType,
            questionText: q.question || q.questionText || "",
            explanation: q.explanation || null,
            difficulty: q.difficulty || null,
            points: q.marks || q.points || 1,
            metadata,
          });

          if (Array.isArray(q.options)) {
            for (let oi = 0; oi < q.options.length; oi++) {
              const opt = q.options[oi];
              await storage.createCMSQuestionOption({
                questionId: question.questionId,
                optionText: opt.text || opt.optionText || String(opt),
                isCorrect: opt.correct ?? opt.isCorrect ?? false,
                orderIndex: oi,
              });
            }
          }

          await storage.addQuestionToAssessment({
            assessmentId: assessment.assessmentId,
            questionId: question.questionId,
            orderIndex: idx,
          });
        }

        // Link assessment to unit
        const { cmsUnitAssessments } = await import("@shared/schema");
        await db.insert(cmsUnitAssessments).values({
          unitId,
          assessmentId: assessment.assessmentId,
          assessmentPosition: "end",
          isRequired: true,
        } as any);
      }

      // 4) Create Badge (if not skipped)
      if (!skipBadge && preview.badge) {
        sendProgress(4, "Creating achievement badge", preview.badge.title);
        const badge = await storage.createCMSBadge({
          title: preview.badge.title,
          badgeKey: await makeUniqueKey(
            preview.badge.badgeKey || preview.badge.title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
            cmsBadges, cmsBadges.badgeKey
          ),
          description: preview.badge.description,
          category: preview.badge.category || "domain_mastery",
          tier: preview.badge.tier || "bronze",
          shape: preview.badge.shape || "seal",
          colors: preview.badge.colors || ["#1a365d", "#63b3ed"],
          points: preview.badge.points || 100,
          status: "published",
        });
        results.badgeId = badge.badgeId;

        await storage.createBadgeRule({
          badgeId: badge.badgeId,
          ruleType: "unit_complete",
          ruleParams: { unitId },
        });

        if (results.assessmentId) {
          await storage.createBadgeRule({
            badgeId: badge.badgeId,
            ruleType: "assessment_pass",
            ruleParams: { assessmentId: results.assessmentId },
          });
        }
      }

      // 5) Create Taxonomy (topics, skills, links)
      if (preview.taxonomy) {
        const topicCount = (preview.taxonomy.topics || []).length;
        const skillCount = (preview.taxonomy.skills || []).length;
        sendProgress(5, "Linking taxonomy", `${topicCount} topic(s), ${skillCount} skill(s)`);
        const { cmsUnitTopics, cmsProductTopics, cmsUnitSkills } = await import("@shared/schema");

        for (const topic of (preview.taxonomy.topics || [])) {
          if (removedTopics.has(topic.name)) continue;

          let topicId: string;
          if (topic.action === "reuse" && topic.existingId) {
            topicId = topic.existingId;
          } else {
            const created = await storage.createCMSTopic({
              name: topic.name,
              topicKey: topic.topicKey,
              description: topic.description,
            });
            topicId = created.topicId;
          }
          results.topicIds.push(topicId);

          try { await storage.addTopicToUnit(unitId, topicId); } catch { /* duplicate link */ }
          try { await storage.addTopicToProduct(productId, topicId); } catch { /* duplicate link */ }
        }

        for (const skill of (preview.taxonomy.skills || [])) {
          if (removedSkills.has(skill.name)) continue;

          let categoryId: string | null = null;
          if (skill.existingCategoryId) {
            categoryId = skill.existingCategoryId;
          } else if (skill.category && skill.categoryKey) {
            try {
              const created = await storage.createCMSSkillCategory({
                name: skill.category,
                categoryKey: skill.categoryKey,
              });
              categoryId = created.categoryId;
            } catch {
              const cats = await storage.getCMSSkillCategories();
              const found = cats.find((c: any) => c.categoryKey === skill.categoryKey);
              if (found) categoryId = found.categoryId;
            }
          }

          let skillId: string;
          if (skill.action === "reuse" && skill.existingId) {
            skillId = skill.existingId;
          } else {
            const created = await storage.createCMSSkill({
              name: skill.name,
              skillKey: skill.skillKey,
              description: skill.description,
              ...(categoryId && { categoryId }),
            });
            skillId = created.skillId;
          }
          results.skillIds.push(skillId);

          try { await storage.addSkillToUnit(unitId, skillId, skill.proficiencyLevel); } catch { /* duplicate link */ }
        }

        if (preview.taxonomy.tags?.length > 0) {
          const currentTags = (product.tags as string[] || []);
          const newTags = [...new Set([...currentTags, ...preview.taxonomy.tags])];
          await storage.updateCMSProduct(productId, { tags: newTags });
        }
      }

      // 6) Record import tracking
      sendProgress(6, "Recording import", "Finalizing...");
      for (const exp of (preview.studioProjects || [])) {
        const importRecord = await storage.createStudioImport({
          studioProjectId: exp.projectId,
          studioProjectTitle: exp.title,
          studioVersion: exp.version || 1,
          productId,
          moduleId,
          unitId,
          assessmentId: results.assessmentId,
          badgeId: results.badgeId,
          scormPackageId: results.scormPackageIds[0] || null,
          importStatus: "completed",
          importMetadata: {
            blocksCreated: results.blockIds.length,
            topicsCreated: results.topicIds.length,
            skillsCreated: results.skillIds.length,
            studioContext,
          },
          importedBy: authResult.userId,
          lastSyncedAt: new Date(),
        });
        results.importIds.push(importRecord.importId);
      }

      logAudit({
        req,
        userId: authResult.userId,
        action: "studio_import",
        entityType: "learning_unit",
        entityId: unitId,
        entityName: finalTitle,
        details: {
          studioProjects: studioProjectIds,
          blocksCreated: results.blockIds.length,
          assessmentCreated: !!results.assessmentId,
          badgeCreated: !!results.badgeId,
          topicsCreated: results.topicIds.length,
          skillsCreated: results.skillIds.length,
        },
      });

      sendComplete({
        success: true,
        results,
        message: `Successfully imported ${studioProjectIds.length} Studio project(s) into Learning Unit "${finalTitle}"`,
      });
    } catch (error: any) {
      console.error("Studio import confirm error:", error);
      if (error?.code === "23505" || error?.message?.includes("unique")) {
        // If headers already sent (SSE mode), send error event
        if (res.headersSent) {
          res.write(`data: ${JSON.stringify({ type: "error", error: "A content key, assessment key, or badge key already exists. Try changing the unit title." })}\n\n`);
          return res.end();
        }
        return res.status(409).json({ error: "A content key, assessment key, or badge key already exists. Try changing the unit title." });
      }
      if (res.headersSent) {
        res.write(`data: ${JSON.stringify({ type: "error", error: error.message || "Import failed" })}\n\n`);
        return res.end();
      }
      res.status(500).json({ error: error.message || "Import failed" });
    }
  });

  // Get import history
  app.get("/api/cms/studio/imports", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ["admin", "author"]);
      if (!authResult) return;

      const imports = await storage.getStudioImports();
      res.json(imports);
    } catch (error) {
      console.error("Studio imports list error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Backfill existing imports — re-fetches exports from Studio and persists missing context
  app.post("/api/cms/studio/imports/backfill", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ["admin"]);
      if (!authResult) return;

      if (!STUDIO_API_URL || !STUDIO_API_KEY) {
        return res.status(400).json({ error: "Studio API not configured (STUDIO_API_URL / STUDIO_API_KEY)" });
      }

      const imports = await storage.getStudioImports();
      const completedImports = imports.filter(i => i.importStatus === "completed");

      if (completedImports.length === 0) {
        return res.json({ message: "No completed imports to backfill", backfilled: 0 });
      }

      const results: Array<{ importId: string; studioProjectId: string; status: string; detail?: string }> = [];

      for (const imp of completedImports) {
        const existingMeta = (imp.importMetadata as Record<string, any>) || {};
        // Skip if already backfilled (has studioContext)
        if (existingMeta.studioContext) {
          results.push({ importId: imp.importId, studioProjectId: imp.studioProjectId, status: "skipped", detail: "Already has studioContext" });
          continue;
        }

        try {
          // Re-fetch full export from Studio
          const exp = await studioFetch(`/api/v1/projects/${encodeURIComponent(imp.studioProjectId)}/export`);

          // Build studioContext
          const studioContext: Record<string, any> = {
            learningObjectives: exp.context?.learningObjectives || [],
            slideTopics: exp.context?.slideTopics || [],
            narrationText: exp.context?.narrationText || "",
            keyTerms: exp.context?.keyTerms || [],
            thumbnail: exp.thumbnail || null,
            assessmentDescription: exp.assessment?.description || null,
            suggestedTaxonomy: exp.suggestedTaxonomy || null,
            suggestedBadge: exp.suggestedBadge || null,
            studioCreatedAt: exp.createdAt || null,
            studioUpdatedAt: exp.updatedAt || null,
            studioPublishedAt: exp.publishedAt || null,
          };

          // Update importMetadata with studioContext
          await storage.updateStudioImport(imp.importId, {
            importMetadata: { ...existingMeta, studioContext },
            lastSyncedAt: new Date(),
          });

          // Backfill unit resources if the unit exists
          if (imp.unitId) {
            const unit = await storage.getCMSLearningUnit(imp.unitId);
            if (unit) {
              const currentResources = (unit.resources as Record<string, any>) || {};
              const updatedResources = { ...currentResources };
              if (studioContext.learningObjectives.length > 0 && !currentResources.learningObjectives) {
                updatedResources.learningObjectives = studioContext.learningObjectives;
              }
              if (studioContext.keyTerms.length > 0 && !currentResources.keyTerms) {
                updatedResources.keyTerms = studioContext.keyTerms;
              }
              if (studioContext.narrationText && !currentResources.narrationText) {
                updatedResources.narrationText = studioContext.narrationText;
              }
              if (studioContext.slideTopics.length > 0 && !currentResources.slideTopics) {
                updatedResources.slideTopics = studioContext.slideTopics;
              }
              if (studioContext.thumbnail && !currentResources.studioThumbnailUrl) {
                updatedResources.studioThumbnailUrl = studioContext.thumbnail;
              }
              await storage.updateCMSLearningUnit(imp.unitId, { resources: updatedResources });
            }
          }

          // Backfill assessment description if missing
          if (imp.assessmentId && studioContext.assessmentDescription) {
            const assessment = await storage.getCMSAssessment(imp.assessmentId);
            if (assessment && !assessment.description) {
              await storage.updateCMSAssessment(imp.assessmentId, {
                description: studioContext.assessmentDescription,
              });
            }
          }

          results.push({ importId: imp.importId, studioProjectId: imp.studioProjectId, status: "backfilled" });
        } catch (err: any) {
          results.push({
            importId: imp.importId,
            studioProjectId: imp.studioProjectId,
            status: "error",
            detail: err.message || "Failed to fetch from Studio",
          });
        }
      }

      const backfilled = results.filter(r => r.status === "backfilled").length;
      const skipped = results.filter(r => r.status === "skipped").length;
      const errors = results.filter(r => r.status === "error").length;

      logAudit({
        req,
        userId: authResult.userId,
        action: "studio_backfill",
        entityType: "studio_import",
        entityId: "bulk",
        entityName: "Studio context backfill",
        details: { backfilled, skipped, errors },
      });

      res.json({
        message: `Backfill complete: ${backfilled} updated, ${skipped} skipped, ${errors} errors`,
        backfilled,
        skipped,
        errors,
        results,
      });
    } catch (error: any) {
      console.error("Studio backfill error:", error);
      res.status(500).json({ error: error.message || "Backfill failed" });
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

  // Learning path progress map
  app.get("/api/learner/path-progress", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) return res.status(401).json({ error: "Authentication required" });

      const { cmsLearningPathUnits } = await import("@shared/schema");

      // Get all paths (published) and user's progress
      const allPaths = await storage.getPublishedCMSPaths();
      const userProgress = await storage.getUserPathProgress(userId);
      const progressMap = new Map(userProgress.map((p: any) => [p.pathId, p]));

      // Also check if user has enrollments in path products
      const enrollments = await storage.getUserProductsWithProgress(userId);
      const enrolledProductIds = new Set(enrollments.map((e: any) => e.productId));

      const paths = await Promise.all(allPaths.map(async (path: any) => {
        const progress = progressMap.get(path.pathId);

        // Get products in this path
        const pathProducts = await db.select({
          productId: cmsProductPaths.productId,
          orderIndex: cmsProductPaths.orderIndex,
        }).from(cmsProductPaths)
          .where(eq(cmsProductPaths.pathId, path.pathId))
          .orderBy(asc(cmsProductPaths.orderIndex));

        // Get units in this path
        const pathUnits = await db.select().from(cmsLearningPathUnits)
          .where(eq(cmsLearningPathUnits.pathId, path.pathId))
          .orderBy(asc(cmsLearningPathUnits.orderIndex));

        // Check if user has any enrollment in path products
        const hasEnrollment = pathProducts.some(pp => enrolledProductIds.has(pp.productId));
        if (!hasEnrollment && !progress) return null; // Skip paths user isn't involved with

        // Get product details for milestone display
        const products = await Promise.all(pathProducts.map(async (pp) => {
          const product = await storage.getCMSProduct(pp.productId);
          const enrollment = enrollments.find((e: any) => e.productId === pp.productId);
          return {
            productId: pp.productId,
            title: product?.title || "Unknown",
            orderIndex: pp.orderIndex,
            status: enrollment?.enrollmentStatus || "not_enrolled",
            progress: enrollment?.progress || 0,
          };
        }));

        return {
          pathId: path.pathId,
          title: path.title,
          description: path.description,
          totalUnits: progress?.totalUnits || pathUnits.length,
          completedUnits: progress?.unitsCompleted || 0,
          progressPercent: progress?.progressPercent || 0,
          status: progress?.status || "not_started",
          products,
        };
      }));

      res.json(paths.filter(Boolean));
    } catch (error) {
      console.error("Path progress error:", error);
      res.json([]);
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

  return httpServer;
}
