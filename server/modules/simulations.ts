import type { Express, Request, Response } from "express";
import * as fs from "fs";
import { storage } from "../storage";
import { and } from "drizzle-orm";
import { generateSimulationFromScorm } from "../ai-simulation-service";
import { generateTTSAudio, generateSimulationAudio, getTTSFilePath } from "../tts-service";

export function registerSimulationsRoutes(app: Express) {

  // =============================================
  // INTERACTIVE SIMULATIONS (SimStudio)
  // =============================================

  // Admin: Get all simulations
  app.get("/api/simulations", async (req, res) => {
    try {
      const sims = await storage.getSimulations();
      res.json(sims);
    } catch (error) {
      console.error("Get simulations error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Public: Get published simulations only
  app.get("/api/simulations/published", async (req, res) => {
    try {
      const sims = await storage.getPublishedSimulations();
      res.json(sims);
    } catch (error) {
      console.error("Get published simulations error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Get single simulation
  app.get("/api/simulations/:simulationId", async (req, res) => {
    try {
      const { simulationId } = req.params;
      const sim = await storage.getSimulation(simulationId);
      if (!sim) {
        return res.status(404).json({ error: "Simulation not found" });
      }
      res.json(sim);
    } catch (error) {
      console.error("Get simulation error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Get simulation with all steps and hotspots (for player/editor)
  app.get("/api/simulations/:simulationId/full", async (req, res) => {
    try {
      const { simulationId } = req.params;
      const sim = await storage.getSimulationWithSteps(simulationId);
      if (!sim) {
        return res.status(404).json({ error: "Simulation not found" });
      }
      res.json(sim);
    } catch (error) {
      console.error("Get full simulation error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Create simulation (admin/instructor only)
  app.post("/api/simulations", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }
      
      // Check user role
      const user = await storage.getUser(userId);
      if (!user || (user.role !== "admin" && user.role !== "instructor")) {
        return res.status(403).json({ error: "Not authorized to create simulations" });
      }
      
      const sim = await storage.createSimulation({ ...req.body, createdBy: userId });
      res.status(201).json(sim);
    } catch (error) {
      console.error("Create simulation error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Update simulation (admin/instructor only)
  app.put("/api/simulations/:simulationId", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }
      
      const user = await storage.getUser(userId);
      if (!user || (user.role !== "admin" && user.role !== "instructor")) {
        return res.status(403).json({ error: "Not authorized to update simulations" });
      }
      
      const { simulationId } = req.params;
      const sim = await storage.updateSimulation(simulationId, req.body);
      if (!sim) {
        return res.status(404).json({ error: "Simulation not found" });
      }
      res.json(sim);
    } catch (error) {
      console.error("Update simulation error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Delete simulation (admin or creator)
  app.delete("/api/simulations/:simulationId", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }
      
      const user = await storage.getUser(userId);
      if (!user || (user.role !== "admin" && user.role !== "instructor")) {
        return res.status(403).json({ error: "Not authorized" });
      }

      const { simulationId } = req.params;
      // Instructors can only delete their own simulations
      if (user.role === "instructor") {
        const sim = await storage.getSimulation(simulationId);
        if (!sim || sim.createdBy !== userId) {
          return res.status(403).json({ error: "You can only delete simulations you created" });
        }
      }
      await storage.deleteSimulation(simulationId);
      res.status(204).send();
    } catch (error) {
      console.error("Delete simulation error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // --- Simulation Steps ---

  // Get steps for a simulation
  app.get("/api/simulations/:simulationId/steps", async (req, res) => {
    try {
      const { simulationId } = req.params;
      const steps = await storage.getSimulationSteps(simulationId);
      res.json(steps);
    } catch (error) {
      console.error("Get simulation steps error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Create step (admin/instructor only)
  app.post("/api/simulations/:simulationId/steps", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }
      const user = await storage.getUser(userId);
      if (!user || (user.role !== "admin" && user.role !== "instructor")) {
        return res.status(403).json({ error: "Not authorized" });
      }
      
      const { simulationId } = req.params;
      const step = await storage.createSimulationStep({ ...req.body, simulationId });
      res.status(201).json(step);
    } catch (error) {
      console.error("Create step error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Update step (admin/instructor only)
  app.put("/api/simulation-steps/:stepId", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) return res.status(401).json({ error: "User not authenticated" });
      const user = await storage.getUser(userId);
      if (!user || (user.role !== "admin" && user.role !== "instructor")) {
        return res.status(403).json({ error: "Not authorized" });
      }
      
      const { stepId } = req.params;
      const step = await storage.updateSimulationStep(stepId, req.body);
      if (!step) {
        return res.status(404).json({ error: "Step not found" });
      }
      res.json(step);
    } catch (error) {
      console.error("Update step error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Delete step (admin/instructor only)
  app.delete("/api/simulation-steps/:stepId", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) return res.status(401).json({ error: "User not authenticated" });
      const user = await storage.getUser(userId);
      if (!user || (user.role !== "admin" && user.role !== "instructor")) {
        return res.status(403).json({ error: "Not authorized" });
      }
      
      const { stepId } = req.params;
      await storage.deleteSimulationStep(stepId);
      res.status(204).send();
    } catch (error) {
      console.error("Delete step error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Reorder steps (admin/instructor only)
  app.post("/api/simulations/:simulationId/reorder-steps", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) return res.status(401).json({ error: "User not authenticated" });
      const user = await storage.getUser(userId);
      if (!user || (user.role !== "admin" && user.role !== "instructor")) {
        return res.status(403).json({ error: "Not authorized" });
      }
      
      const { simulationId } = req.params;
      const { stepIds } = req.body;
      await storage.reorderSimulationSteps(simulationId, stepIds);
      res.json({ success: true });
    } catch (error) {
      console.error("Reorder steps error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // --- Hotspots ---

  // Get hotspots for a step
  app.get("/api/simulation-steps/:stepId/hotspots", async (req, res) => {
    try {
      const { stepId } = req.params;
      const hotspots = await storage.getStepHotspots(stepId);
      res.json(hotspots);
    } catch (error) {
      console.error("Get hotspots error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Create hotspot (admin/instructor only)
  app.post("/api/simulation-steps/:stepId/hotspots", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) return res.status(401).json({ error: "User not authenticated" });
      const user = await storage.getUser(userId);
      if (!user || (user.role !== "admin" && user.role !== "instructor")) {
        return res.status(403).json({ error: "Not authorized" });
      }
      
      const { stepId } = req.params;
      const hotspot = await storage.createHotspot({ ...req.body, stepId });
      res.status(201).json(hotspot);
    } catch (error) {
      console.error("Create hotspot error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Update hotspot (admin/instructor only)
  app.put("/api/simulation-hotspots/:hotspotId", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) return res.status(401).json({ error: "User not authenticated" });
      const user = await storage.getUser(userId);
      if (!user || (user.role !== "admin" && user.role !== "instructor")) {
        return res.status(403).json({ error: "Not authorized" });
      }
      
      const { hotspotId } = req.params;
      const hotspot = await storage.updateHotspot(hotspotId, req.body);
      if (!hotspot) {
        return res.status(404).json({ error: "Hotspot not found" });
      }
      res.json(hotspot);
    } catch (error) {
      console.error("Update hotspot error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Delete hotspot (admin/instructor only)
  app.delete("/api/simulation-hotspots/:hotspotId", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) return res.status(401).json({ error: "User not authenticated" });
      const user = await storage.getUser(userId);
      if (!user || (user.role !== "admin" && user.role !== "instructor")) {
        return res.status(403).json({ error: "Not authorized" });
      }
      
      const { hotspotId } = req.params;
      await storage.deleteHotspot(hotspotId);
      res.status(204).send();
    } catch (error) {
      console.error("Delete hotspot error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Generate simulation from SCORM package using AI
  app.post("/api/simulations/generate-from-scorm", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) return res.status(401).json({ error: "User not authenticated" });
      const user = await storage.getUser(userId);
      if (!user || (user.role !== "admin" && user.role !== "instructor")) {
        return res.status(403).json({ error: "Not authorized" });
      }

      const { packageId, selectedImages } = req.body;
      if (!packageId || !selectedImages || !Array.isArray(selectedImages) || selectedImages.length === 0) {
        return res.status(400).json({ error: "packageId and selectedImages are required" });
      }

      const result = await generateSimulationFromScorm(packageId, selectedImages, userId);
      res.status(201).json(result);
    } catch (error: any) {
      console.error("Generate simulation from SCORM error:", error?.message || error);
      const msg = error?.message || "Failed to generate simulation";
      const status = msg.includes("OPENAI_API_KEY") ? 503 : msg.includes("not found") ? 404 : 500;
      res.status(status).json({ error: msg });
    }
  });


  // --- TTS Voice-Over Audio ---

  // Serve generated TTS audio files
  app.get("/api/tts/audio/:filename", (req, res) => {
    const filePath = getTTSFilePath(req.params.filename);
    if (!filePath) return res.status(404).json({ error: "Audio file not found" });
    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Cache-Control", "public, max-age=31536000");
    fs.createReadStream(filePath).pipe(res);
  });


  // Generate TTS audio for a single text
  app.post("/api/tts/generate", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) return res.status(401).json({ error: "Not authenticated" });
      const user = await storage.getUser(userId);
      if (!user || (user.role !== "admin" && user.role !== "instructor")) {
        return res.status(403).json({ error: "Not authorized" });
      }

      const { text, voice } = req.body;
      if (!text || typeof text !== "string" || text.trim().length === 0) {
        return res.status(400).json({ error: "Text is required" });
      }

      const audioUrl = await generateTTSAudio(text.trim(), voice || "nova");
      res.json({ audioUrl });
    } catch (error: any) {
      console.error("TTS generation error:", error?.message || error);
      res.status(500).json({ error: error?.message || "Failed to generate audio" });
    }
  });


  // Generate TTS audio for all voice-over text in a simulation
  app.post("/api/simulations/:simulationId/generate-audio", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) return res.status(401).json({ error: "Not authenticated" });
      const user = await storage.getUser(userId);
      if (!user || (user.role !== "admin" && user.role !== "instructor")) {
        return res.status(403).json({ error: "Not authorized" });
      }

      const { simulationId } = req.params;
      const { voice } = req.body;
      const sim = await storage.getSimulationWithSteps(simulationId);
      if (!sim) return res.status(404).json({ error: "Simulation not found" });

      const { stepAudioUrls, hotspotAudioUrls } = await generateSimulationAudio(
        sim.steps,
        voice || "nova"
      );

      // Update steps with audio URLs
      for (const [stepId, audioUrl] of Object.entries(stepAudioUrls)) {
        await storage.updateSimulationStep(stepId, { voiceOverUrl: audioUrl });
      }

      // Update hotspots with audio URLs
      for (const [hotspotId, audioUrl] of Object.entries(hotspotAudioUrls)) {
        await storage.updateHotspot(hotspotId, { voiceOverUrl: audioUrl });
      }

      res.json({
        stepsGenerated: Object.keys(stepAudioUrls).length,
        hotspotsGenerated: Object.keys(hotspotAudioUrls).length,
        stepAudioUrls,
        hotspotAudioUrls,
      });
    } catch (error: any) {
      console.error("Simulation audio generation error:", error?.message || error);
      res.status(500).json({ error: error?.message || "Failed to generate audio" });
    }
  });


  // --- Learner Attempts ---

  // Get user's attempts for a simulation
  app.get("/api/simulations/:simulationId/my-attempts", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }
      const { simulationId } = req.params;
      const attempts = await storage.getUserSimulationAttempts(userId, simulationId);
      res.json(attempts);
    } catch (error) {
      console.error("Get my attempts error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Start a new attempt
  app.post("/api/simulations/:simulationId/start", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }
      const { simulationId } = req.params;
      
      // Get simulation to find total steps
      const sim = await storage.getSimulationWithSteps(simulationId);
      if (!sim) {
        return res.status(404).json({ error: "Simulation not found" });
      }
      
      // Calculate max score
      const maxScore = sim.steps.reduce((sum, step) => sum + (step.pointsValue || 10), 0);
      
      const attempt = await storage.createSimulationAttempt({
        simulationId,
        userId,
        status: "in_progress",
        stepsTotal: sim.totalSteps,
        maxScore,
        currentStepId: sim.steps[0]?.stepId,
      });
      
      res.status(201).json({ attempt, simulation: sim });
    } catch (error) {
      console.error("Start simulation error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Submit step result
  app.post("/api/simulation-attempts/:attemptId/submit-step", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }
      const { attemptId } = req.params;
      const { stepId, hotspotId, clickX, clickY, inputValue, isCorrect, hintUsed, timeSpentSeconds, attemptsOnStep } = req.body;
      
      // Verify attempt ownership and status
      const attempt = await storage.getSimulationAttempt(attemptId);
      if (!attempt) {
        return res.status(404).json({ error: "Attempt not found" });
      }
      if (attempt.userId !== userId) {
        return res.status(403).json({ error: "Not authorized to update this attempt" });
      }
      if (attempt.status === "completed") {
        return res.status(400).json({ error: "Cannot modify a completed attempt" });
      }
      
      // Verify step belongs to the simulation
      const step = await storage.getSimulationStep(stepId);
      if (!step || step.simulationId !== attempt.simulationId) {
        return res.status(400).json({ error: "Invalid step for this simulation" });
      }
      const pointsEarned = isCorrect ? (step?.pointsValue || 10) : 0;
      
      // Create step result
      const result = await storage.createStepResult({
        attemptId,
        stepId,
        hotspotId,
        isCorrect,
        clickX,
        clickY,
        inputValue,
        hintUsed,
        timeSpentSeconds,
        attemptsOnStep,
        pointsEarned,
      });
      
      // Update attempt progress (attempt already verified above)
      const newScore = (attempt.score || 0) + pointsEarned;
      const newStepsCompleted = (attempt.stepsCompleted || 0) + (isCorrect ? 1 : 0);
      const newIncorrectClicks = (attempt.incorrectClicks || 0) + (isCorrect ? 0 : 1);
      const newHintsUsed = (attempt.hintsUsed || 0) + (hintUsed ? 1 : 0);
      const newTotalTime = (attempt.totalTimeSeconds || 0) + (timeSpentSeconds || 0);
      
      await storage.updateSimulationAttempt(attemptId, {
        score: newScore,
        stepsCompleted: newStepsCompleted,
        incorrectClicks: newIncorrectClicks,
        hintsUsed: newHintsUsed,
        totalTimeSeconds: newTotalTime,
      });
      
      res.json(result);
    } catch (error) {
      console.error("Submit step error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Complete attempt
  app.post("/api/simulation-attempts/:attemptId/complete", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }
      const { attemptId } = req.params;
      
      const attempt = await storage.getSimulationAttempt(attemptId);
      if (!attempt) {
        return res.status(404).json({ error: "Attempt not found" });
      }
      if (attempt.userId !== userId) {
        return res.status(403).json({ error: "Not authorized to complete this attempt" });
      }
      if (attempt.status === "completed") {
        return res.status(400).json({ error: "Attempt already completed" });
      }
      
      // Calculate final score
      const percentageScore = attempt.maxScore ? Math.round(((attempt.score || 0) / attempt.maxScore) * 100) : 0;
      
      // Get simulation to check passing score
      const sim = await storage.getSimulation(attempt.simulationId);
      const passed = percentageScore >= (sim?.passingScore || 80);
      
      const updatedAttempt = await storage.updateSimulationAttempt(attemptId, {
        status: "completed",
        percentageScore,
        passed,
        completedAt: new Date(),
      });
      
      // Award points if passed
      if (passed && sim?.pointsReward) {
        try {
          const currentPoints = await storage.getUserPoints(userId);
          if (currentPoints) {
            await storage.updateUserPoints(userId, {
              totalPoints: (currentPoints.totalPoints || 0) + sim.pointsReward,
            });
          }
        } catch (e) {
          // Points table may not exist
        }
      }
      
      res.json(updatedAttempt);
    } catch (error) {
      console.error("Complete attempt error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // --- Analytics (instructor/admin only) ---

  // Get simulation analytics (for instructor/admin)
  app.get("/api/simulations/:simulationId/analytics", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) return res.status(401).json({ error: "User not authenticated" });
      const user = await storage.getUser(userId);
      if (!user || (user.role !== "admin" && user.role !== "instructor")) {
        return res.status(403).json({ error: "Not authorized to view analytics" });
      }
      
      const { simulationId } = req.params;
      const analytics = await storage.getSimulationAnalytics(simulationId);
      res.json(analytics);
    } catch (error) {
      console.error("Get simulation analytics error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Get step click heatmap (for instructor/admin)
  app.get("/api/simulation-steps/:stepId/heatmap", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) return res.status(401).json({ error: "User not authenticated" });
      const user = await storage.getUser(userId);
      if (!user || (user.role !== "admin" && user.role !== "instructor")) {
        return res.status(403).json({ error: "Not authorized to view heatmap" });
      }
      
      const { stepId } = req.params;
      const heatmap = await storage.getStepClickHeatmap(stepId);
      res.json(heatmap);
    } catch (error) {
      console.error("Get step heatmap error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // --- Linking simulations to lessons/units ---

  app.post("/api/simulations/:simulationId/link", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) return res.status(401).json({ error: "User not authenticated" });
      const user = await storage.getUser(userId);
      if (!user || (user.role !== "admin" && user.role !== "instructor")) {
        return res.status(403).json({ error: "Not authorized" });
      }
      
      const { simulationId } = req.params;
      const { unitId, lessonId, isMandatory, isAssessment, orderIndex } = req.body;
      const link = await storage.linkSimulationToUnit({ 
        simulationId, 
        unitId, 
        lessonId, 
        isMandatory, 
        isAssessment,
        orderIndex 
      });
      res.status(201).json(link);
    } catch (error) {
      console.error("Link simulation error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.get("/api/lessons/:lessonId/simulations", async (req, res) => {
    try {
      const { lessonId } = req.params;
      const sims = await storage.getLessonSimulations(lessonId);
      res.json(sims);
    } catch (error) {
      console.error("Get lesson simulations error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.get("/api/units/:unitId/simulations", async (req, res) => {
    try {
      const { unitId } = req.params;
      // Validate UUID format - return empty array for invalid UUIDs
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(unitId)) {
        return res.json([]);
      }
      const sims = await storage.getUnitSimulationsWithLinks(unitId);
      res.json(sims);
    } catch (error) {
      console.error("Get unit simulations error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Unlink simulation from unit
  app.delete("/api/simulation-unit-links/:linkId", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) return res.status(401).json({ error: "User not authenticated" });
      const user = await storage.getUser(userId);
      if (!user || (user.role !== "admin" && user.role !== "instructor")) {
        return res.status(403).json({ error: "Not authorized" });
      }
      
      const { linkId } = req.params;
      await storage.unlinkSimulation(linkId);
      res.json({ success: true });
    } catch (error) {
      console.error("Unlink simulation error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Update simulation-unit link
  app.patch("/api/simulation-unit-links/:linkId", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) return res.status(401).json({ error: "User not authenticated" });
      const user = await storage.getUser(userId);
      if (!user || (user.role !== "admin" && user.role !== "instructor")) {
        return res.status(403).json({ error: "Not authorized" });
      }
      
      const { linkId } = req.params;
      const updates = req.body;
      const link = await storage.updateSimulationLink(linkId, updates);
      res.json(link);
    } catch (error) {
      console.error("Update simulation link error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Get simulation links for a specific simulation
  app.get("/api/simulations/:simulationId/links", async (req, res) => {
    try {
      const { simulationId } = req.params;
      const links = await storage.getSimulationLinks(simulationId);
      res.json(links);
    } catch (error) {
      console.error("Get simulation links error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Get unit simulation progress for current user
  app.get("/api/units/:unitId/simulation-progress", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) return res.status(401).json({ error: "User not authenticated" });
      
      const { unitId } = req.params;
      // Validate UUID format
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(unitId)) {
        return res.json({ simulations: [], progress: {} });
      }
      const progress = await storage.getUnitSimulationProgress(userId, unitId);
      res.json(progress);
    } catch (error) {
      console.error("Get unit simulation progress error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Check if user can complete unit (all mandatory simulations passed)
  app.get("/api/units/:unitId/can-complete", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) return res.status(401).json({ error: "User not authenticated" });
      
      const { unitId } = req.params;
      // Validate UUID format - return true for invalid UUIDs (no simulations to check)
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(unitId)) {
        return res.json({ canComplete: true });
      }
      const canComplete = await storage.hasCompletedMandatorySimulations(userId, unitId);
      res.json({ canComplete });
    } catch (error) {
      console.error("Check unit completion error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });
}
