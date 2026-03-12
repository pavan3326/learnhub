import type { Express, Request, Response } from "express";
import { storage } from "../storage";
import { and } from "drizzle-orm";
import { requireSystemRole } from "../helpers";
import { logAudit } from "../audit";

export function registerCmsAssessmentsRoutes(app: Express) {

  // CMS Assessments
  app.get("/api/cms/assessments", async (req, res) => {
    try {
      const assessments = await storage.getCMSAssessments();
      res.json(assessments);
    } catch (error) {
      console.error("CMS assessments error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.get("/api/cms/assessments/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const assessment = await storage.getCMSAssessment(id);
      if (!assessment) {
        return res.status(404).json({ error: "Assessment not found" });
      }
      res.json(assessment);
    } catch (error) {
      console.error("CMS assessment detail error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/cms/assessments", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { title, assessmentKey, description, assessmentType, timeLimitMins, maxAttempts, passScorePercent } = req.body;

      if (!title || !assessmentKey) {
        return res.status(400).json({ error: "Title and assessment key are required" });
      }

      const assessment = await storage.createCMSAssessment({
        title,
        assessmentKey,
        description,
        assessmentType,
        timeLimitMins,
        maxAttempts,
        passScorePercent,
        createdBy: authResult.userId,
        updatedBy: authResult.userId,
      });
      logAudit({ req, userId: authResult.userId, action: "create_assessment", entityType: "assessment", entityId: assessment.assessmentId, entityName: title, details: { assessmentType } });
      res.status(201).json(assessment);
    } catch (error) {
      console.error("Create CMS assessment error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // ── Import Assessment from JSON ──────────────────────────────────
  app.post("/api/cms/assessments/import", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;

      const payload = req.body;
      if (!payload || !payload.title || !Array.isArray(payload.questions) || payload.questions.length === 0) {
        return res.status(400).json({ error: "Payload must include title and a non-empty questions array" });
      }

      // Type mapper: JSON type → DB QuestionType
      const typeMap: Record<string, string> = {
        mcq: "single_choice",
        "multi-select": "multi_choice",
        "true-false": "true_false",
        "fill-blank": "fill_blank",
        match: "matching",
        "short-answer": "short_answer",
      };

      // Auto-generate assessmentKey from title
      const assessmentKey = payload.assessmentKey ?? payload.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");

      // 1) Create the assessment
      const assessment = await storage.createCMSAssessment({
        title: payload.title,
        assessmentKey,
        description: payload.description ?? null,
        assessmentType: payload.assessmentType ?? "quiz",
        timeLimitMins: payload.timeLimit ?? payload.timeLimitMins ?? null,
        maxAttempts: payload.maxAttempts ?? null,
        passScorePercent: payload.passingScore ?? payload.passScorePercent ?? null,
        shuffleQuestions: payload.shuffleQuestions ?? false,
        shuffleOptions: payload.shuffleOptions ?? false,
        createdBy: authResult.userId,
        updatedBy: authResult.userId,
      });

      const createdQuestions: any[] = [];

      // 2) Create each question, its options / metadata, and link it
      for (let idx = 0; idx < payload.questions.length; idx++) {
        const q = payload.questions[idx];
        const dbType = typeMap[q.type] ?? q.type; // pass through if already DB-format

        const questionKey = q.questionKey ?? `${assessmentKey}-q${idx + 1}`;

        // Build metadata object
        const metadata: Record<string, any> = {};
        if (q.difficulty) metadata.difficulty = q.difficulty;
        if (q.blankAnswer) metadata.blankAnswer = q.blankAnswer;
        if (q.acceptableAnswers) metadata.acceptableAnswers = q.acceptableAnswers;
        if (q.matchPairs) metadata.matchPairs = q.matchPairs;
        if (q.modelAnswer) metadata.modelAnswer = q.modelAnswer;
        if (q.gradingMode) metadata.gradingMode = q.gradingMode;

        const question = await storage.createCMSQuestion({
          questionKey,
          questionType: dbType,
          questionText: q.question ?? q.questionText ?? "",
          explanation: q.explanation ?? null,
          difficulty: q.difficulty ?? null,
          points: q.marks ?? q.points ?? 1,
          metadata,
        });

        // 3) Create options for option-based types
        if (Array.isArray(q.options)) {
          for (let oi = 0; oi < q.options.length; oi++) {
            const opt = q.options[oi];
            await storage.createCMSQuestionOption({
              questionId: question.questionId,
              optionText: opt.text ?? opt.optionText ?? String(opt),
              isCorrect: opt.correct ?? opt.isCorrect ?? false,
              orderIndex: oi,
            });
          }
        }

        // 4) Link question to assessment
        await storage.addQuestionToAssessment({
          assessmentId: assessment.assessmentId,
          questionId: question.questionId,
          orderIndex: idx,
        });

        createdQuestions.push(question);
      }

      res.status(201).json({
        assessment,
        questionsCreated: createdQuestions.length,
      });
      logAudit({ req, userId: authResult.userId, action: "import_assessment", entityType: "assessment", entityId: assessment.assessmentId, entityName: assessment.title, details: { questionsCreated: createdQuestions.length } });
    } catch (error: any) {
      console.error("Import assessment error:", error);
      if (error?.message?.includes("unique") || error?.code === "23505") {
        return res.status(409).json({ error: "An assessment or question with this key already exists" });
      }
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.put("/api/cms/assessments/:id", async (req, res) => {
    try {
      const { id } = req.params;
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const assessment = await storage.updateCMSAssessment(id, { ...req.body, updatedBy: authResult.userId });
      if (!assessment) {
        return res.status(404).json({ error: "Assessment not found" });
      }
      logAudit({ req, userId: authResult.userId, action: "update_assessment", entityType: "assessment", entityId: id, entityName: assessment.title, details: req.body });
      res.json(assessment);
    } catch (error) {
      console.error("Update CMS assessment error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.delete("/api/cms/assessments/:id", async (req, res) => {
    try {
      const { id } = req.params;
      // Require admin role to delete
      const authResult = await requireSystemRole(req, res, ['admin']);
      if (!authResult) return;

      const assessment = await storage.getCMSAssessment(id);
      if (!assessment) {
        return res.status(404).json({ error: "Assessment not found" });
      }

      // Check dependencies
      const deps = await storage.getAssessmentDependencies(id);
      if (deps.attemptCount > 0 && assessment.status === "published") {
        return res.status(409).json({
          error: `Cannot delete published assessment: ${deps.attemptCount} attempt(s) have been recorded. Unpublish it first.`,
        });
      }
      
      const deleted = await storage.deleteCMSAssessment(id);
      if (!deleted) {
        return res.status(404).json({ error: "Assessment not found" });
      }
      logAudit({ req, userId: authResult.userId, action: "delete_assessment", entityType: "assessment", entityId: id, entityName: assessment.title, severity: "warning" });
      res.json({ message: "Assessment deleted" });
    } catch (error) {
      console.error("Delete CMS assessment error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/cms/assessments/:id/status", async (req, res) => {
    try {
      const { id } = req.params;
      const { status } = req.body;
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const assessment = await storage.updateCMSAssessment(id, { status, updatedBy: authResult.userId });
      if (!assessment) {
        return res.status(404).json({ error: "Assessment not found" });
      }
      logAudit({ req, userId: authResult.userId, action: "change_status", entityType: "assessment", entityId: id, entityName: assessment.title, details: { status } });
      res.json(assessment);
    } catch (error) {
      console.error("Update CMS assessment status error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // CMS Questions
  app.get("/api/cms/questions", async (req, res) => {
    try {
      const questions = await storage.getCMSQuestions();
      res.json(questions);
    } catch (error) {
      console.error("CMS questions error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/cms/questions", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { questionText, questionKey, questionType, explanation, points, metadata } = req.body;

      if (!questionText || !questionKey || !questionType) {
        return res.status(400).json({ error: "Question text, question key, and question type are required" });
      }

      const question = await storage.createCMSQuestion({
        questionText,
        questionKey,
        questionType,
        explanation,
        points,
        metadata,
      });
      res.status(201).json(question);
    } catch (error) {
      console.error("Create CMS question error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.get("/api/cms/questions/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const question = await storage.getCMSQuestion(id);
      if (!question) {
        return res.status(404).json({ error: "Question not found" });
      }
      res.json(question);
    } catch (error) {
      console.error("CMS question error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.get("/api/cms/questions/:id/options", async (req, res) => {
    try {
      const { id } = req.params;
      const options = await storage.getCMSQuestionOptions(id);
      res.json(options);
    } catch (error) {
      console.error("CMS question options error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/cms/questions/:id/options", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { id } = req.params;
      const { optionText, isCorrect, orderIndex } = req.body;
      const option = await storage.createCMSQuestionOption({
        questionId: id,
        optionText,
        isCorrect: isCorrect || false,
        orderIndex: orderIndex || 0,
      });
      res.status(201).json(option);
    } catch (error) {
      console.error("Create question option error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.delete("/api/cms/questions/:questionId/options/:optionId", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { optionId } = req.params;
      await storage.deleteCMSQuestionOption(optionId);
      res.json({ message: "Option deleted" });
    } catch (error) {
      console.error("Delete question option error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Assessment-Question Links
  app.get("/api/cms/assessments/:assessmentId/questions", async (req, res) => {
    try {
      const { assessmentId } = req.params;
      const questions = await storage.getAssessmentQuestions(assessmentId);
      res.json(questions);
    } catch (error) {
      console.error("Get assessment questions error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/cms/assessments/:assessmentId/questions", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { assessmentId } = req.params;
      const { questionId, orderIndex } = req.body;
      const link = await storage.addQuestionToAssessment({
        assessmentId,
        questionId,
        orderIndex: orderIndex || 0,
      });
      res.status(201).json(link);
    } catch (error) {
      console.error("Add question to assessment error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.delete("/api/cms/assessments/:assessmentId/questions/:questionId", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { assessmentId, questionId } = req.params;
      await storage.removeQuestionFromAssessment(assessmentId, questionId);
      res.json({ message: "Question removed from assessment" });
    } catch (error) {
      console.error("Remove question from assessment error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });
}
