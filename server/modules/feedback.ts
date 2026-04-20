import type { Express, Request, Response } from "express";
import { storage } from "../storage";
import { and } from "drizzle-orm";
import { requireAuth, requireSystemRole } from "../helpers";

export function registerFeedbackRoutes(app: Express) {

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
      const accountAgeDays = (Date.now() - new Date(user.createdAt!).getTime()) / (1000 * 60 * 60 * 24);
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
}
