import type { Express } from "express";
import express from "express";
import * as fs from "fs";
import * as path from "path";
import { ObjectStorageService, ObjectNotFoundError } from "./objectStorage";

/**
 * Register object storage routes for file uploads.
 *
 * This provides example routes for the presigned URL upload flow:
 * 1. POST /api/uploads/request-url - Get a presigned URL for uploading
 * 2. The client then uploads directly to the presigned URL
 *
 * IMPORTANT: These are example routes. Customize based on your use case:
 * - Add authentication middleware for protected uploads
 * - Add file metadata storage (save to database after upload)
 * - Add ACL policies for access control
 */
export function registerObjectStorageRoutes(app: Express): void {
  const objectStorageService = new ObjectStorageService();

  /**
   * Request a presigned URL for file upload.
   *
   * Request body (JSON):
   * {
   *   "name": "filename.jpg",
   *   "size": 12345,
   *   "contentType": "image/jpeg"
   * }
   *
   * Response:
   * {
   *   "uploadURL": "https://storage.googleapis.com/...",
   *   "objectPath": "/objects/uploads/uuid"
   * }
   *
   * IMPORTANT: The client should NOT send the file to this endpoint.
   * Send JSON metadata only, then upload the file directly to uploadURL.
   */
  app.post("/api/uploads/request-url", async (req, res) => {
    try {
      const { name, size, contentType } = req.body;

      if (!name) {
        return res.status(400).json({
          error: "Missing required field: name",
        });
      }

      const uploadURL = await objectStorageService.getObjectEntityUploadURL();

      // Extract object path from the presigned URL for later reference
      const objectPath = objectStorageService.normalizeObjectEntityPath(uploadURL);

      res.json({
        uploadURL,
        objectPath,
        // Echo back the metadata for client convenience
        metadata: { name, size, contentType },
      });
    } catch (error) {
      console.error("Error generating upload URL:", error);
      res.status(500).json({ error: "Failed to generate upload URL" });
    }
  });

  /**
   * Get a signed (public) URL for an object.
   * 
   * POST /api/objects/signed-url
   * 
   * Request body:
   * { "objectPath": "/objects/uploads/uuid" }
   * 
   * Response:
   * { "signedUrl": "https://storage.googleapis.com/..." }
   * 
   * Requires authentication. Use this when you need a temporary public URL
   * for external services like Google Docs Viewer to access internal objects.
   */
  app.post("/api/objects/signed-url", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const { objectPath } = req.body;

      if (!objectPath) {
        return res.status(400).json({ error: "Missing required field: objectPath" });
      }

      // For CMS content (uploads directory), allow any authenticated user to get signed URLs
      // This enables learners to view course documents via Google Docs Viewer
      const isUploadsPath = objectPath.startsWith("/objects/uploads/");
      
      if (!isUploadsPath) {
        // For non-uploads paths, check access permissions
        const objectFile = await objectStorageService.getObjectEntityFile(objectPath);
        const canAccess = await objectStorageService.canAccessObjectEntity({
          userId,
          objectFile,
        });

        if (!canAccess) {
          return res.status(403).json({ error: "Access denied" });
        }
      }

      const signedUrl = await objectStorageService.getSignedReadURL(objectPath, 3600);

      res.json({ signedUrl });
    } catch (error) {
      console.error("Error generating signed URL:", error);
      if (error instanceof ObjectNotFoundError) {
        return res.status(404).json({ error: "Object not found" });
      }
      return res.status(500).json({ error: "Failed to generate signed URL" });
    }
  });

  /**
   * Server-proxied file upload endpoint.
   * 
   * PUT /api/local-upload/:objectId
   * 
   * When STORAGE_PROVIDER=local or gcs, the upload URL points here.
   * Uppy sends the file as a raw binary PUT body.
   * - For local: saves to LOCAL_STORAGE_PATH/uploads/:objectId
   * - For GCS: uploads to GCS bucket via server-side client (avoids CORS)
   */
  app.put("/api/local-upload/:objectId",
    express.raw({ type: () => true, limit: "200mb" }),
    async (req, res) => {
      try {
        const objectId = req.params.objectId;
        const storageProvider = process.env.STORAGE_PROVIDER || "replit";
        const buffer = Buffer.isBuffer(req.body) ? req.body : Buffer.from(req.body);
        const contentType = req.headers["content-type"] || "application/octet-stream";

        if (storageProvider === "gcs") {
          // Upload to GCS bucket server-side
          // eslint-disable-next-line @typescript-eslint/no-require-imports
          const { Storage } = require("@google-cloud/storage");
          const gcsClient = new Storage({
            projectId: process.env.GCS_PROJECT_ID,
            keyFilename: process.env.GCS_KEY_FILE,
          });
          const bucketName = process.env.GCS_BUCKET_NAME;
          if (!bucketName) {
            return res.status(500).json({ error: "GCS_BUCKET_NAME not configured" });
          }
          const bucket = gcsClient.bucket(bucketName);
          const file = bucket.file(`uploads/${objectId}`);
          await file.save(buffer, {
            contentType,
            resumable: false,
          });
          console.log(`Uploaded ${objectId} to GCS bucket ${bucketName} (${buffer.length} bytes)`);
        } else {
          // Save to local filesystem
          const storagePath = process.env.LOCAL_STORAGE_PATH || "./storage";
          const uploadDir = path.join(storagePath, "uploads");
          if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
          }
          const filePath = path.join(uploadDir, objectId);
          fs.writeFileSync(filePath, buffer);
        }

        res.status(200).json({ success: true, objectId });
      } catch (error) {
        console.error("Upload error:", error);
        res.status(500).json({ error: "Failed to save uploaded file" });
      }
    }
  );

  /**
   * Serve uploaded objects.
   *
   * GET /objects/:objectPath(*)
   *
   * This serves files from object storage. For public files, no auth needed.
   * For protected files, add authentication middleware and ACL checks.
   */
  app.get("/objects/:objectPath(*)", async (req, res) => {
    try {
      const objectFile = await objectStorageService.getObjectEntityFile(req.path);
      await objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      console.error("Error serving object:", error);
      if (error instanceof ObjectNotFoundError) {
        return res.status(404).json({ error: "Object not found" });
      }
      return res.status(500).json({ error: "Failed to serve object" });
    }
  });
}

