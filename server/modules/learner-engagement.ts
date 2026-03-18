import type { Express, Request, Response } from "express";
import { storage } from "../storage";
import { and } from "drizzle-orm";
import { requireAuth } from "../helpers";
import { logActivity } from "../audit";

/** Resolve an entity name from its type and ID */
async function resolveEntityName(itemType: string, itemId: string): Promise<string> {
  try {
    if (itemType === "product") {
      const p = await storage.getCMSProduct(itemId);
      return p?.title || itemId;
    }
    if (itemType === "course") {
      const c = await storage.getCourse(itemId);
      return c?.title || itemId;
    }
    if (itemType === "path") {
      const paths = await storage.getCMSLearningPaths();
      const path = paths.find((p: any) => p.pathId === itemId);
      return path?.title || itemId;
    }
  } catch { /* fall through */ }
  return itemId;
}

export function registerLearnerEngagementRoutes(app: Express) {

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
      const wishId = courseId || productId || pathId;
      const wishName = await resolveEntityName(itemType, wishId);
      logActivity({ userId, eventType: "add_wishlist", entityType: itemType, entityId: wishId, entityName: wishName });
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
      const rmItemName = await resolveEntityName(itemType, itemId);
      logActivity({ userId, eventType: "remove_wishlist", entityType: itemType, entityId: itemId, entityName: rmItemName });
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
      const reviewCourse = await storage.getCourse(courseId);
      logActivity({ userId, eventType: "write_review", entityType: "course", entityId: courseId, entityName: reviewCourse?.title || courseId, metadata: { rating, isVerified } });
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
      const pathName = await resolveEntityName("path", pathId);
      logActivity({ userId, eventType: "subscribe_path", entityType: "path", entityId: pathId, entityName: pathName });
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
      const unsubPathName = await resolveEntityName("path", pathId);
      logActivity({ userId, eventType: "unsubscribe_path", entityType: "path", entityId: pathId, entityName: unsubPathName });
      res.status(204).send();
    } catch (error) {
      console.error("Delete path subscription error:", error);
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
      logActivity({ userId, eventType: "create_note", entityType: "note", entityName: noteData.title || "Note" });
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
      logActivity({ userId, eventType: "create_calendar_event", entityType: "calendar", entityName: req.body.title || "Calendar Event" });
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
      logActivity({ userId, eventType: "update_calendar_event", entityType: "calendar", entityId: eventId, entityName: req.body.title || "Calendar Event" });
      res.json(event);
    } catch (error) {
      console.error("Update calendar event error:", error);
      res.status(500).json({ error: "Internal server error" });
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
      logActivity({ userId, eventType: "complete_profile", entityType: "profile", entityId: profile.profileId, entityName: "Learner Profile" });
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
  // DAILY TIPS
  // ═══════════════════════════════════════════════════════════════

  app.get("/api/learner/daily-tips", async (req, res) => {
    try {
      const userId = await requireAuth(req, res);
      if (!userId) return;
      const limit = Math.min(parseInt(req.query.limit as string) || 3, 10);
      const tips = await storage.getDailyTipsForUser(userId, limit);
      res.json(tips);
    } catch (error) {
      console.error("Daily tips error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/learner/tip-interactions", async (req, res) => {
    try {
      const userId = await requireAuth(req, res);
      if (!userId) return;
      const { tipId, action } = req.body;
      if (!tipId || !action || !["seen", "dismissed", "bookmarked"].includes(action)) {
        return res.status(400).json({ error: "tipId and valid action (seen/dismissed/bookmarked) required" });
      }
      const interaction = await storage.recordTipInteraction(userId, tipId, action);
      res.status(201).json(interaction);
    } catch (error) {
      console.error("Tip interaction error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });
}
