import { Storage, File } from "@google-cloud/storage";
import { Response } from "express";
import { randomUUID } from "crypto";
import * as fs from "fs";
import * as path from "path";
import {
  ObjectAclPolicy,
  ObjectPermission,
  canAccessObject,
  getObjectAclPolicy,
  setObjectAclPolicy,
} from "./objectAcl";

// ============================================================================
// STORAGE PROVIDER CONFIGURATION
// ============================================================================
// Uncomment ONE of the following storage providers based on your hosting environment.
// Set STORAGE_PROVIDER environment variable to: "replit", "gcs", "s3", or "local"
// Default is "replit" if not set.

const STORAGE_PROVIDER = process.env.STORAGE_PROVIDER || "replit";

// ============================================================================
// PROVIDER 1: REPLIT APP STORAGE (Default - for Replit hosting)
// ============================================================================
// Uses Replit's built-in object storage via sidecar proxy.
// No additional configuration needed when running on Replit.

const REPLIT_SIDECAR_ENDPOINT = "http://127.0.0.1:1106";

const replitStorageClient = new Storage({
  credentials: {
    audience: "replit",
    subject_token_type: "access_token",
    token_url: `${REPLIT_SIDECAR_ENDPOINT}/token`,
    type: "external_account",
    credential_source: {
      url: `${REPLIT_SIDECAR_ENDPOINT}/credential`,
      format: {
        type: "json",
        subject_token_field_name: "access_token",
      },
    },
    universe_domain: "googleapis.com",
  },
  projectId: "",
});

// ============================================================================
// PROVIDER 2: GOOGLE CLOUD STORAGE (Direct - for GCP hosting)
// ============================================================================
// Required environment variables:
// - GCS_PROJECT_ID: Your Google Cloud project ID
// - GCS_KEY_FILE: Path to service account JSON key file (or set GOOGLE_APPLICATION_CREDENTIALS)
// - GCS_BUCKET_NAME: Your GCS bucket name

const gcsStorageClient = STORAGE_PROVIDER === "gcs" ? new Storage({
  projectId: process.env.GCS_PROJECT_ID,
  keyFilename: process.env.GCS_KEY_FILE,
}) : null;

// ============================================================================
// PROVIDER 3: AWS S3 (for AWS hosting)
// ============================================================================
// Required environment variables:
// - AWS_ACCESS_KEY_ID: Your AWS access key
// - AWS_SECRET_ACCESS_KEY: Your AWS secret key
// - AWS_REGION: AWS region (e.g., "us-east-1")
// - S3_BUCKET_NAME: Your S3 bucket name
// 
// To use AWS S3, you need to:
// 1. Install the AWS SDK: npm install @aws-sdk/client-s3 @aws-sdk/s3-request-presigner
// 2. Uncomment the AWS imports and code below
// 
// import { S3Client, GetObjectCommand, PutObjectCommand, HeadObjectCommand } from "@aws-sdk/client-s3";
// import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
// 
// const s3Client = new S3Client({
//   region: process.env.AWS_REGION || "us-east-1",
//   credentials: {
//     accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
//     secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
//   },
// });

// ============================================================================
// PROVIDER 4: LOCAL FILESYSTEM (for local development/self-hosting)
// ============================================================================
// Required environment variables:
// - LOCAL_STORAGE_PATH: Absolute path to storage directory (e.g., "/var/data/uploads")
// - LOCAL_STORAGE_URL: Base URL for serving files (e.g., "http://localhost:5000/storage")

const LOCAL_STORAGE_PATH = process.env.LOCAL_STORAGE_PATH || "./storage";
const LOCAL_STORAGE_URL = process.env.LOCAL_STORAGE_URL || "/storage";

// Ensure local storage directory exists
if (STORAGE_PROVIDER === "local") {
  const uploadDir = path.join(LOCAL_STORAGE_PATH, "uploads");
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }
}

// ============================================================================
// ACTIVE STORAGE CLIENT
// ============================================================================
// This is set based on STORAGE_PROVIDER environment variable

function getActiveStorageClient(): Storage | null {
  switch (STORAGE_PROVIDER) {
    case "replit":
      return replitStorageClient;
    case "gcs":
      return gcsStorageClient;
    case "local":
    case "s3":
      return null; // These don't use GCS client
    default:
      return replitStorageClient;
  }
}

export const objectStorageClient = getActiveStorageClient() || replitStorageClient;

// ============================================================================
// STORAGE SERVICE IMPLEMENTATION
// ============================================================================

export class ObjectNotFoundError extends Error {
  constructor() {
    super("Object not found");
    this.name = "ObjectNotFoundError";
    Object.setPrototypeOf(this, ObjectNotFoundError.prototype);
  }
}

export class ObjectStorageService {
  constructor() {}

  // Gets the public object search paths.
  getPublicObjectSearchPaths(): Array<string> {
    if (STORAGE_PROVIDER === "local") {
      return [LOCAL_STORAGE_PATH];
    }
    
    const pathsStr = process.env.PUBLIC_OBJECT_SEARCH_PATHS || "";
    const paths = Array.from(
      new Set(
        pathsStr
          .split(",")
          .map((path) => path.trim())
          .filter((path) => path.length > 0)
      )
    );
    if (paths.length === 0 && STORAGE_PROVIDER !== "local") {
      throw new Error(
        "PUBLIC_OBJECT_SEARCH_PATHS not set. Create a bucket in 'Object Storage' " +
          "tool and set PUBLIC_OBJECT_SEARCH_PATHS env var (comma-separated paths)."
      );
    }
    return paths;
  }

  // Gets the private object directory.
  getPrivateObjectDir(): string {
    if (STORAGE_PROVIDER === "local") {
      return LOCAL_STORAGE_PATH;
    }
    if (STORAGE_PROVIDER === "s3") {
      return process.env.S3_BUCKET_NAME || "";
    }
    if (STORAGE_PROVIDER === "gcs") {
      // Return with leading slash for consistency with parseObjectPath
      const bucket = process.env.GCS_BUCKET_NAME || "";
      return bucket.startsWith("/") ? bucket : `/${bucket}`;
    }
    
    const dir = process.env.PRIVATE_OBJECT_DIR || "";
    if (!dir) {
      throw new Error(
        "PRIVATE_OBJECT_DIR not set. Create a bucket in 'Object Storage' " +
          "tool and set PRIVATE_OBJECT_DIR env var."
      );
    }
    return dir;
  }

  // Search for a public object from the search paths.
  async searchPublicObject(filePath: string): Promise<File | null> {
    if (STORAGE_PROVIDER === "local") {
      const fullPath = path.join(LOCAL_STORAGE_PATH, filePath);
      if (fs.existsSync(fullPath)) {
        // Return a mock File object for local storage
        return { name: fullPath } as any;
      }
      return null;
    }
    
    for (const searchPath of this.getPublicObjectSearchPaths()) {
      const fullPath = `${searchPath}/${filePath}`;

      // Full path format: /<bucket_name>/<object_name>
      const { bucketName, objectName } = parseObjectPath(fullPath);
      const bucket = objectStorageClient.bucket(bucketName);
      const file = bucket.file(objectName);

      // Check if file exists
      const [exists] = await file.exists();
      if (exists) {
        return file;
      }
    }

    return null;
  }

  // Downloads an object to the response.
  async downloadObject(file: File, res: Response, cacheTtlSec: number = 3600) {
    try {
      if (STORAGE_PROVIDER === "local") {
        // Local filesystem download
        const filePath = (file as any).name;
        if (!fs.existsSync(filePath)) {
          return res.status(404).json({ error: "File not found" });
        }
        
        const stats = fs.statSync(filePath);
        const mimeType = getMimeType(filePath);
        
        res.set({
          "Content-Type": mimeType,
          "Content-Length": stats.size,
          "Cache-Control": `public, max-age=${cacheTtlSec}`,
        });
        
        const stream = fs.createReadStream(filePath);
        stream.pipe(res);
        return;
      }
      
      // GCS/Replit download
      const [metadata] = await (file as any).getMetadata();
      const aclPolicy = await getObjectAclPolicy(file);
      const isPublic = aclPolicy?.visibility === "public";
      
      res.set({
        "Content-Type": metadata.contentType || "application/octet-stream",
        "Content-Length": metadata.size,
        "Cache-Control": `${
          isPublic ? "public" : "private"
        }, max-age=${cacheTtlSec}`,
      });

      const stream = file.createReadStream();

      stream.on("error", (err) => {
        console.error("Stream error:", err);
        if (!res.headersSent) {
          res.status(500).json({ error: "Error streaming file" });
        }
      });

      stream.pipe(res);
    } catch (error) {
      console.error("Error downloading file:", error);
      if (!res.headersSent) {
        res.status(500).json({ error: "Error downloading file" });
      }
    }
  }

  // Gets the upload URL for an object entity.
  async getObjectEntityUploadURL(): Promise<string> {
    const objectId = randomUUID();
    
    if (STORAGE_PROVIDER === "local" || STORAGE_PROVIDER === "gcs") {
      // For local and GCS storage, proxy uploads through the server
      // to avoid CORS issues with direct browser-to-GCS uploads.
      // The /api/local-upload route handles saving to the correct backend.
      return `/api/local-upload/${objectId}`;
    }
    
    // For S3, you would generate a presigned URL here
    // if (STORAGE_PROVIDER === "s3") {
    //   const command = new PutObjectCommand({
    //     Bucket: process.env.S3_BUCKET_NAME,
    //     Key: `uploads/${objectId}`,
    //   });
    //   return await getSignedUrl(s3Client, command, { expiresIn: 900 });
    // }
    
    const privateObjectDir = this.getPrivateObjectDir();
    if (!privateObjectDir) {
      throw new Error(
        "PRIVATE_OBJECT_DIR not set. Create a bucket in 'Object Storage' " +
          "tool and set PRIVATE_OBJECT_DIR env var."
      );
    }

    const fullPath = `${privateObjectDir}/uploads/${objectId}`;

    const { bucketName, objectName } = parseObjectPath(fullPath);

    // Sign URL for PUT method with TTL
    return signObjectURL({
      bucketName,
      objectName,
      method: "PUT",
      ttlSec: 900,
    });
  }

  // Gets the object entity file from the object path.
  async getObjectEntityFile(objectPath: string): Promise<File> {
    if (!objectPath.startsWith("/objects/")) {
      throw new ObjectNotFoundError();
    }

    const parts = objectPath.slice(1).split("/");
    if (parts.length < 2) {
      throw new ObjectNotFoundError();
    }

    const entityId = parts.slice(1).join("/");
    
    if (STORAGE_PROVIDER === "local") {
      const localPath = path.join(LOCAL_STORAGE_PATH, entityId);
      if (!fs.existsSync(localPath)) {
        throw new ObjectNotFoundError();
      }
      return { name: localPath } as any;
    }
    
    let entityDir = this.getPrivateObjectDir();
    if (!entityDir.endsWith("/")) {
      entityDir = `${entityDir}/`;
    }
    const objectEntityPath = `${entityDir}${entityId}`;
    const { bucketName, objectName } = parseObjectPath(objectEntityPath);
    const bucket = objectStorageClient.bucket(bucketName);
    const objectFile = bucket.file(objectName);
    const [exists] = await objectFile.exists();
    if (!exists) {
      throw new ObjectNotFoundError();
    }
    return objectFile;
  }

  normalizeObjectEntityPath(
    rawPath: string,
  ): string {
    // Handle proxy upload URLs for local and GCS (both absolute and relative)
    const proxyIdx = rawPath.indexOf("/api/local-upload/");
    if (proxyIdx !== -1) {
      const objectId = rawPath.slice(proxyIdx + "/api/local-upload/".length);
      return `/objects/uploads/${objectId}`;
    }
    
    if (STORAGE_PROVIDER === "local") {
      if (rawPath.startsWith(LOCAL_STORAGE_PATH)) {
        return `/objects/${rawPath.slice(LOCAL_STORAGE_PATH.length + 1)}`;
      }
      return rawPath;
    }
    
    if (!rawPath.startsWith("https://storage.googleapis.com/")) {
      return rawPath;
    }
  
    // Extract the path from the URL by removing query parameters and domain
    const url = new URL(rawPath);
    const rawObjectPath = url.pathname;
  
    let objectEntityDir = this.getPrivateObjectDir();
    if (!objectEntityDir.endsWith("/")) {
      objectEntityDir = `${objectEntityDir}/`;
    }
  
    if (!rawObjectPath.startsWith(objectEntityDir)) {
      return rawObjectPath;
    }
  
    // Extract the entity ID from the path
    const entityId = rawObjectPath.slice(objectEntityDir.length);
    return `/objects/${entityId}`;
  }

  // Tries to set the ACL policy for the object entity and return the normalized path.
  async trySetObjectEntityAclPolicy(
    rawPath: string,
    aclPolicy: ObjectAclPolicy
  ): Promise<string> {
    const normalizedPath = this.normalizeObjectEntityPath(rawPath);
    if (!normalizedPath.startsWith("/")) {
      return normalizedPath;
    }

    if (STORAGE_PROVIDER === "local") {
      // Local storage doesn't support ACL policies
      return normalizedPath;
    }

    const objectFile = await this.getObjectEntityFile(normalizedPath);
    await setObjectAclPolicy(objectFile, aclPolicy);
    return normalizedPath;
  }

  // Checks if the user can access the object entity.
  async canAccessObjectEntity({
    userId,
    objectFile,
    requestedPermission,
  }: {
    userId?: string;
    objectFile: File;
    requestedPermission?: ObjectPermission;
  }): Promise<boolean> {
    if (STORAGE_PROVIDER === "local") {
      // For local storage, allow access if file exists
      const filePath = (objectFile as any).name;
      return fs.existsSync(filePath);
    }
    
    return canAccessObject({
      userId,
      objectFile,
      requestedPermission: requestedPermission ?? ObjectPermission.READ,
    });
  }

  // Gets a signed (public) URL for reading an object entity.
  async getSignedReadURL(objectPath: string, ttlSec: number = 3600): Promise<string> {
    if (!objectPath.startsWith("/objects/")) {
      throw new ObjectNotFoundError();
    }

    const parts = objectPath.slice(1).split("/");
    if (parts.length < 2) {
      throw new ObjectNotFoundError();
    }

    const entityId = parts.slice(1).join("/");
    
    if (STORAGE_PROVIDER === "local") {
      // For local storage, return a direct URL
      // You may need to configure CORS and serve these files statically
      const baseUrl = process.env.LOCAL_STORAGE_URL || `http://localhost:${process.env.PORT || 5000}/storage`;
      return `${baseUrl}/${entityId}`;
    }
    
    // For S3:
    // if (STORAGE_PROVIDER === "s3") {
    //   const command = new GetObjectCommand({
    //     Bucket: process.env.S3_BUCKET_NAME,
    //     Key: entityId,
    //   });
    //   return await getSignedUrl(s3Client, command, { expiresIn: ttlSec });
    // }
    
    let entityDir = this.getPrivateObjectDir();
    if (!entityDir.endsWith("/")) {
      entityDir = `${entityDir}/`;
    }
    const objectEntityPath = `${entityDir}${entityId}`;
    const { bucketName, objectName } = parseObjectPath(objectEntityPath);

    // Verify the object exists
    const bucket = objectStorageClient.bucket(bucketName);
    const objectFile = bucket.file(objectName);
    const [exists] = await objectFile.exists();
    if (!exists) {
      throw new ObjectNotFoundError();
    }

    // Generate signed URL for reading
    return signObjectURL({
      bucketName,
      objectName,
      method: "GET",
      ttlSec,
    });
  }
  
  // For local storage: save uploaded file
  async saveLocalFile(objectId: string, buffer: Buffer, contentType: string): Promise<string> {
    const uploadDir = path.join(LOCAL_STORAGE_PATH, "uploads");
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    
    const filePath = path.join(uploadDir, objectId);
    fs.writeFileSync(filePath, buffer);
    
    return `/objects/uploads/${objectId}`;
  }
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

function parseObjectPath(path: string): {
  bucketName: string;
  objectName: string;
} {
  if (!path.startsWith("/")) {
    path = `/${path}`;
  }
  const pathParts = path.split("/");
  if (pathParts.length < 3) {
    throw new Error("Invalid path: must contain at least a bucket name");
  }

  const bucketName = pathParts[1];
  const objectName = pathParts.slice(2).join("/");

  return {
    bucketName,
    objectName,
  };
}

export async function signObjectURL({
  bucketName,
  objectName,
  method,
  ttlSec,
}: {
  bucketName: string;
  objectName: string;
  method: "GET" | "PUT" | "DELETE" | "HEAD";
  ttlSec: number;
}): Promise<string> {
  // For Replit, use the sidecar endpoint
  if (STORAGE_PROVIDER === "replit") {
    const request = {
      bucket_name: bucketName,
      object_name: objectName,
      method,
      expires_at: new Date(Date.now() + ttlSec * 1000).toISOString(),
    };
    const response = await fetch(
      `${REPLIT_SIDECAR_ENDPOINT}/object-storage/signed-object-url`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(request),
      }
    );
    if (!response.ok) {
      throw new Error(
        `Failed to sign object URL, errorcode: ${response.status}, ` +
          `make sure you're running on Replit`
      );
    }

    const { signed_url: signedURL } = await response.json();
    return signedURL;
  }
  
  // For direct GCS access, use the GCS client's signing
  if (STORAGE_PROVIDER === "gcs" && gcsStorageClient) {
    const bucket = gcsStorageClient.bucket(bucketName);
    const file = bucket.file(objectName);
    
    const [signedUrl] = await file.getSignedUrl({
      version: "v4",
      action: method === "PUT" ? "write" : "read",
      expires: Date.now() + ttlSec * 1000,
    });
    
    return signedUrl;
  }
  
  // For local storage, return a direct path
  if (STORAGE_PROVIDER === "local") {
    return `${LOCAL_STORAGE_URL}/${objectName}`;
  }
  
  throw new Error(`Unsupported storage provider for signing: ${STORAGE_PROVIDER}`);
}

// Helper to get MIME type from file path
function getMimeType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  const mimeTypes: Record<string, string> = {
    ".pdf": "application/pdf",
    ".doc": "application/msword",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ".xls": "application/vnd.ms-excel",
    ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ".ppt": "application/vnd.ms-powerpoint",
    ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".gif": "image/gif",
    ".svg": "image/svg+xml",
    ".mp4": "video/mp4",
    ".webm": "video/webm",
    ".mp3": "audio/mpeg",
    ".opus": "audio/opus",
    ".ogg": "audio/ogg",
    ".wav": "audio/wav",
    ".m4a": "audio/mp4",
    ".flac": "audio/flac",
    ".aac": "audio/aac",
    ".json": "application/json",
    ".txt": "text/plain",
    ".html": "text/html",
    ".css": "text/css",
    ".js": "application/javascript",
  };
  return mimeTypes[ext] || "application/octet-stream";
}

// ============================================================================
// CONFIGURATION SUMMARY
// ============================================================================
// 
// REPLIT (Default):
//   - Set STORAGE_PROVIDER=replit (or leave unset)
//   - Uses Replit's built-in App Storage
//   - Required env vars: PUBLIC_OBJECT_SEARCH_PATHS, PRIVATE_OBJECT_DIR (auto-set by Replit)
//
// GOOGLE CLOUD STORAGE (Direct):
//   - Set STORAGE_PROVIDER=gcs
//   - Set GCS_PROJECT_ID=your-project-id
//   - Set GCS_KEY_FILE=/path/to/service-account.json
//   - Set GCS_BUCKET_NAME=your-bucket-name
//   - Set PUBLIC_OBJECT_SEARCH_PATHS=/your-bucket-name/public
//
// AWS S3:
//   - Set STORAGE_PROVIDER=s3
//   - Set AWS_ACCESS_KEY_ID=your-access-key
//   - Set AWS_SECRET_ACCESS_KEY=your-secret-key
//   - Set AWS_REGION=us-east-1
//   - Set S3_BUCKET_NAME=your-bucket-name
//   - Install: npm install @aws-sdk/client-s3 @aws-sdk/s3-request-presigner
//   - Uncomment the AWS S3 code sections above
//
// LOCAL FILESYSTEM:
//   - Set STORAGE_PROVIDER=local
//   - Set LOCAL_STORAGE_PATH=/var/data/uploads (absolute path for production)
//   - Set LOCAL_STORAGE_URL=http://yourdomain.com/storage
//   - Configure static file serving in your Express app
//
// ============================================================================
