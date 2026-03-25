import type { Express, Request, Response } from "express";
import path from "path";
import { storage } from "../storage";
import { db } from "../db";
import { eq, and, asc, inArray } from "drizzle-orm";
import { cmsModuleUnits, cmsProductModules, cmsQuestions, cmsUnitAssessments, cmsLearningUnits, cmsUnitProgress, diagnosticResults, cmsAssessmentQuestions, cmsProductPaths } from "@shared/schema";
import { requireAuth, awardXP, createNotificationWithEmail, checkAndUpdateModuleProductCompletion } from "../helpers";
import { logActivity } from "../audit";
import { emailService } from "../email-service";

/** Lightweight helper to fetch a unit's title by ID */
async function getUnitTitle(unitId: string): Promise<string> {
  const rows = await db.select({ title: cmsLearningUnits.title }).from(cmsLearningUnits).where(eq(cmsLearningUnits.unitId, unitId)).limit(1);
  return rows[0]?.title || unitId;
}

/** Lightweight helper to fetch an assessment's title by ID */
async function getAssessmentTitle(assessmentId: string): Promise<string> {
  const a = await storage.getCMSAssessment(assessmentId);
  return a?.title || assessmentId;
}

export function registerLearnerProgressRoutes(app: Express) {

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

      // Check for in-progress attempt first — let the user continue it
      const existingAttempts = await storage.getAssessmentAttempts(userId, req.params.id);
      const inProgress = existingAttempts.find(a => a.status === "in_progress");
      if (inProgress) {
        return res.json(inProgress); // Return existing in-progress attempt
      }

      // Only count completed attempts (submitted/needs_review) toward the max
      const completedAttempts = existingAttempts.filter(a => a.status !== "in_progress");
      if (assessment.maxAttempts && completedAttempts.length >= assessment.maxAttempts) {
        return res.status(400).json({ error: "Maximum attempts reached" });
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
      const asmtTitle = await getAssessmentTitle(attempt.assessmentId);
      logActivity({ userId, eventType: "save_assessment", entityType: "assessment", entityId: attempt.assessmentId, entityName: asmtTitle, metadata: { attemptId: req.params.attemptId } });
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
        // Idempotent: if already submitted, return the existing result instead of error
        return res.json(attempt);
      }

      const { answers } = req.body;
      const result = await storage.submitAssessmentAttempt(req.params.attemptId, answers);
      
      const submitAsmtTitle = await getAssessmentTitle(attempt.assessmentId);
      logActivity({ userId, eventType: "submit_assessment", entityType: "assessment", entityId: attempt.assessmentId, entityName: submitAsmtTitle, metadata: { attemptId: req.params.attemptId, score: result?.percentScore, passed: result?.passed } });

      // Post-submit processing (credentials, notifications) must not block/fail the response
      let credentials: { certifications: any[]; badges: any[] } = { certifications: [], badges: [] };
      if (result?.passed) {
        try {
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
              const badgeName = ib.badge?.title || "Badge";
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
              const certName = ic.certification?.title || "Certification";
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
        } catch (credError) {
          console.error("Post-submit credential processing error (non-fatal):", credError);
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
          console.error("Credential/XP error (unit-progress):", credentialError instanceof Error ? credentialError.message : credentialError);
        }
      }
      
      const unitTitle = await getUnitTitle(unitId);
      logActivity({ userId, eventType: status === "completed" ? "complete_unit" : "update_unit_progress", entityType: "unit", entityId: unitId, entityName: unitTitle, metadata: { status, progressPercent } });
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
      const vidUnitTitle = await getUnitTitle(req.params.unitId);
      logActivity({ userId, eventType: "video_progress", entityType: "unit", entityId: req.params.unitId, entityName: vidUnitTitle, metadata: { blockIndex: req.params.blockIndex, percentWatched: Math.round(percentWatched || 0) } });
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
      const bkmkUnitTitle = await getUnitTitle(req.params.unitId);
      logActivity({ userId, eventType: "create_bookmark", entityType: "unit", entityId: req.params.unitId, entityName: bkmkUnitTitle, metadata: { blockIndex: req.params.blockIndex, timestamp } });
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
      logActivity({ userId, eventType: "delete_bookmark", entityType: "unit", entityId: req.params.bookmarkId, metadata: { bookmarkId: req.params.bookmarkId } });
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
      const docUnitTitle = await getUnitTitle(req.params.unitId);
      logActivity({ userId, eventType: "document_progress", entityType: "unit", entityId: req.params.unitId, entityName: docUnitTitle, metadata: { blockIndex: req.params.blockIndex, percentViewed: Math.round(percentViewed || 0) } });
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
      const noteUnitTitle = await getUnitTitle(req.params.unitId);
      logActivity({ userId, eventType: "create_document_note", entityType: "unit", entityId: req.params.unitId, entityName: noteUnitTitle, metadata: { noteType, pageNumber } });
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
      logActivity({ userId, eventType: "delete_document_note", entityType: "unit", entityId: req.params.noteId, metadata: { noteId: req.params.noteId } });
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

      const completedUnitTitle = await getUnitTitle(req.params.unitId);
      logActivity({ userId, eventType: "complete_unit", entityType: "unit", entityId: req.params.unitId, entityName: completedUnitTitle });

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
  // (with products array for the learning-path-map component). Only the per-path route is here.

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


  // Badge Catalog — all published badges with earn status for current learner
  app.get("/api/learner/badge-catalog", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }

      // Fetch all published badges with rules + user's issued badges in parallel
      const [allBadges, userIssued] = await Promise.all([
        storage.getCMSBadges(),
        storage.getIssuedBadges(userId).catch(() => []),
      ]);

      const issuedMap = new Map(
        userIssued.map((ib: any) => [ib.badgeId, ib])
      );

      const published = allBadges.filter(
        (b) => b.status === "published" && !b.isHidden
      );

      // Enrich with icon URLs + earn status
      const catalog = await Promise.all(
        published.map(async (badge) => {
          let iconUrl: string | null = null;
          if (badge.iconAssetId) {
            try {
              const asset = await storage.getCMSAsset(badge.iconAssetId);
              iconUrl = asset?.url || null;
            } catch { /* ignore */ }
          }
          const issued = issuedMap.get(badge.badgeId);
          return {
            badgeId: badge.badgeId,
            title: badge.title,
            description: badge.description,
            badgeKey: badge.badgeKey,
            iconUrl,
            tier: badge.tier,
            category: badge.category,
            shape: badge.shape,
            colors: badge.colors,
            points: badge.points,
            track: badge.track,
            isLegendary: badge.isLegendary,
            rules: badge.rules,
            earned: !!issued,
            earnedAt: issued?.issuedAt || null,
            issuedId: issued?.issuedId || null,
          };
        })
      );

      res.json(catalog);
    } catch (error) {
      console.error("Badge catalog error:", error);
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

      logActivity({ userId, eventType: "complete_diagnostic", entityType: "product", entityId: productId, entityName: "Diagnostic Pre-Test" });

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

      logActivity({ userId, eventType: "accept_diagnostic_plan", entityType: "product", entityId: productId, entityName: "Diagnostic Plan Accepted" });
      res.json({ success: true });
    } catch (error) {
      console.error("Accept diagnostic plan error:", error);
      res.status(500).json({ error: "Internal server error" });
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
}
