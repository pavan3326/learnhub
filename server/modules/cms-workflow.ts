import type { Express, Request, Response } from "express";
import { storage } from "../storage";
import { and, count } from "drizzle-orm";
import { users } from "@shared/schema";
import { requireAuth, requireSystemRole } from "../helpers";
import { logAudit } from "../audit";

export function registerCmsWorkflowRoutes(app: Express) {

  // =============================================
  // CMS - Audit Trail
  // =============================================
  
  app.get("/api/cms/audit-logs", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;

      const { actorId, entityType, action, severity, fromDate, toDate, limit, offset } = req.query;
      
      const cmsEntityTypes = ["product", "module", "unit", "path", "assessment", "badge", "certification", "questionnaire"];
      const filters = {
        actorId: actorId as string | undefined,
        entityType: entityType as string | undefined,
        entityTypes: entityType ? undefined : cmsEntityTypes,
        action: action as string | undefined,
        severity: severity as string | undefined,
        fromDate: fromDate ? new Date(fromDate as string) : undefined,
        toDate: toDate ? new Date(toDate as string) : undefined,
        limit: limit ? parseInt(limit as string) : 50,
        offset: offset ? parseInt(offset as string) : 0,
      };
      
      const result = await storage.getAuditLogs(filters);
      res.json(result);
    } catch (error) {
      console.error("CMS audit logs error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // CMS Workflow Events (Audit Log)
  app.get("/api/cms/workflow-events", async (req, res) => {
    try {
      const { entityType, entityId } = req.query;
      const events = await storage.getCMSWorkflowEvents(entityType as string, entityId as string);
      res.json(events);
    } catch (error) {
      console.error("CMS workflow events error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // ========================================
  // CMS ROLES & PERMISSIONS
  // ========================================

  // Get all CMS roles with permissions
  app.get("/api/cms/roles", async (req, res) => {
    try {
      const roles = await storage.getCMSRolesWithPermissions();
      res.json(roles);
    } catch (error) {
      console.error("Get CMS roles error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Seed default CMS roles (admin only)
  app.post("/api/cms/roles/seed", async (req, res) => {
    try {
      // Require admin role
      const authResult = await requireSystemRole(req, res, ['admin']);
      if (!authResult) return;
      
      await storage.seedCMSRoles();
      const roles = await storage.getCMSRolesWithPermissions();
      res.json({ message: "CMS roles seeded successfully", roles });
    } catch (error) {
      console.error("Seed CMS roles error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Get users with CMS roles
  app.get("/api/cms/users", async (req, res) => {
    try {
      const cmsUsers = await storage.getCMSUsersWithRoles();
      res.json(cmsUsers);
    } catch (error) {
      console.error("Get CMS users error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Get CMS roles for a specific user
  app.get("/api/cms/users/:userId/roles", async (req, res) => {
    try {
      const roles = await storage.getCMSUserRoles(req.params.userId);
      const permissions = await storage.getUserCMSPermissions(req.params.userId);
      res.json({ roles, permissions });
    } catch (error) {
      console.error("Get user CMS roles error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Assign CMS role to user (requires manage_users permission)
  app.post("/api/cms/users/:userId/roles", async (req, res) => {
    try {
      const actorId = req.headers["x-user-id"] as string;
      if (!actorId) {
        return res.status(401).json({ error: "Authentication required" });
      }
      // Check if actor has manage_users permission
      const permissions = await storage.getUserCMSPermissions(actorId);
      if (!permissions.includes("manage_users")) {
        return res.status(403).json({ error: "Insufficient permissions to manage CMS roles" });
      }
      const { roleId } = req.body;
      if (!roleId || typeof roleId !== "string") {
        return res.status(400).json({ error: "roleId is required and must be a string" });
      }
      const assignment = await storage.assignCMSRole(req.params.userId, roleId, actorId);
      res.status(201).json(assignment);
    } catch (error) {
      console.error("Assign CMS role error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Revoke CMS role from user (requires manage_users permission)
  app.delete("/api/cms/users/:userId/roles/:roleId", async (req, res) => {
    try {
      const actorId = req.headers["x-user-id"] as string;
      if (!actorId) {
        return res.status(401).json({ error: "Authentication required" });
      }
      // Check if actor has manage_users permission
      const permissions = await storage.getUserCMSPermissions(actorId);
      if (!permissions.includes("manage_users")) {
        return res.status(403).json({ error: "Insufficient permissions to manage CMS roles" });
      }
      await storage.revokeCMSRole(req.params.userId, req.params.roleId);
      res.json({ message: "Role revoked successfully" });
    } catch (error) {
      console.error("Revoke CMS role error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Get content assignments (for workflow)
  app.get("/api/cms/assignments", async (req, res) => {
    try {
      const { entityType, entityId } = req.query;
      const assignments = await storage.getCMSContentAssignments(
        entityType as string | undefined, 
        entityId as string | undefined
      );
      res.json(assignments);
    } catch (error) {
      console.error("Get CMS assignments error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Get my assignments
  app.get("/api/cms/my-assignments", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "User ID required" });
      }
      const assignments = await storage.getMyAssignments(userId);
      res.json(assignments);
    } catch (error) {
      console.error("Get my assignments error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Create content assignment (requires authentication)
  app.post("/api/cms/assignments", async (req, res) => {
    try {
      const actorId = req.headers["x-user-id"] as string;
      if (!actorId) {
        return res.status(401).json({ error: "Authentication required" });
      }
      const { entityType, entityId, assigneeId, assignmentType, priority, dueAt, notes } = req.body;
      if (!entityType || !entityId || !assigneeId || !assignmentType) {
        return res.status(400).json({ error: "entityType, entityId, assigneeId, and assignmentType are required" });
      }
      const assignment = await storage.createCMSContentAssignment({
        ...req.body,
        assignedBy: actorId
      });
      res.status(201).json(assignment);
    } catch (error) {
      console.error("Create assignment error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Update assignment status (requires authentication)
  app.patch("/api/cms/assignments/:id", async (req, res) => {
    try {
      const actorId = req.headers["x-user-id"] as string;
      if (!actorId) {
        return res.status(401).json({ error: "Authentication required" });
      }
      const { status, notes } = req.body;
      if (status && !["pending", "in_progress", "completed", "cancelled"].includes(status)) {
        return res.status(400).json({ error: "Invalid status value" });
      }
      const updated = await storage.updateCMSContentAssignment(req.params.id, req.body);
      if (!updated) {
        return res.status(404).json({ error: "Assignment not found" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Update assignment error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Get review comments for entity
  app.get("/api/cms/comments/:entityType/:entityId", async (req, res) => {
    try {
      const comments = await storage.getCMSReviewComments(req.params.entityType, req.params.entityId);
      res.json(comments);
    } catch (error) {
      console.error("Get review comments error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Add review comment (requires add_review_comments permission)
  app.post("/api/cms/comments", async (req, res) => {
    try {
      const actorId = req.headers["x-user-id"] as string;
      if (!actorId) {
        return res.status(401).json({ error: "Authentication required" });
      }
      const permissions = await storage.getUserCMSPermissions(actorId);
      if (!permissions.includes("add_review_comments")) {
        return res.status(403).json({ error: "Insufficient permissions to add comments" });
      }
      const { entityType, entityId, body } = req.body;
      if (!entityType || !entityId || !body) {
        return res.status(400).json({ error: "entityType, entityId, and body are required" });
      }
      const comment = await storage.createCMSReviewComment({
        ...req.body,
        authorId: actorId
      });
      res.status(201).json(comment);
    } catch (error) {
      console.error("Create comment error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Resolve comment (requires resolve_comments permission)
  app.post("/api/cms/comments/:commentId/resolve", async (req, res) => {
    try {
      const actorId = req.headers["x-user-id"] as string;
      if (!actorId) {
        return res.status(401).json({ error: "Authentication required" });
      }
      const permissions = await storage.getUserCMSPermissions(actorId);
      if (!permissions.includes("resolve_comments")) {
        return res.status(403).json({ error: "Insufficient permissions to resolve comments" });
      }
      const resolved = await storage.resolveCMSReviewComment(req.params.commentId, actorId);
      if (!resolved) {
        return res.status(404).json({ error: "Comment not found" });
      }
      res.json(resolved);
    } catch (error) {
      console.error("Resolve comment error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // ========================================
  // CMS REVIEW COMMENTS
  // ========================================

  // Get comments for an entity
  app.get("/api/cms/comments/:entityType/:entityId", async (req, res) => {
    try {
      const { entityType, entityId } = req.params;
      const comments = await storage.getCMSReviewComments(entityType, entityId);
      
      // Enrich with author information
      const enrichedComments = await Promise.all(comments.map(async (comment) => {
        const author = await storage.getUser(comment.authorId);
        return {
          ...comment,
          author: author ? { id: author.id, name: author.name, avatarUrl: author.avatarUrl } : null,
        };
      }));
      
      res.json(enrichedComments);
    } catch (error) {
      console.error("Get comments error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Create a comment
  app.post("/api/cms/comments", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string || "demo-user";
      const { entityType, entityId, blockId, body, severity, parentCommentId } = req.body;
      
      if (!entityType || !entityId || !body) {
        return res.status(400).json({ error: "Missing required fields: entityType, entityId, body" });
      }
      
      const comment = await storage.createCMSReviewComment({
        entityType,
        entityId,
        blockId,
        authorId: userId,
        body,
        severity: severity || "info",
        parentCommentId,
      });
      
      const author = await storage.getUser(userId);
      res.json({
        ...comment,
        author: author ? { id: author.id, name: author.name, avatarUrl: author.avatarUrl } : null,
      });
    } catch (error) {
      console.error("Create comment error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Resolve a comment
  app.patch("/api/cms/comments/:commentId/resolve", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string || "demo-user";
      const resolved = await storage.resolveCMSReviewComment(req.params.commentId, userId);
      if (!resolved) {
        return res.status(404).json({ error: "Comment not found" });
      }
      res.json(resolved);
    } catch (error) {
      console.error("Resolve comment error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Get unresolved comment count for an entity
  app.get("/api/cms/comments/:entityType/:entityId/count", async (req, res) => {
    try {
      const { entityType, entityId } = req.params;
      const comments = await storage.getCMSReviewComments(entityType, entityId);
      const unresolved = comments.filter(c => !c.isResolved).length;
      const total = comments.length;
      res.json({ unresolved, total });
    } catch (error) {
      console.error("Get comment count error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // ========================================
  // CMS CONTENT SCHEDULING
  // ========================================

  // Schedule content for publishing
  app.patch("/api/cms/:entityType/:entityId/schedule", async (req, res) => {
    try {
      const { entityType, entityId } = req.params;
      const { scheduledPublishAt, scheduledUnpublishAt } = req.body;
      
      let updated;
      switch (entityType) {
        case "product":
          updated = await storage.updateCMSProduct(entityId, { 
            scheduledPublishAt: scheduledPublishAt ? new Date(scheduledPublishAt) : null,
            scheduledUnpublishAt: scheduledUnpublishAt ? new Date(scheduledUnpublishAt) : null,
          } as any);
          break;
        case "unit":
          updated = await storage.updateCMSLearningUnit(entityId, { 
            scheduledPublishAt: scheduledPublishAt ? new Date(scheduledPublishAt) : null,
            scheduledUnpublishAt: scheduledUnpublishAt ? new Date(scheduledUnpublishAt) : null,
          } as any);
          break;
        case "path":
          updated = await storage.updateCMSLearningPath(entityId, { 
            scheduledPublishAt: scheduledPublishAt ? new Date(scheduledPublishAt) : null,
            scheduledUnpublishAt: scheduledUnpublishAt ? new Date(scheduledUnpublishAt) : null,
          } as any);
          break;
        default:
          return res.status(400).json({ error: "Invalid entity type" });
      }
      
      res.json(updated);
    } catch (error) {
      console.error("Schedule content error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // =============================================
  // Admin - Product Content Role Management
  // =============================================

  // Get all product content roles
  app.get("/api/admin/content-roles", async (req, res) => {
    const auth = await requireSystemRole(req, res, ['admin']);
    if (!auth) return;
    
    try {
      const roles = await storage.getAllProductContentRoles();
      res.json(roles);
    } catch (error) {
      console.error("Get content roles error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Get content roles for a product
  app.get("/api/admin/products/:productId/content-roles", async (req, res) => {
    const auth = await requireSystemRole(req, res, ['admin']);
    if (!auth) return;
    
    try {
      const roles = await storage.getProductContentRolesForProduct(req.params.productId);
      res.json(roles);
    } catch (error) {
      console.error("Get product content roles error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Add content role
  app.post("/api/admin/content-roles", async (req, res) => {
    const auth = await requireSystemRole(req, res, ['admin']);
    if (!auth) return;
    
    try {
      const { userId, productId, contentRole } = req.body;
      
      if (!userId || !productId || !contentRole) {
        return res.status(400).json({ error: "userId, productId, and contentRole are required" });
      }
      
      const validRoles = ["owner", "approver", "publisher", "author", "editor", "reviewer", "viewer"];
      if (!validRoles.includes(contentRole)) {
        return res.status(400).json({ error: `Invalid content role. Must be one of: ${validRoles.join(", ")}` });
      }
      
      const role = await storage.addProductContentRole({
        userId,
        productId,
        contentRole,
        assignedBy: auth.userId,
      });
      res.status(201).json(role);
    } catch (error: any) {
      console.error("Add content role error:", error);
      res.status(500).json({ error: error.message || "Internal server error" });
    }
  });


  // Update content role
  app.put("/api/admin/content-roles/:id", async (req, res) => {
    const auth = await requireSystemRole(req, res, ['admin']);
    if (!auth) return;
    
    try {
      const role = await storage.updateProductContentRole(req.params.id, req.body);
      if (!role) {
        return res.status(404).json({ error: "Content role not found" });
      }
      res.json(role);
    } catch (error) {
      console.error("Update content role error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Delete content role
  app.delete("/api/admin/content-roles/:id", async (req, res) => {
    const auth = await requireSystemRole(req, res, ['admin']);
    if (!auth) return;
    
    try {
      await storage.removeProductContentRole(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Delete content role error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Content Versioning routes
  app.get("/api/cms/:entityType/:entityId/versions", async (req, res) => {
    try {
      const { entityType, entityId } = req.params;
      const versions = await storage.getContentVersions(entityType, entityId);
      res.json(versions);
    } catch (error) {
      console.error("Versions error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.get("/api/cms/versions/:versionId", async (req, res) => {
    try {
      const version = await storage.getContentVersion(req.params.versionId);
      if (!version) {
        return res.status(404).json({ error: "Version not found" });
      }
      res.json(version);
    } catch (error) {
      console.error("Version error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Restore a content version
  app.post("/api/cms/versions/:versionId/restore", async (req, res) => {
    try {
      const userId = await requireAuth(req, res);
      if (!userId) return;

      const version = await storage.getContentVersion(req.params.versionId);
      if (!version) {
        return res.status(404).json({ error: "Version not found" });
      }

      await storage.restoreContentVersion(req.params.versionId, userId);

      logAudit({ req, userId, action: "restore_version", entityType: version.entityType, entityId: version.entityId, entityName: version.title, details: { restoredVersionNumber: version.versionNumber, versionId: req.params.versionId } });

      res.json({ success: true, message: `Restored to version ${version.versionNumber}` });
    } catch (error) {
      console.error("Restore version error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });
}
