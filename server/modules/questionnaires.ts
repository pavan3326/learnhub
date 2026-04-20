import type { Express, Request, Response } from "express";
import { storage } from "../storage";
import { db } from "../db";
import { eq, and } from "drizzle-orm";
import { cmsQuestionnaires, cmsQuestionnaireSteps, cmsQuestionnaireQuestions, cmsQuestionnaireOptions, questionnaireResponses } from "@shared/schema";
import { requireAuth, requireSystemRole } from "../helpers";
import { logAudit, logActivity } from "../audit";

export function registerQuestionnairesRoutes(app: Express) {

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

      logActivity({ userId, eventType: "complete_questionnaire", entityType: "questionnaire", entityId: id, entityName: qnr.title });
      res.json(response);
    } catch (error) {
      console.error("Submit questionnaire response error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });
}
