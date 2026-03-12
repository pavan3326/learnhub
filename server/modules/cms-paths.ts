import type { Express, Request, Response } from "express";
import path from "path";
import { storage } from "../storage";
import { and } from "drizzle-orm";
import { requireSystemRole, createNotificationWithEmail } from "../helpers";
import { logAudit } from "../audit";

export function registerCmsPathsRoutes(app: Express) {

  // CMS Path-Assessment Links
  app.get("/api/cms/paths/:pathId/assessments", async (req, res) => {
    try {
      const { pathId } = req.params;
      const linkedAssessments = await storage.getPathAssessments(pathId);
      res.json(linkedAssessments);
    } catch (error) {
      console.error("Get path assessments error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/cms/paths/:pathId/assessments", async (req, res) => {
    try {
      const { pathId } = req.params;
      const { assessmentId, mode, requiredPass, orderIndex } = req.body;
      const link = await storage.addAssessmentToPath({
        pathId,
        assessmentId,
        mode: mode || "required",
        requiredPass: requiredPass || false,
        orderIndex: orderIndex || 0,
      });
      logAudit({ req, userId: req.headers["x-user-id"] as string, action: "link_assessment", entityType: "path", entityId: pathId, details: { assessmentId } });
      res.status(201).json(link);
    } catch (error) {
      console.error("Add assessment to path error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.delete("/api/cms/paths/:pathId/assessments/:assessmentId", async (req, res) => {
    try {
      const { pathId, assessmentId } = req.params;
      await storage.removeAssessmentFromPath(pathId, assessmentId);
      logAudit({ req, userId: req.headers["x-user-id"] as string, action: "unlink_assessment", entityType: "path", entityId: pathId, details: { assessmentId } });
      res.json({ message: "Assessment removed from path" });
    } catch (error) {
      console.error("Remove assessment from path error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // CMS Learning Paths
  app.get("/api/cms/paths", async (req, res) => {
    try {
      const paths = await storage.getCMSLearningPaths();
      res.json(paths);
    } catch (error) {
      console.error("CMS paths error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.get("/api/cms/paths/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const path = await storage.getCMSLearningPath(id);
      if (!path) {
        return res.status(404).json({ error: "Path not found" });
      }
      res.json(path);
    } catch (error) {
      console.error("CMS path detail error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/cms/paths", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { title, pathKey, description, objective } = req.body;

      if (!title || !pathKey) {
        return res.status(400).json({ error: "Title and path key are required" });
      }

      const path = await storage.createCMSLearningPath({
        title,
        pathKey,
        description,
        objective,
        createdBy: authResult.userId,
        updatedBy: authResult.userId,
      });
      logAudit({ req, userId: authResult.userId, action: "create_path", entityType: "path", entityId: path.pathId, entityName: title });
      res.status(201).json(path);
    } catch (error) {
      console.error("Create CMS path error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.put("/api/cms/paths/:id", async (req, res) => {
    try {
      const { id } = req.params;
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const path = await storage.updateCMSLearningPath(id, { ...req.body, updatedBy: authResult.userId });
      if (!path) {
        return res.status(404).json({ error: "Path not found" });
      }
      logAudit({ req, userId: authResult.userId, action: "update_path", entityType: "path", entityId: id, entityName: path.title, details: req.body });
      res.json(path);
    } catch (error) {
      console.error("Update CMS path error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.delete("/api/cms/paths/:id", async (req, res) => {
    try {
      const { id } = req.params;
      // Require admin role to delete paths
      const authResult = await requireSystemRole(req, res, ['admin']);
      if (!authResult) return;

      const path = await storage.getCMSLearningPath(id);
      if (!path) {
        return res.status(404).json({ error: "Path not found" });
      }

      // Check dependencies
      const deps = await storage.getPathDependencies(id);
      if (deps.progressCount > 0 && path.status === "published") {
        return res.status(409).json({
          error: `Cannot delete published path: ${deps.progressCount} learner(s) have progress on this path. Unpublish it first.`,
        });
      }
      
      const deleted = await storage.deleteCMSLearningPath(id);
      if (!deleted) {
        return res.status(404).json({ error: "Path not found" });
      }
      logAudit({ req, userId: authResult.userId, action: "delete_path", entityType: "path", entityId: id, entityName: path.title, severity: "warning" });
      res.json({ message: "Path deleted" });
    } catch (error) {
      console.error("Delete CMS path error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/cms/paths/:id/status", async (req, res) => {
    try {
      const { id } = req.params;
      const { status, notes } = req.body;
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const pathBefore = await storage.getCMSLearningPath(id);
      const previousStatus = pathBefore?.status;

      await storage.updateCMSEntityStatus("path", id, status, authResult.userId, notes);
      const path = await storage.getCMSLearningPath(id);
      logAudit({ req, userId: authResult.userId, action: "change_status", entityType: "path", entityId: id, entityName: path?.title, details: { status, notes } });

      // Notify learners when a learning path is newly published
      if (status === "published" && previousStatus !== "published" && pathBefore) {
        (async () => {
          try {
            const allUsers = await storage.getUsers();
            const learners = allUsers.filter((u: any) => u.isActive !== false);
            for (const learner of learners) {
              await createNotificationWithEmail({
                userId: learner.id,
                type: "new_content",
                title: `New Learning Path: "${pathBefore.title}"`,
                message: pathBefore.description
                  ? `A new learning path "${pathBefore.title}" is now available. ${pathBefore.description}`
                  : `A new learning path "${pathBefore.title}" has been published on LearnHub. Start your journey!`,
                link: `/paths`,
                metadata: { pathId: id, entityType: "path" },
              });
            }
          } catch (err) {
            console.error("New content notification error:", err);
          }
        })();
      }

      res.json(path);
    } catch (error) {
      console.error("Update path status error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.get("/api/cms/paths/:pathId/units", async (req, res) => {
    try {
      const { pathId } = req.params;
      const linkedUnits = await storage.getPathUnits(pathId);
      res.json(linkedUnits);
    } catch (error) {
      console.error("Get path units error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/cms/paths/:pathId/units", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { pathId } = req.params;
      const { unitId, orderIndex, isRequired } = req.body;
      const link = await storage.addUnitToPath({ pathId, unitId, orderIndex: orderIndex || 0, isRequired: isRequired !== false });
      res.status(201).json(link);
    } catch (error) {
      console.error("Add unit to path error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.delete("/api/cms/paths/:pathId/units/:unitId", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { pathId, unitId } = req.params;
      const removed = await storage.removeUnitFromPath(pathId, unitId);
      if (!removed) {
        return res.status(404).json({ error: "Link not found" });
      }
      res.json({ message: "Unit removed from path" });
    } catch (error) {
      console.error("Remove unit from path error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.put("/api/cms/paths/:pathId/units/reorder", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { pathId } = req.params;
      const { unitIds, orders } = req.body;
      const unitOrders = orders || unitIds?.map((id: string, idx: number) => ({ unitId: id, orderIndex: idx }));
      await storage.reorderPathUnits(pathId, unitOrders);
      res.json({ message: "Path units reordered" });
    } catch (error) {
      console.error("Reorder path units error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });
}
