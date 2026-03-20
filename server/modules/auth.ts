import type { Express, Request, Response } from "express";
import bcrypt from "bcrypt";
import { storage } from "../storage";
import { db, pool } from "../db";
import { eq, and, gte, count, sql } from "drizzle-orm";
import { cmsProducts, cmsLearningPaths, cmsCertifications, issuedBadges, users, cmsUnitProgress } from "@shared/schema";
import { logAudit, logActivity } from "../audit";

export function registerAuthRoutes(app: Express) {
  
  // ─── Client Error Reporting (no auth required) ───
  app.post("/api/client-errors", (req, res) => {
    const { message, stack, componentStack, url, userAgent } = req.body;
    if (!message || typeof message !== "string") {
      return res.status(400).json({ error: "message required" });
    }
    const userId = req.headers["x-user-id"] as string | undefined;
    console.error(
      "[CLIENT ERROR]",
      JSON.stringify({
        message: message.slice(0, 500),
        stack: typeof stack === "string" ? stack.slice(0, 2000) : undefined,
        componentStack: typeof componentStack === "string" ? componentStack.slice(0, 2000) : undefined,
        url: typeof url === "string" ? url.slice(0, 500) : undefined,
        userId,
        ip: req.ip,
        userAgent: typeof userAgent === "string" ? userAgent.slice(0, 300) : req.headers["user-agent"],
        timestamp: new Date().toISOString(),
      })
    );
    res.status(204).end();
  });

  // ─── Public Landing Page Stats (no auth required) ───
  app.get("/api/public/stats", async (req, res) => {
    try {
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

      // Active now: count non-expired express sessions with recent activity
      // (connect-pg-simple stores sessions in learnhub.session with sess JSON containing lastActivity)
      const activeNowResult = await db.execute(sql`
        SELECT COUNT(DISTINCT (sess->>'userId')) as count
        FROM learnhub.session
        WHERE expire > NOW()
          AND (sess->>'lastActivity')::bigint >= ${Date.now() - 15 * 60 * 1000}
      `);
      const activeNowCount = Number((activeNowResult.rows || activeNowResult)?.[0]?.count || 0);

      const [[productsResult], [pathsResult], [certsResult], [badgesResult], [learnersResult], [recentActive], [unitsCompleted]] = await Promise.all([
        db.select({ value: count() }).from(cmsProducts),
        db.select({ value: count() }).from(cmsLearningPaths),
        db.select({ value: count() }).from(cmsCertifications),
        db.select({ value: count() }).from(issuedBadges),
        db.select({ value: count() }).from(users),
        db.select({ value: count() }).from(users).where(gte(users.lastLoginAt, thirtyDaysAgo)),
        db.select({ value: count() }).from(cmsUnitProgress).where(eq(cmsUnitProgress.status, "completed")),
      ]);
      res.json({
        productAcademies: productsResult?.value ?? 0,
        learningPaths: pathsResult?.value ?? 0,
        certifications: certsResult?.value ?? 0,
        badgesEarned: badgesResult?.value ?? 0,
        activeLearners: learnersResult?.value ?? 0,
        activeNow: activeNowCount,
        activeLastMonth: recentActive?.value ?? 0,
        unitsCompleted: unitsCompleted?.value ?? 0,
      });
    } catch (error) {
      console.error("Public stats error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // ─── Public System Banner (no auth required) ───
  app.get("/api/public/banner", async (req, res) => {
    try {
      const settings = await storage.getPlatformSettings("banner.");
      const sMap: Record<string, string> = {};
      for (const s of settings) sMap[s.key] = s.value;

      res.json({
        enabled: sMap["banner.enabled"] === "true",
        message: sMap["banner.message"] || "",
        type: sMap["banner.type"] || "info",
        dismissible: sMap["banner.dismissible"] !== "false",
      });
    } catch (error) {
      console.error("Banner fetch error:", error);
      res.json({ enabled: false, message: "", type: "info", dismissible: true });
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
}
