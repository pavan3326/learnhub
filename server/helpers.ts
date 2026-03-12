import type { Request, Response } from "express";
import { storage } from "./storage";
import { db } from "./db";
import { eq, asc, inArray } from "drizzle-orm";
import { notifications, cmsModuleUnits, cmsProductModules } from "@shared/schema";
import { computeUnitDuration, computeModuleDuration, computeProductDuration } from "./duration-engine";
import { emailService } from "./email-service";

export function getWeekNumber(d: Date): number {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  date.setUTCDate(date.getUTCDate() + 4 - (date.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  return Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

/**
 * Recompute a unit's duration from its blocks, then cascade up to parent modules/products.
 * Runs asynchronously in the background — does not block the caller.
 */
export async function recomputeUnitAndCascade(unitId: string) {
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
export async function cascadeModuleToProducts(moduleId: string) {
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
export type SystemRole = 'admin' | 'bu_admin' | 'author' | 'instructor' | 'learner' | 'client_admin' | 'client_learner';

// Helper to require user authentication
// Uses the authenticatedUserId set by the global auth guard in index.ts
// Falls back to session/header check for defense-in-depth
export async function requireAuth(req: Request, res: Response): Promise<string | null> {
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
export async function requireSystemRole(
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
export const XP_POINTS = {
  unit_complete: 10,
  assessment_pass: 25,
  product_complete: 50,
  path_complete: 75,
};

// Helper to award XP points and update level
export async function awardXP(userId: string, action: keyof typeof XP_POINTS, storageRef?: any): Promise<void> {
  try {
    const s = storageRef || storage;
    const points = XP_POINTS[action];
    if (!points) return;
    const current = await s.getUserPoints(userId);
    if (current) {
      const newTotal = (current.totalPoints || 0) + points;
      const newLevel = Math.floor(newTotal / 100) + 1; // Level up every 100 XP
      const updateData: any = { totalPoints: newTotal, level: newLevel, lastActivityDate: new Date() };
      if (action === "unit_complete") updateData.lessonsCompleted = (current.lessonsCompleted || 0) + 1;
      if (action === "product_complete") updateData.coursesCompleted = (current.coursesCompleted || 0) + 1;
      await s.updateUserPoints(userId, updateData);
    }
  } catch (e) {
    // Points table row may not exist for this user, silently skip
  }
}

/**
 * Create an in-app notification and optionally queue an email.
 * Checks user notification preferences before sending.
 */
export async function createNotificationWithEmail(opts: {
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
export async function checkAndUpdateModuleProductCompletion(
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

  const productIds = Array.from(new Set(productModuleLinks.map(l => l.productId)));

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
export async function requireProductAuthorization(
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
