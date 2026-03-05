import AdmZip from "adm-zip";
import { XMLParser } from "fast-xml-parser";
import * as fs from "fs";
import * as path from "path";
import { randomUUID } from "crypto";

const SCORM_EXTRACT_PATH = process.env.SCORM_EXTRACT_PATH || "./storage/scorm";

// Ensure extraction directory exists
if (!fs.existsSync(SCORM_EXTRACT_PATH)) {
  fs.mkdirSync(SCORM_EXTRACT_PATH, { recursive: true });
}

export interface ScormManifestInfo {
  title: string;
  description: string;
  scormVersion: "1.2" | "2004";
  launchUrl: string;
  organizations: Array<{
    identifier: string;
    title: string;
    items: Array<{
      identifier: string;
      title: string;
      resourceRef: string;
    }>;
  }>;
  resources: Array<{
    identifier: string;
    type: string;
    href: string;
    scormType: string;
  }>;
}

/**
 * Parse SCORM imsmanifest.xml content and extract key metadata.
 */
export function parseManifest(xmlContent: string): ScormManifestInfo {
  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: "@_",
    removeNSPrefix: true,
  });

  const parsed = parser.parse(xmlContent);
  const manifest = parsed.manifest || parsed;

  // Detect SCORM version
  let scormVersion: "1.2" | "2004" = "1.2";
  const metadata = manifest.metadata;
  if (metadata) {
    const schemaVersion = metadata.schemaversion || metadata.schemaVersion || "";
    if (schemaVersion.toString().includes("2004") || schemaVersion.toString().includes("1.3")) {
      scormVersion = "2004";
    }
  }

  // Parse organizations
  const orgsNode = manifest.organizations;
  const orgList = orgsNode?.organization || [];
  const organizations = (Array.isArray(orgList) ? orgList : [orgList])
    .filter(Boolean)
    .map((org: any) => {
      const items = org.item || [];
      const itemList = (Array.isArray(items) ? items : [items]).filter(Boolean);
      return {
        identifier: org["@_identifier"] || "",
        title: typeof org.title === "string" ? org.title : org.title?.["#text"] || "Untitled",
        items: itemList.map((item: any) => ({
          identifier: item["@_identifier"] || "",
          title: typeof item.title === "string" ? item.title : item.title?.["#text"] || "Untitled",
          resourceRef: item["@_identifierref"] || "",
        })),
      };
    });

  // Parse resources
  const resourcesNode = manifest.resources;
  const resList = resourcesNode?.resource || [];
  const resources = (Array.isArray(resList) ? resList : [resList])
    .filter(Boolean)
    .map((res: any) => ({
      identifier: res["@_identifier"] || "",
      type: res["@_type"] || "",
      href: res["@_href"] || "",
      scormType: res["@_scormType"] || res["@_scormtype"] || res["@_adlcp:scormtype"] || res["@_adlcp:scormType"] || "sco",
    }));

  // Find SCO launch URL
  let launchUrl = "";

  // First try: find SCO resource from organization items
  if (organizations.length > 0 && organizations[0].items.length > 0) {
    const firstItemRef = organizations[0].items[0].resourceRef;
    const matchedResource = resources.find((r) => r.identifier === firstItemRef);
    if (matchedResource?.href) {
      launchUrl = matchedResource.href;
    }
  }

  // Fallback: find first resource with scormType=sco and an href
  if (!launchUrl) {
    const scoResource = resources.find(
      (r) => r.scormType.toLowerCase() === "sco" && r.href
    );
    if (scoResource) {
      launchUrl = scoResource.href;
    }
  }

  // Final fallback: first resource with an href
  if (!launchUrl && resources.length > 0) {
    const firstWithHref = resources.find((r) => r.href);
    if (firstWithHref) {
      launchUrl = firstWithHref.href;
    }
  }

  // Extract title
  let title = "Untitled SCORM Package";
  if (organizations.length > 0) {
    title = organizations[0].title || title;
  }
  if (metadata?.title) {
    title = typeof metadata.title === "string" ? metadata.title : title;
  }

  // Extract description
  let description = "";
  if (metadata?.description) {
    description = typeof metadata.description === "string" ? metadata.description : "";
  }

  return {
    title,
    description,
    scormVersion,
    launchUrl,
    organizations,
    resources,
  };
}

/**
 * Extract a SCORM zip file to the local filesystem.
 * Returns the extraction directory path and manifest info.
 */
export async function extractScormPackage(
  zipBuffer: Buffer
): Promise<{ extractedPath: string; manifest: ScormManifestInfo }> {
  const packageId = randomUUID();
  const extractDir = path.join(SCORM_EXTRACT_PATH, packageId);

  // Create extraction directory
  fs.mkdirSync(extractDir, { recursive: true });

  try {
    // Extract zip
    const zip = new AdmZip(zipBuffer);
    zip.extractAllTo(extractDir, true);

    // Find and parse imsmanifest.xml
    const manifestPath = findManifest(extractDir);
    if (!manifestPath) {
      throw new Error("No imsmanifest.xml found in SCORM package");
    }

    const manifestContent = fs.readFileSync(manifestPath, "utf-8");
    const manifest = parseManifest(manifestContent);

    if (!manifest.launchUrl) {
      throw new Error("No launchable SCO found in SCORM manifest");
    }

    // Verify launch file exists
    const launchFilePath = path.join(extractDir, manifest.launchUrl);
    if (!fs.existsSync(launchFilePath)) {
      throw new Error(`Launch file not found: ${manifest.launchUrl}`);
    }

    return {
      extractedPath: packageId, // relative to SCORM_EXTRACT_PATH
      manifest,
    };
  } catch (error) {
    // Clean up on error
    if (fs.existsSync(extractDir)) {
      fs.rmSync(extractDir, { recursive: true, force: true });
    }
    throw error;
  }
}

/**
 * Recursively find imsmanifest.xml in extracted directory.
 * It may be at root level or one level deep.
 */
function findManifest(dir: string): string | null {
  // Check root level
  const rootManifest = path.join(dir, "imsmanifest.xml");
  if (fs.existsSync(rootManifest)) {
    return rootManifest;
  }

  // Check one level deep (some packages have a wrapper folder)
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.isDirectory()) {
      const subManifest = path.join(dir, entry.name, "imsmanifest.xml");
      if (fs.existsSync(subManifest)) {
        return subManifest;
      }
    }
  }

  return null;
}

/**
 * Get the full filesystem path for serving extracted SCORM content.
 */
export function getScormContentPath(extractedPath: string): string {
  return path.join(SCORM_EXTRACT_PATH, extractedPath);
}

/**
 * Get MIME type for common SCORM file extensions.
 */
export function getScormFileMimeType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  const mimeTypes: Record<string, string> = {
    ".html": "text/html",
    ".htm": "text/html",
    ".js": "application/javascript",
    ".css": "text/css",
    ".json": "application/json",
    ".xml": "application/xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".gif": "image/gif",
    ".svg": "image/svg+xml",
    ".webp": "image/webp",
    ".mp3": "audio/mpeg",
    ".mp4": "video/mp4",
    ".webm": "video/webm",
    ".ogg": "audio/ogg",
    ".opus": "audio/opus",
    ".wav": "audio/wav",
    ".woff": "font/woff",
    ".woff2": "font/woff2",
    ".ttf": "font/ttf",
    ".eot": "application/vnd.ms-fontobject",
    ".ico": "image/x-icon",
    ".swf": "application/x-shockwave-flash",
    ".xsd": "application/xml",
    ".dtd": "application/xml-dtd",
  };
  return mimeTypes[ext] || "application/octet-stream";
}
