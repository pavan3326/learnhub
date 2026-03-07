/**
 * Enterprise Audit Trail Service
 * 
 * Provides fire-and-forget audit logging for all CMS and Admin mutations.
 * Audit entries capture: who (actor), what (action + entity), when (timestamp),
 * where (IP + user-agent), and context (old/new values, severity).
 */

import type { Request } from "express";
import { storage } from "./storage";
import type { InsertAuditLog } from "@shared/schema";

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

  const entry: InsertAuditLog = {
    actorId: ctx.userId,
    actorName: ctx.userName,
    action: ctx.action,
    entityType: ctx.entityType,
    entityId: ctx.entityId,
    entityName: ctx.entityName,
    details: ctx.details ?? null,
    ipAddress: ip,
    userAgent: ctx.req.headers["user-agent"] || null,
    severity: ctx.severity || "info",
  };

  // Fire and forget — never block the response
  storage.createAuditLog(entry).catch((err) => {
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
