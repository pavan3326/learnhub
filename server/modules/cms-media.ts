import type { Express, Request, Response } from "express";
import { storage } from "../storage";
import { and } from "drizzle-orm";
import { scormPackages } from "@shared/schema";

export function registerCmsMediaRoutes(app: Express) {

  // ========================================
  // CMS ASSETS (MEDIA LIBRARY)
  // ========================================

  // Get assets
  app.get("/api/cms/assets", async (req, res) => {
    try {
      const { category, folderId } = req.query;
      const assets = await storage.getCMSAssets(
        category as string | undefined,
        folderId as string | undefined,
        !folderId // showRootOnly when no folderId provided
      );
      res.json(assets);
    } catch (error) {
      console.error("Get CMS assets error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Get single asset
  app.get("/api/cms/assets/:id", async (req, res) => {
    try {
      const asset = await storage.getCMSAsset(req.params.id);
      if (!asset) {
        return res.status(404).json({ error: "Asset not found" });
      }
      res.json(asset);
    } catch (error) {
      console.error("Get CMS asset error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Create asset metadata (requires manage_assets permission or admin/author system role)
  app.post("/api/cms/assets", async (req, res) => {
    try {
      const actorId = req.headers["x-user-id"] as string;
      if (!actorId) {
        return res.status(401).json({ error: "Authentication required" });
      }
      // Check CMS permissions
      const permissions = await storage.getUserCMSPermissions(actorId);
      // Also check system roles - admins, bu_admins, and authors can manage assets
      const systemRoles = await storage.getUserSystemRoles(actorId);
      const hasAssetAccess = permissions.includes("manage_assets") || 
        systemRoles.some(r => ["admin", "bu_admin", "author"].includes(r));
      if (!hasAssetAccess) {
        return res.status(403).json({ error: "Insufficient permissions to manage assets" });
      }
      const { url, mimeType, fileType, sizeBytes } = req.body;
      // Accept either mimeType or fileType (frontend uses fileType)
      const resolvedMimeType = mimeType || fileType;
      if (!url || !resolvedMimeType) {
        return res.status(400).json({ error: "url and mimeType (or fileType) are required" });
      }
      
      // Normalize proxy upload URLs to object paths (handles both absolute and relative)
      let normalizedUrl = url;
      const proxyIdx = normalizedUrl?.indexOf("/api/local-upload/");
      if (proxyIdx !== undefined && proxyIdx !== -1) {
        const objectId = normalizedUrl.slice(proxyIdx + "/api/local-upload/".length);
        normalizedUrl = `/objects/uploads/${objectId}`;
      }
      
      const asset = await storage.createCMSAsset({
        ...req.body,
        url: normalizedUrl,
        fileType: resolvedMimeType,
        uploadedBy: actorId
      });
      res.status(201).json(asset);
    } catch (error) {
      console.error("Create CMS asset error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Update asset metadata (requires manage_assets permission or admin/author system role)
  app.patch("/api/cms/assets/:id", async (req, res) => {
    try {
      const actorId = req.headers["x-user-id"] as string;
      if (!actorId) {
        return res.status(401).json({ error: "Authentication required" });
      }
      const permissions = await storage.getUserCMSPermissions(actorId);
      const systemRoles = await storage.getUserSystemRoles(actorId);
      const hasAssetAccess = permissions.includes("manage_assets") || 
        systemRoles.some(r => ["admin", "bu_admin", "author"].includes(r));
      if (!hasAssetAccess) {
        return res.status(403).json({ error: "Insufficient permissions to manage assets" });
      }
      const updated = await storage.updateCMSAsset(req.params.id, req.body);
      if (!updated) {
        return res.status(404).json({ error: "Asset not found" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Update CMS asset error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Get asset usage (where it's referenced)
  app.get("/api/cms/assets/:id/usage", async (req, res) => {
    try {
      const asset = await storage.getCMSAsset(req.params.id);
      if (!asset) return res.status(404).json({ error: "Asset not found" });
      const usage = await storage.getAssetUsage(req.params.id);
      const totalReferences = usage.unitBlocks.length + usage.products.length + usage.badges.length + usage.certifications.length + usage.scormPackages.length;
      res.json({ ...usage, totalReferences });
    } catch (error) {
      console.error("Get asset usage error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Delete asset (requires manage_assets permission or admin/author system role)
  app.delete("/api/cms/assets/:id", async (req, res) => {
    try {
      const actorId = req.headers["x-user-id"] as string;
      if (!actorId) {
        return res.status(401).json({ error: "Authentication required" });
      }
      const permissions = await storage.getUserCMSPermissions(actorId);
      const systemRoles = await storage.getUserSystemRoles(actorId);
      const hasAssetAccess = permissions.includes("manage_assets") || 
        systemRoles.some(r => ["admin", "bu_admin", "author"].includes(r));
      if (!hasAssetAccess) {
        return res.status(403).json({ error: "Insufficient permissions to manage assets" });
      }
      // Check usage before deleting — warn if asset is linked to content
      const force = req.query.force === "true";
      if (!force) {
        const usage = await storage.getAssetUsage(req.params.id);
        const totalReferences = usage.unitBlocks.length + usage.products.length + usage.badges.length + usage.certifications.length + usage.scormPackages.length;
        if (totalReferences > 0) {
          return res.status(409).json({
            error: "Asset is in use",
            message: `This asset is referenced by ${totalReferences} item(s). Deleting it will break those references.`,
            usage,
            totalReferences,
          });
        }
      }
      await storage.deleteCMSAsset(req.params.id);
      res.json({ message: "Asset deleted successfully" });
    } catch (error) {
      console.error("Delete CMS asset error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Get asset folders (with asset counts)
  app.get("/api/cms/asset-folders", async (req, res) => {
    try {
      const { parentId } = req.query;
      const folders = await storage.getCMSAssetFolders(parentId as string | undefined);
      const folderIds = folders.map(f => f.folderId);
      const counts = await storage.getCMSAssetFolderCounts(folderIds);
      const foldersWithCounts = folders.map(f => ({
        ...f,
        assetCount: counts[f.folderId] || 0,
      }));
      res.json(foldersWithCounts);
    } catch (error) {
      console.error("Get asset folders error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Create asset folder (requires manage_assets permission or admin/author system role)
  app.post("/api/cms/asset-folders", async (req, res) => {
    try {
      const actorId = req.headers["x-user-id"] as string;
      if (!actorId) {
        return res.status(401).json({ error: "Authentication required" });
      }
      const permissions = await storage.getUserCMSPermissions(actorId);
      const systemRoles = await storage.getUserSystemRoles(actorId);
      const hasAssetAccess = permissions.includes("manage_assets") || 
        systemRoles.some(r => ["admin", "bu_admin", "author"].includes(r));
      if (!hasAssetAccess) {
        return res.status(403).json({ error: "Insufficient permissions to manage assets" });
      }
      const { name, path } = req.body;
      if (!name || !path) {
        return res.status(400).json({ error: "name and path are required" });
      }
      const folder = await storage.createCMSAssetFolder({
        ...req.body,
        createdBy: actorId
      });
      res.status(201).json(folder);
    } catch (error) {
      console.error("Create asset folder error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Update asset folder (rename or move)
  app.patch("/api/cms/asset-folders/:id", async (req, res) => {
    try {
      const actorId = req.headers["x-user-id"] as string;
      if (!actorId) {
        return res.status(401).json({ error: "Authentication required" });
      }
      const permissions = await storage.getUserCMSPermissions(actorId);
      const systemRoles = await storage.getUserSystemRoles(actorId);
      const hasAssetAccess = permissions.includes("manage_assets") || 
        systemRoles.some(r => ["admin", "bu_admin", "author"].includes(r));
      if (!hasAssetAccess) {
        return res.status(403).json({ error: "Insufficient permissions to manage assets" });
      }
      const { name, parentFolderId } = req.body;
      if (!name && parentFolderId === undefined) {
        return res.status(400).json({ error: "name or parentFolderId is required" });
      }
      // Prevent moving a folder into itself
      if (parentFolderId === req.params.id) {
        return res.status(400).json({ error: "Cannot move a folder into itself" });
      }
      const updateData: Record<string, any> = {};
      if (name) updateData.name = name;
      if (parentFolderId !== undefined) {
        updateData.parentFolderId = parentFolderId;
        // Update path based on new parent
        if (parentFolderId) {
          const parentFolder = await storage.getCMSAssetFolder(parentFolderId);
          if (parentFolder) {
            const folderName = name || (await storage.getCMSAssetFolder(req.params.id))?.name || "folder";
            updateData.path = parentFolder.path === "/" ? `/${folderName}` : `${parentFolder.path}/${folderName}`;
          }
        } else {
          const folderName = name || (await storage.getCMSAssetFolder(req.params.id))?.name || "folder";
          updateData.path = `/${folderName}`;
        }
      }
      const updated = await storage.updateCMSAssetFolder(req.params.id, updateData);
      if (!updated) {
        return res.status(404).json({ error: "Folder not found" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Update asset folder error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Delete asset folder (moves contents to root)
  app.delete("/api/cms/asset-folders/:id", async (req, res) => {
    try {
      const actorId = req.headers["x-user-id"] as string;
      if (!actorId) {
        return res.status(401).json({ error: "Authentication required" });
      }
      const permissions = await storage.getUserCMSPermissions(actorId);
      const systemRoles = await storage.getUserSystemRoles(actorId);
      const hasAssetAccess = permissions.includes("manage_assets") || 
        systemRoles.some(r => ["admin", "bu_admin", "author"].includes(r));
      if (!hasAssetAccess) {
        return res.status(403).json({ error: "Insufficient permissions to manage assets" });
      }
      const folder = await storage.getCMSAssetFolder(req.params.id);
      if (!folder) {
        return res.status(404).json({ error: "Folder not found" });
      }
      await storage.deleteCMSAssetFolder(req.params.id);
      res.json({ message: "Folder deleted successfully" });
    } catch (error) {
      console.error("Delete asset folder error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Get all folders (flat list for move-to-folder picker)
  app.get("/api/cms/asset-folders/all", async (req, res) => {
    try {
      const folders = await storage.getAllCMSAssetFolders();
      res.json(folders);
    } catch (error) {
      console.error("Get all asset folders error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });
}
