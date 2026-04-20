import type { Express, Request, Response } from "express";
import { storage } from "../storage";
import { db } from "../db";
import { eq, and, desc, count } from "drizzle-orm";
import { notifications, emailNotifications, users } from "@shared/schema";
import { requireAuth, requireSystemRole, createNotificationWithEmail } from "../helpers";
import { logAudit } from "../audit";

export function registerNotificationsRoutes(app: Express) {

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
}
