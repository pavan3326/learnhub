import type { Express, Request, Response } from "express";
import path from "path";
import * as fs from "fs";
import { storage } from "../storage";
import { db } from "../db";
import { eq, and, desc } from "drizzle-orm";
import { scormPackages, cmsAssets, cmsLearningUnits } from "@shared/schema";
import { requireAuth, awardXP, checkAndUpdateModuleProductCompletion } from "../helpers";
import { logActivity } from "../audit";
import { extractScormPackage, getScormContentPath, getScormFileMimeType } from "../scorm-processor";

async function getUnitTitle(unitId: string): Promise<string> {
  const rows = await db.select({ title: cmsLearningUnits.title }).from(cmsLearningUnits).where(eq(cmsLearningUnits.unitId, unitId)).limit(1);
  return rows[0]?.title || unitId;
}
import { getScormSlides } from "../ai-simulation-service";

export function registerScormRoutes(app: Express) {

  // --- AI SCORM-to-Simulation Generation ---

  // List all ready SCORM packages + unprocessed SCORM assets from media library
  app.get("/api/scorm-packages", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) return res.status(401).json({ error: "User not authenticated" });
      const user = await storage.getUser(userId);
      if (!user || (user.role !== "admin" && user.role !== "instructor")) {
        return res.status(403).json({ error: "Not authorized" });
      }

      // Get processed SCORM packages
      const packages = await db.select().from(scormPackages)
        .where(eq(scormPackages.status, "ready"))
        .orderBy(desc(scormPackages.createdAt));

      // Get SCORM assets from media library that haven't been processed yet
      const processedAssetIds = packages.map(p => p.assetId).filter(Boolean);
      const scormAssetsQuery = db.select().from(cmsAssets)
        .where(eq(cmsAssets.category, "scorm"))
        .orderBy(desc(cmsAssets.createdAt));
      const scormAssets = await scormAssetsQuery;

      // Filter out assets that already have a processed package
      const unprocessedAssets = scormAssets.filter(
        a => !processedAssetIds.includes(a.assetId)
      ).map(a => ({
        packageId: `asset:${a.assetId}`,
        assetId: a.assetId,
        title: a.name || a.originalFilename || "Untitled SCORM",
        description: null,
        scormVersion: null,
        totalSlides: null,
        status: "unprocessed" as const,
        createdAt: a.createdAt,
        _isAsset: true,
      }));

      res.json([...packages, ...unprocessedAssets]);
    } catch (error) {
      console.error("List SCORM packages error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Get available slides/images from a SCORM package (auto-processes if given an assetId)
  app.get("/api/scorm-packages/:packageId/slides", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) return res.status(401).json({ error: "User not authenticated" });
      const user = await storage.getUser(userId);
      if (!user || (user.role !== "admin" && user.role !== "instructor")) {
        return res.status(403).json({ error: "Not authorized" });
      }

      let { packageId } = req.params;

      // If packageId starts with "asset:", it's an unprocessed media library asset
      if (packageId.startsWith("asset:")) {
        const assetId = packageId.slice(6);
        // Check if already processed
        const existing = await storage.getScormPackageByAssetId(assetId);
        if (existing && existing.status === "ready") {
          packageId = existing.packageId;
        } else {
          // Auto-process the SCORM asset
          const asset = await storage.getCMSAsset(assetId);
          if (!asset) return res.status(404).json({ error: "Asset not found" });

          let zipBuffer: Buffer;
          const assetUrl = asset.url;
          if (assetUrl.startsWith("/objects/")) {
            const internalUrl = `http://127.0.0.1:${process.env.PORT || 5000}${assetUrl}`;
            const response = await fetch(internalUrl);
            if (!response.ok) return res.status(502).json({ error: "Failed to read SCORM package" });
            zipBuffer = Buffer.from(await response.arrayBuffer());
          } else if (assetUrl.startsWith("/storage/") || assetUrl.startsWith("./storage/")) {
            const localPath = assetUrl.startsWith("/storage/")
              ? path.join("./storage", assetUrl.slice("/storage/".length))
              : assetUrl;
            if (!fs.existsSync(localPath)) return res.status(404).json({ error: "Asset file not found on disk" });
            zipBuffer = fs.readFileSync(localPath);
          } else if (assetUrl.startsWith("http")) {
            const response = await fetch(assetUrl);
            if (!response.ok) return res.status(502).json({ error: "Failed to download SCORM package" });
            zipBuffer = Buffer.from(await response.arrayBuffer());
          } else {
            return res.status(400).json({ error: "Unsupported asset storage type" });
          }

          const { extractedPath, manifest } = await extractScormPackage(zipBuffer);
          const scormData = {
            title: manifest.title,
            description: manifest.description,
            scormVersion: manifest.scormVersion,
            launchUrl: manifest.launchUrl,
            extractedPath,
            manifestData: manifest as any,
            status: "ready" as const,
            processedBy: userId,
          };
          if (existing) {
            await storage.updateScormPackage(existing.packageId, { ...scormData, errorMessage: null });
            packageId = existing.packageId;
          } else {
            const pkg = await storage.createScormPackage({ assetId, ...scormData });
            packageId = pkg.packageId;
          }
        }
      }

      const slides = await getScormSlides(packageId);
      // Include the resolved packageId so the client can use it for generation
      res.json({ ...slides, packageId });
    } catch (error: any) {
      console.error("Get SCORM slides error:", error);
      res.status(500).json({ error: error.message || "Internal server error" });
    }
  });


  // ==================== SCORM ROUTES ====================

  // Process a SCORM zip asset: extract, parse manifest, store metadata
  app.post("/api/cms/scorm/process/:assetId", async (req, res) => {
    try {
      const actorId = req.headers["x-user-id"] as string;
      if (!actorId) {
        return res.status(401).json({ error: "Authentication required" });
      }

      // Check permissions
      const permissions = await storage.getUserCMSPermissions(actorId);
      const systemRoles = await storage.getUserSystemRoles(actorId);
      const hasAccess = permissions.includes("manage_assets") ||
        systemRoles.some(r => ["admin", "bu_admin", "author"].includes(r));
      if (!hasAccess) {
        return res.status(403).json({ error: "Insufficient permissions" });
      }

      const { assetId } = req.params;

      // Check if already processed
      const existing = await storage.getScormPackageByAssetId(assetId);
      if (existing && existing.status === "ready") {
        return res.json(existing);
      }

      // Get the asset
      const asset = await storage.getCMSAsset(assetId);
      if (!asset) {
        return res.status(404).json({ error: "Asset not found" });
      }

      // Download the zip file
      let zipBuffer: Buffer;
      const assetUrl = asset.url;

      if (assetUrl.startsWith("/objects/")) {
        // Object storage path — read via internal request to serve route
        // Build a full URL to our own server to reuse the object serving logic
        const internalUrl = `http://127.0.0.1:${process.env.PORT || 5000}${assetUrl}`;
        const response = await fetch(internalUrl);
        if (!response.ok) {
          return res.status(502).json({ error: "Failed to read SCORM package from object storage" });
        }
        const arrayBuffer = await response.arrayBuffer();
        zipBuffer = Buffer.from(arrayBuffer);
      } else if (assetUrl.startsWith("/storage/") || assetUrl.startsWith("./storage/")) {
        // Local file
        const localPath = assetUrl.startsWith("/storage/")
          ? path.join("./storage", assetUrl.slice("/storage/".length))
          : assetUrl;
        if (!fs.existsSync(localPath)) {
          return res.status(404).json({ error: "Asset file not found on disk" });
        }
        zipBuffer = fs.readFileSync(localPath);
      } else if (assetUrl.startsWith("http")) {
        // Remote URL - fetch it
        const response = await fetch(assetUrl);
        if (!response.ok) {
          return res.status(502).json({ error: "Failed to download SCORM package" });
        }
        const arrayBuffer = await response.arrayBuffer();
        zipBuffer = Buffer.from(arrayBuffer);
      } else {
        return res.status(400).json({ error: "Unsupported asset URL format" });
      }

      // Create initial package record
      let pkg = existing;
      if (!pkg) {
        pkg = await storage.createScormPackage({
          assetId,
          launchUrl: "",
          extractedPath: "",
          status: "processing",
          processedBy: actorId,
        });
      } else {
        await storage.updateScormPackage(pkg.packageId, { status: "processing", errorMessage: null });
      }

      try {
        // Extract and parse
        const { extractedPath, manifest } = await extractScormPackage(zipBuffer);

        // Update package record with manifest data
        const updated = await storage.updateScormPackage(pkg.packageId, {
          title: manifest.title,
          description: manifest.description,
          scormVersion: manifest.scormVersion,
          launchUrl: manifest.launchUrl,
          extractedPath,
          manifestData: manifest as any,
          status: "ready",
        });

        res.json(updated);
      } catch (extractError: any) {
        await storage.updateScormPackage(pkg.packageId, {
          status: "error",
          errorMessage: extractError.message,
        });
        return res.status(422).json({ error: `SCORM processing failed: ${extractError.message}` });
      }
    } catch (error) {
      console.error("SCORM process error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Get SCORM package info
  app.get("/api/cms/scorm/package/:packageId", async (req, res) => {
    try {
      const pkg = await storage.getScormPackage(req.params.packageId);
      if (!pkg) {
        return res.status(404).json({ error: "SCORM package not found" });
      }
      res.json(pkg);
    } catch (error) {
      console.error("Get SCORM package error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Get SCORM package by asset ID
  app.get("/api/cms/scorm/by-asset/:assetId", async (req, res) => {
    try {
      const pkg = await storage.getScormPackageByAssetId(req.params.assetId);
      if (!pkg) {
        return res.status(404).json({ error: "SCORM package not found for this asset" });
      }
      res.json(pkg);
    } catch (error) {
      console.error("Get SCORM package by asset error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Serve extracted SCORM content files
  app.get("/api/scorm-content/:packageId/*", async (req, res) => {
    try {
      const { packageId } = req.params;
      const filePath = (req.params as any)[0] || ""; // everything after packageId/

      const pkg = await storage.getScormPackage(packageId);
      if (!pkg || pkg.status !== "ready") {
        return res.status(404).json({ error: "SCORM package not found or not ready" });
      }

      const basePath = getScormContentPath(pkg.extractedPath);
      const fullPath = path.join(basePath, filePath);

      // Security: prevent path traversal
      const resolvedBase = path.resolve(basePath);
      const resolvedFull = path.resolve(fullPath);
      if (!resolvedFull.startsWith(resolvedBase)) {
        return res.status(403).json({ error: "Access denied" });
      }

      if (!fs.existsSync(resolvedFull) || fs.statSync(resolvedFull).isDirectory()) {
        return res.status(404).json({ error: "File not found" });
      }

      const mimeType = getScormFileMimeType(resolvedFull);
      res.setHeader("Content-Type", mimeType);
      res.setHeader("Cache-Control", "public, max-age=3600");

      // Allow iframe embedding
      res.removeHeader("X-Frame-Options");
      res.setHeader("Content-Security-Policy", "frame-ancestors *");

      const stream = fs.createReadStream(resolvedFull);
      stream.pipe(res);
    } catch (error) {
      console.error("Serve SCORM content error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // SCORM Runtime: Initialize session / resume
  app.post("/api/learner/scorm/:unitId/initialize", async (req, res) => {
    try {
      const userId = await requireAuth(req, res);
      if (!userId) return;

      const { unitId } = req.params;
      const { packageId } = req.body;

      if (!packageId) {
        return res.status(400).json({ error: "packageId is required" });
      }

      // Get or create runtime data
      let runtimeData = await storage.getScormRuntimeData(userId, unitId, packageId);

      if (!runtimeData) {
        runtimeData = await storage.upsertScormRuntimeData({
          userId,
          unitId,
          packageId,
          lessonStatus: "not attempted",
          lessonLocation: "",
          totalTime: "0000:00:00",
          cmiData: {},
        });
      }

      res.json({
        runtimeData,
        isResume: runtimeData.lessonStatus !== "not attempted",
      });
      const scormUnitTitle = await getUnitTitle(unitId);
      logActivity({ userId, eventType: "scorm_initialize", entityType: "unit", entityId: unitId, entityName: scormUnitTitle, metadata: { packageId, isResume: runtimeData.lessonStatus !== "not attempted" } });
    } catch (error) {
      console.error("SCORM initialize error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // SCORM Runtime: Save CMI data (commit)
  app.post("/api/learner/scorm/:unitId/commit", async (req, res) => {
    try {
      const userId = await requireAuth(req, res);
      if (!userId) return;

      const { unitId } = req.params;
      const { packageId, cmiData } = req.body;

      if (!packageId) {
        return res.status(400).json({ error: "packageId is required" });
      }

      // Extract key CMI fields
      const updateData: any = {
        userId,
        unitId,
        packageId,
        cmiData: cmiData || {},
      };

      if (cmiData) {
        if (cmiData["cmi.core.lesson_status"]) updateData.lessonStatus = cmiData["cmi.core.lesson_status"];
        if (cmiData["cmi.core.lesson_location"]) updateData.lessonLocation = cmiData["cmi.core.lesson_location"];
        if (cmiData["cmi.core.score.raw"] !== undefined && cmiData["cmi.core.score.raw"] !== "") { const v = parseInt(cmiData["cmi.core.score.raw"]); if (Number.isFinite(v)) updateData.scoreRaw = v; }
        if (cmiData["cmi.core.score.max"] !== undefined && cmiData["cmi.core.score.max"] !== "") { const v = parseInt(cmiData["cmi.core.score.max"]); if (Number.isFinite(v)) updateData.scoreMax = v; }
        if (cmiData["cmi.core.score.min"] !== undefined && cmiData["cmi.core.score.min"] !== "") { const v = parseInt(cmiData["cmi.core.score.min"]); if (Number.isFinite(v)) updateData.scoreMin = v; }
        if (cmiData["cmi.core.total_time"]) updateData.totalTime = cmiData["cmi.core.total_time"];
        if (cmiData["cmi.core.session_time"]) updateData.sessionTime = cmiData["cmi.core.session_time"];
        if (cmiData["cmi.suspend_data"]) updateData.suspendData = cmiData["cmi.suspend_data"];
      }

      // Score fields arrive as "" until the learner finishes; only numeric values are stored (NaN broke every commit).
      const updated = await storage.upsertScormRuntimeData(updateData);
      const commitUnitTitle = await getUnitTitle(req.params.unitId);
      logActivity({ userId, eventType: "scorm_commit", entityType: "unit", entityId: req.params.unitId, entityName: commitUnitTitle, metadata: { packageId, lessonStatus: updateData.lessonStatus } });
      res.json(updated);
    } catch (error) {
      console.error("SCORM commit error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // SCORM Runtime: Finish session (end + trigger completion)
  app.post("/api/learner/scorm/:unitId/finish", async (req, res) => {
    try {
      const userId = await requireAuth(req, res);
      if (!userId) return;

      const { unitId } = req.params;
      const { packageId, cmiData } = req.body;

      if (!packageId) {
        return res.status(400).json({ error: "packageId is required" });
      }

      // Save final data
      const updateData: any = {
        userId,
        unitId,
        packageId,
        cmiData: cmiData || {},
      };

      if (cmiData) {
        if (cmiData["cmi.core.lesson_status"]) updateData.lessonStatus = cmiData["cmi.core.lesson_status"];
        if (cmiData["cmi.core.lesson_location"]) updateData.lessonLocation = cmiData["cmi.core.lesson_location"];
        if (cmiData["cmi.core.score.raw"] !== undefined && cmiData["cmi.core.score.raw"] !== "") { const v = parseInt(cmiData["cmi.core.score.raw"]); if (Number.isFinite(v)) updateData.scoreRaw = v; }
        if (cmiData["cmi.core.total_time"]) updateData.totalTime = cmiData["cmi.core.total_time"];
        if (cmiData["cmi.core.session_time"]) updateData.sessionTime = cmiData["cmi.core.session_time"];
        if (cmiData["cmi.suspend_data"]) updateData.suspendData = cmiData["cmi.suspend_data"];
      }

      const updated = await storage.upsertScormRuntimeData(updateData);

      // Map SCORM completion to LearnHub unit completion
      const lessonStatus = cmiData?.["cmi.core.lesson_status"] || updated.lessonStatus;
      let unitCompleted = false;

      if (lessonStatus === "completed" || lessonStatus === "passed") {
        try {
          // Mark unit complete using existing infrastructure
          await storage.upsertCMSUnitProgress({
            userId,
            unitId,
            status: "completed",
            progressPercent: 100,
            completedAt: new Date(),
          } as any);

          // Cascade to module/product completion
          await checkAndUpdateModuleProductCompletion(userId, unitId, storage);

          // Award XP
          await awardXP(userId, "unit_complete", storage);

          // Check credentials
          await storage.checkAndIssueCredentials(userId, "unit_complete", unitId);

          unitCompleted = true;
        } catch (completionError) {
          console.error("SCORM completion cascade error:", completionError instanceof Error ? completionError.message : completionError);
        }
      }

      res.json({
        runtimeData: updated,
        unitCompleted,
        lessonStatus,
      });
      const finishUnitTitle = await getUnitTitle(unitId);
      logActivity({ userId, eventType: "scorm_finish", entityType: "unit", entityId: unitId, entityName: finishUnitTitle, metadata: { packageId, lessonStatus, unitCompleted, scoreRaw: updateData.scoreRaw } });
    } catch (error) {
      console.error("SCORM finish error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Get SCORM runtime data for a learner
  app.get("/api/learner/scorm/:unitId/data", async (req, res) => {
    try {
      const userId = await requireAuth(req, res);
      if (!userId) return;

      const { unitId } = req.params;
      const { packageId } = req.query;

      if (!packageId) {
        return res.status(400).json({ error: "packageId query param is required" });
      }

      const data = await storage.getScormRuntimeData(userId, unitId, packageId as string);
      res.json(data || null);
    } catch (error) {
      console.error("Get SCORM runtime data error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });
}
