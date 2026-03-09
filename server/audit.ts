/**
 * Enterprise Audit Trail Service
 * 
 * Provides fire-and-forget audit logging for all CMS and Admin mutations,
 * plus learner activity event tracking for analytics and compliance.
 * 
 * Two parallel systems:
 * 1. auditLogs — Admin/CMS mutations (who changed what)
 * 2. activityEvents — Learner actions (who learned/did what)
 */

import type { Request } from "express";
import { storage } from "./storage";
import type { InsertAuditLog, InsertActivityEvent } from "@shared/schema";

interface AuditContext {
  req: Request;
  userId: string;
  userName?: string;
  action: string;
  entityType: string;
  entityId?: string;
  entityName?: string;
  details?: Record<string, unknown>;
  severity?: "info" | "warning" | "error" | "critical";
}

/**
 * Fire-and-forget audit logger. Captures the action, actor, entity,
 * IP address, user-agent, and optional old/new value details.
 * Never throws — errors are logged to console so audit failures
 * don't break the user's request.
 */
export function logAudit(ctx: AuditContext): void {
  const ip =
    (ctx.req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() ||
    ctx.req.socket?.remoteAddress ||
    undefined;

  // Resolve actor name if not provided, then write the log
  const writeLog = async () => {
    let actorName = ctx.userName;
    if (!actorName && ctx.userId && ctx.userId !== "system") {
      actorName = await getActorName(ctx.userId);
    }

    const entry: InsertAuditLog = {
      actorId: ctx.userId,
      actorName: actorName || null,
      action: ctx.action,
      entityType: ctx.entityType,
      entityId: ctx.entityId,
      entityName: ctx.entityName,
      details: ctx.details ?? null,
      ipAddress: ip,
      userAgent: ctx.req.headers["user-agent"] || null,
      severity: ctx.severity || "info",
    };

    await storage.createAuditLog(entry);
  };

  // Fire and forget — never block the response
  writeLog().catch((err) => {
    console.error("[AUDIT] Failed to write audit log:", err);
  });
}

/**
 * Helper to quickly derive actor name from a userId.
 * Returns "Unknown" if lookup fails — never throws.
 */
export async function getActorName(userId: string): Promise<string> {
  try {
    const user = await storage.getUser(userId);
    return user?.name || "Unknown";
  } catch {
    return "Unknown";
  }
}

// ─── Learner Activity Event Tracking ────────────────────────────────────

interface ActivityContext {
  userId: string;
  eventType: string;
  entityType?: string;
  entityId?: string;
  entityName?: string;
  metadata?: Record<string, unknown>;
  sessionId?: string;
}

/**
 * Fire-and-forget learner activity logger.
 * Writes to the activityEvents table for analytics, compliance,
 * and learner progress reporting. Never throws.
 */
export function logActivity(ctx: ActivityContext): void {
  const event: InsertActivityEvent = {
    userId: ctx.userId,
    eventType: ctx.eventType,
    entityType: ctx.entityType || null,
    entityId: ctx.entityId || null,
    entityName: ctx.entityName || null,
    metadata: ctx.metadata ?? null,
    sessionId: ctx.sessionId || null,
  };

  storage.createActivityEvent(event).catch((err) => {
    console.error("[ACTIVITY] Failed to write activity event:", err);
  });
}
