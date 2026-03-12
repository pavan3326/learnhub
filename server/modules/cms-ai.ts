import type { Express, Request, Response } from "express";
import path from "path";
import { storage } from "../storage";
import { db } from "../db";
import { eq, and, count } from "drizzle-orm";
import { cmsLearningPaths, cmsCertifications, cmsBadges, cmsAssessments, cmsQuestions, cmsLearningUnits, cmsAssessmentQuestions } from "@shared/schema";
import { requireSystemRole } from "../helpers";

export function registerCmsAiRoutes(app: Express) {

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

      const { generatePathFromGoal } = await import("../ai-path-service");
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
      const { clusterContentIntoPaths } = await import("../ai-path-service");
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

      const { extendExistingPath } = await import("../ai-path-service");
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
      const { inferPrerequisites } = await import("../ai-path-service");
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

      const { db } = await import("../db");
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

      const { db } = await import("../db");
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

      const { generatePathBadge } = await import("../ai-path-service");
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

      const { db } = await import("../db");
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

      const { db } = await import("../db");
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
          const { generatePathBadge } = await import("../ai-path-service");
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
          const { generatePathAssessment } = await import("../ai-path-service");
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
}
