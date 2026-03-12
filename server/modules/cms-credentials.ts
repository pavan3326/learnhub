import type { Express, Request, Response } from "express";
import { storage } from "../storage";
import { db } from "../db";
import { eq, and, count } from "drizzle-orm";
import { issuedCertifications } from "@shared/schema";
import { requireSystemRole } from "../helpers";
import { logAudit } from "../audit";

export function registerCmsCredentialsRoutes(app: Express) {

  // CMS Certifications
  app.get("/api/cms/certifications", async (req, res) => {
    try {
      const certs = await storage.getCMSCertifications();
      res.json(certs);
    } catch (error) {
      console.error("CMS certifications error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/cms/certifications", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { title, certKey, description, validityDays } = req.body;

      if (!title || !certKey) {
        return res.status(400).json({ error: "Title and cert key are required" });
      }

      const cert = await storage.createCMSCertification({
        title,
        certKey,
        description,
        validityDays,
      });
      logAudit({ req, userId: authResult.userId, action: "create_certification", entityType: "certification", entityId: cert.certId, entityName: title });
      res.status(201).json(cert);
    } catch (error) {
      console.error("Create CMS certification error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.get("/api/cms/certifications/:id", async (req, res) => {
    try {
      const cert = await storage.getCMSCertification(req.params.id);
      if (!cert) {
        return res.status(404).json({ error: "Certification not found" });
      }
      res.json(cert);
    } catch (error) {
      console.error("Get CMS certification error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/cms/certifications/:id/status", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { id } = req.params;
      const { status } = req.body;
      
      // Snapshot before status change
      const existingCert = await storage.getCMSCertification(id);
      if (!existingCert) {
        return res.status(404).json({ error: "Certification not found" });
      }
      
      const newVersionNo = status === "published" ? (existingCert.versionNo || 0) + 1 : existingCert.versionNo;
      const cert = await storage.updateCMSCertification(id, { status, versionNo: newVersionNo });
      
      // Create version snapshot
      const nextVersionNumber = await storage.getLatestVersionNumber("certification", id) + 1;
      const author = await storage.getUser(authResult.userId);
      await storage.createContentVersion({
        entityType: "certification",
        entityId: id,
        versionNumber: nextVersionNumber,
        title: existingCert.title,
        description: existingCert.description,
        contentSnapshot: { ...existingCert },
        changesSummary: `Status changed from ${existingCert.status} to ${status}`,
        authorId: authResult.userId,
        authorName: author?.name || null,
        workflowState: status,
      });
      
      logAudit({ req, userId: authResult.userId, action: "change_status", entityType: "certification", entityId: id, entityName: cert!.title, details: { status } });
      res.json(cert);
    } catch (error) {
      console.error("Update CMS certification status error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.put("/api/cms/certifications/:id", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const cert = await storage.updateCMSCertification(req.params.id, req.body);
      if (!cert) {
        return res.status(404).json({ error: "Certification not found" });
      }
      logAudit({ req, userId: authResult.userId, action: "update_certification", entityType: "certification", entityId: req.params.id, entityName: cert.title, details: req.body });
      res.json(cert);
    } catch (error) {
      console.error("Update CMS certification error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // CMS Badges
  app.get("/api/cms/badges", async (req, res) => {
    try {
      const badges = await storage.getCMSBadges();
      res.json(badges);
    } catch (error) {
      console.error("CMS badges error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/cms/badges", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { title, badgeKey, description, category, tier, track, points, shape, colors, isLegendary, isHidden } = req.body;

      if (!title || !badgeKey) {
        return res.status(400).json({ error: "Title and badge key are required" });
      }

      const badge = await storage.createCMSBadge({
        title,
        badgeKey,
        description,
        source: "manual",
        ...(category && { category }),
        ...(tier && { tier }),
        ...(track && { track }),
        ...(points !== undefined && { points }),
        ...(shape && { shape }),
        ...(colors && { colors }),
        ...(isLegendary !== undefined && { isLegendary }),
        ...(isHidden !== undefined && { isHidden }),
      });
      logAudit({ req, userId: authResult.userId, action: "create_badge", entityType: "badge", entityId: badge.badgeId, entityName: title, details: { category, tier, points } });
      res.status(201).json(badge);
    } catch (error) {
      console.error("Create CMS badge error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // ── Import Badges from JSON ──────────────────────────────────
  app.post("/api/cms/badges/import", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;

      const payload = req.body;

      // Accept single badge object or array of badges
      const badges: any[] = Array.isArray(payload) ? payload : (payload.badges ?? [payload]);

      if (!badges.length || !badges[0].title) {
        return res.status(400).json({ error: "Payload must include badge(s) with at least a title" });
      }

      const validRuleTypes = ["assessment_pass", "unit_complete", "path_complete", "product_complete"];
      const created: any[] = [];

      for (const b of badges) {
        // Auto-generate badgeKey if not provided
        const badgeKey = b.badgeKey ?? b.title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "");

        // 1) Create the badge
        const badge = await storage.createCMSBadge({
          title: b.title,
          badgeKey,
          description: b.description ?? null,
          iconAssetId: b.iconAssetId ?? null,
          source: b.source || "import",
          ...(b.category && { category: b.category }),
          ...(b.tier && { tier: b.tier }),
          ...(b.track && { track: b.track }),
          ...(b.points !== undefined && { points: b.points }),
          ...(b.shape && { shape: b.shape }),
          ...(b.colors && { colors: b.colors }),
          ...(b.isLegendary !== undefined && { isLegendary: b.isLegendary }),
          ...(b.isHidden !== undefined && { isHidden: b.isHidden }),
        });

        // 2) Create trigger rules if provided
        let rulesCreated = 0;
        if (Array.isArray(b.rules)) {
          for (const r of b.rules) {
            if (!r.ruleType || !validRuleTypes.includes(r.ruleType)) continue;

            const ruleParams: Record<string, any> = {};
            if (r.ruleType === "assessment_pass" && (r.ruleParams?.assessmentId || r.assessmentId)) {
              ruleParams.assessmentId = r.ruleParams?.assessmentId ?? r.assessmentId;
            } else if (r.ruleType === "unit_complete" && (r.ruleParams?.unitId || r.unitId)) {
              ruleParams.unitId = r.ruleParams?.unitId ?? r.unitId;
            } else if (r.ruleType === "path_complete" && (r.ruleParams?.pathId || r.pathId)) {
              ruleParams.pathId = r.ruleParams?.pathId ?? r.pathId;
            } else if (r.ruleType === "product_complete" && (r.ruleParams?.productId || r.productId)) {
              ruleParams.productId = r.ruleParams?.productId ?? r.productId;
            }

            await storage.createBadgeRule({
              badgeId: badge.badgeId,
              ruleType: r.ruleType,
              ruleParams,
            });
            rulesCreated++;
          }
        }

        created.push({ badge, rulesCreated });
      }

      res.status(201).json({
        imported: created.length,
        badges: created,
      });
      logAudit({ req, userId: authResult.userId, action: "import_badges", entityType: "badge", details: { importedCount: created.length } });
    } catch (error: any) {
      console.error("Import badges error:", error);
      if (error?.message?.includes("unique") || error?.code === "23505") {
        return res.status(409).json({ error: "A badge with this key already exists" });
      }
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Badge Analytics (must be before :id route)
  app.get("/api/cms/badges/analytics", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;

      // Get all badges
      const allBadges = await storage.getCMSBadges();
      
      // Get issuance counts per badge
      const badgeStats = await Promise.all(allBadges.map(async (badge: any) => {
        let issuedCount = 0;
        try {
          const deps = await storage.getBadgeDependencies(badge.badgeId);
          issuedCount = deps.issuedCount;
        } catch { /* table may not exist */ }
        return {
          badgeId: badge.badgeId,
          title: badge.title,
          category: badge.category,
          tier: badge.tier,
          points: badge.points,
          status: badge.status,
          issuedCount,
        };
      }));

      // Aggregate stats
      const totalBadges = allBadges.length;
      const publishedBadges = allBadges.filter((b: any) => b.status === "published").length;
      const totalIssued = badgeStats.reduce((sum, b) => sum + b.issuedCount, 0);
      
      const byCategory: Record<string, { count: number; issued: number }> = {};
      const byTier: Record<string, { count: number; issued: number }> = {};
      
      for (const b of badgeStats) {
        const cat = b.category || "uncategorized";
        if (!byCategory[cat]) byCategory[cat] = { count: 0, issued: 0 };
        byCategory[cat].count++;
        byCategory[cat].issued += b.issuedCount;

        const tier = b.tier || "untiered";
        if (!byTier[tier]) byTier[tier] = { count: 0, issued: 0 };
        byTier[tier].count++;
        byTier[tier].issued += b.issuedCount;
      }

      // Top badges by issuance
      const topBadges = [...badgeStats]
        .sort((a, b) => b.issuedCount - a.issuedCount)
        .slice(0, 10);

      res.json({
        totalBadges,
        publishedBadges,
        totalIssued,
        byCategory,
        byTier,
        topBadges,
        badges: badgeStats,
      });
    } catch (error: any) {
      console.error("Badge analytics error:", error);
      res.status(500).json({ error: "Failed to load badge analytics" });
    }
  });


  app.get("/api/cms/badges/:id", async (req, res) => {
    try {
      const badge = await storage.getCMSBadge(req.params.id);
      if (!badge) {
        return res.status(404).json({ error: "Badge not found" });
      }
      res.json(badge);
    } catch (error) {
      console.error("Get CMS badge error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/cms/badges/:id/status", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { id } = req.params;
      const { status } = req.body;
      const badge = await storage.updateCMSBadge(id, { status });
      if (!badge) {
        return res.status(404).json({ error: "Badge not found" });
      }
      logAudit({ req, userId: authResult.userId, action: "change_status", entityType: "badge", entityId: id, entityName: badge.title, details: { status } });
      res.json(badge);
    } catch (error) {
      console.error("Update CMS badge status error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.put("/api/cms/badges/:id", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const badge = await storage.updateCMSBadge(req.params.id, req.body);
      if (!badge) {
        return res.status(404).json({ error: "Badge not found" });
      }
      logAudit({ req, userId: authResult.userId, action: "update_badge", entityType: "badge", entityId: req.params.id, entityName: badge.title, details: req.body });
      res.json(badge);
    } catch (error) {
      console.error("Update CMS badge error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // ── AI Badge Generation ──────────────────────────────────────
  app.post("/api/cms/badges/ai-generate", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;

      const { scope, productId, pathId } = req.body;

      if (!scope || !['product', 'path'].includes(scope)) {
        return res.status(400).json({ error: "scope must be 'product' or 'path'" });
      }

      const { generateBadgesForProduct, generateBadgesForPath } = await import("../ai-badge-service");

      let badges;
      if (scope === 'product') {
        if (!productId) return res.status(400).json({ error: "productId is required for product scope" });
        badges = await generateBadgesForProduct(productId);
      } else {
        if (!pathId) return res.status(400).json({ error: "pathId is required for path scope" });
        badges = await generateBadgesForPath(pathId);
      }

      res.json({ badges, count: badges.length });
    } catch (error: any) {
      console.error("AI badge generation error:", error);
      if (error.message?.includes("OPENAI_API_KEY")) {
        return res.status(503).json({ error: error.message });
      }
      res.status(500).json({ error: error.message || "AI badge generation failed" });
    }
  });


  app.post("/api/cms/badges/ai-enhance", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;

      const { title, description, category, tier, entityContext } = req.body;
      if (!title) return res.status(400).json({ error: "title is required" });

      const { enhanceBadge } = await import("../ai-badge-service");
      const enhanced = await enhanceBadge({ title, description, category, tier }, entityContext);

      res.json(enhanced);
    } catch (error: any) {
      console.error("AI badge enhance error:", error);
      if (error.message?.includes("OPENAI_API_KEY")) {
        return res.status(503).json({ error: error.message });
      }
      res.status(500).json({ error: error.message || "AI badge enhancement failed" });
    }
  });


  // ========================================
  // ========================================
  // CMS CREDENTIAL RULES
  // ========================================

  // Get certification rules
  app.get("/api/cms/certifications/:certId/rules", async (req, res) => {
    try {
      const rules = await storage.getCertificationRules(req.params.certId);
      res.json(rules);
    } catch (error) {
      console.error("Get certification rules error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Create certification rule
  app.post("/api/cms/certifications/:certId/rules", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { ruleType, ruleParams } = req.body;
      const validRuleTypes = ["assessment_pass", "unit_complete", "path_complete", "product_complete"];
      const ruleTypesRequiringId = ["path_complete", "product_complete"];
      
      if (!ruleType) {
        return res.status(400).json({ error: "ruleType is required" });
      }
      if (!validRuleTypes.includes(ruleType)) {
        return res.status(400).json({ error: `Invalid ruleType. Must be one of: ${validRuleTypes.join(", ")}` });
      }
      
      // Validate ruleParams based on ruleType - some types require entity IDs
      const normalizedParams: Record<string, any> = {};
      if (ruleParams) {
        if (ruleType === "assessment_pass" && ruleParams.assessmentId) {
          normalizedParams.assessmentId = ruleParams.assessmentId;
        } else if (ruleType === "unit_complete" && ruleParams.unitId) {
          normalizedParams.unitId = ruleParams.unitId;
        } else if (ruleType === "path_complete" && ruleParams.pathId) {
          normalizedParams.pathId = ruleParams.pathId;
        } else if (ruleType === "product_complete" && ruleParams.productId) {
          normalizedParams.productId = ruleParams.productId;
        }
      }
      
      // Check if rule type requires entity ID
      if (ruleTypesRequiringId.includes(ruleType) && Object.keys(normalizedParams).length === 0) {
        return res.status(400).json({ error: `${ruleType} rule requires a specific entity ID` });
      }
      
      const rule = await storage.createCertificationRule({
        certId: req.params.certId,
        ruleType,
        ruleParams: normalizedParams,
      });
      res.json(rule);
    } catch (error) {
      console.error("Create certification rule error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Delete certification rule
  app.delete("/api/cms/certifications/:certId/rules/:ruleId", async (req, res) => {
    try {
      // Require admin role for deletion
      const authResult = await requireSystemRole(req, res, ['admin']);
      if (!authResult) return;
      
      await storage.deleteCertificationRule(req.params.ruleId);
      res.json({ success: true });
    } catch (error) {
      console.error("Delete certification rule error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Get badge rules
  app.get("/api/cms/badges/:badgeId/rules", async (req, res) => {
    try {
      const rules = await storage.getBadgeRules(req.params.badgeId);
      res.json(rules);
    } catch (error) {
      console.error("Get badge rules error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Create badge rule
  app.post("/api/cms/badges/:badgeId/rules", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { ruleType, ruleParams } = req.body;
      const validRuleTypes = ["assessment_pass", "unit_complete", "path_complete", "product_complete"];
      const ruleTypesRequiringId = ["path_complete", "product_complete"];
      
      if (!ruleType) {
        return res.status(400).json({ error: "ruleType is required" });
      }
      if (!validRuleTypes.includes(ruleType)) {
        return res.status(400).json({ error: `Invalid ruleType. Must be one of: ${validRuleTypes.join(", ")}` });
      }
      
      // Validate ruleParams based on ruleType - some types require entity IDs
      const normalizedParams: Record<string, any> = {};
      if (ruleParams) {
        if (ruleType === "assessment_pass" && ruleParams.assessmentId) {
          normalizedParams.assessmentId = ruleParams.assessmentId;
        } else if (ruleType === "unit_complete" && ruleParams.unitId) {
          normalizedParams.unitId = ruleParams.unitId;
        } else if (ruleType === "path_complete" && ruleParams.pathId) {
          normalizedParams.pathId = ruleParams.pathId;
        } else if (ruleType === "product_complete" && ruleParams.productId) {
          normalizedParams.productId = ruleParams.productId;
        }
      }
      
      // Check if rule type requires entity ID
      if (ruleTypesRequiringId.includes(ruleType) && Object.keys(normalizedParams).length === 0) {
        return res.status(400).json({ error: `${ruleType} rule requires a specific entity ID` });
      }
      
      const rule = await storage.createBadgeRule({
        badgeId: req.params.badgeId,
        ruleType,
        ruleParams: normalizedParams,
      });
      res.json(rule);
    } catch (error) {
      console.error("Create badge rule error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Delete badge rule
  app.delete("/api/cms/badges/:badgeId/rules/:ruleId", async (req, res) => {
    try {
      // Require admin role for deletion
      const authResult = await requireSystemRole(req, res, ['admin']);
      if (!authResult) return;
      
      await storage.deleteBadgeRule(req.params.ruleId);
      res.json({ success: true });
    } catch (error) {
      console.error("Delete badge rule error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Delete badge
  app.delete("/api/cms/badges/:id", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin']);
      if (!authResult) return;

      const { id } = req.params;
      const badge = await storage.getCMSBadge(id);
      if (!badge) {
        return res.status(404).json({ error: "Badge not found" });
      }

      // Check for issued badges
      const deps = await storage.getBadgeDependencies(id);
      if (deps.issuedCount > 0) {
        return res.status(409).json({
          error: `Cannot delete badge: ${deps.issuedCount} learner(s) have been awarded this badge. Remove issued badges first.`,
        });
      }

      const deleted = await storage.deleteCMSBadge(id);
      if (!deleted) {
        return res.status(404).json({ error: "Badge not found" });
      }
      res.json({ message: "Badge deleted" });
    } catch (error) {
      console.error("Delete CMS badge error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Delete certification
  app.delete("/api/cms/certifications/:id", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin']);
      if (!authResult) return;

      const { id } = req.params;
      const cert = await storage.getCMSCertification(id);
      if (!cert) {
        return res.status(404).json({ error: "Certification not found" });
      }

      // Check for issued certifications
      const deps = await storage.getCertificationDependencies(id);
      if (deps.issuedCount > 0) {
        return res.status(409).json({
          error: `Cannot delete certification: ${deps.issuedCount} learner(s) have been issued this certification. Remove issued certifications first.`,
        });
      }

      const deleted = await storage.deleteCMSCertification(id);
      if (!deleted) {
        return res.status(404).json({ error: "Certification not found" });
      }
      res.json({ message: "Certification deleted" });
    } catch (error) {
      console.error("Delete CMS certification error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.get("/api/certificates/:certificateId/download", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      const { certificateId } = req.params;
      const asset = await storage.getCertificateAsset(certificateId);
      if (!asset) {
        return res.status(404).json({ error: "Certificate asset not found" });
      }
      res.json({ downloadUrl: asset.fileUrl || asset.filePath, verificationUrl: asset.verificationUrl });
    } catch (error) {
      console.error("Get certificate download error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Server-side certificate PDF generation
  app.get("/api/certifications/:issuedId/pdf", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }
      const { issuedId } = req.params;

      // Get the issued certification
      const issued = await db.select().from(issuedCertifications)
        .where(eq(issuedCertifications.issuedId, issuedId))
        .limit(1);
      if (issued.length === 0) {
        return res.status(404).json({ error: "Issued certification not found" });
      }
      const ic = issued[0];

      // Verify the requesting user owns this certification
      if (ic.userId !== userId) {
        return res.status(403).json({ error: "Not authorized" });
      }

      // Get the certification definition (for template info)
      const cert = await storage.getCMSCertification(ic.certId);
      if (!cert) {
        return res.status(404).json({ error: "Certification definition not found" });
      }

      // Get user info
      const userRecord = await storage.getUser(userId);
      const learnerName = userRecord?.name || "Learner";

      // Build template config
      const { generateCertificatePDF } = await import("../certificate-pdf");
      const templateId = (cert as any).templateId || "minimal-clean";
      const templateConfig = (cert as any).templateConfig || {};
      
      // Merge with defaults
      const defaultConfig = {
        primaryColor: "#111827",
        accentColor: "#6b7280",
        fontFamily: "'Inter', sans-serif",
        organizationName: "LearnHub Academy",
        organizationLogoUrl: "",
        signatoryName: "",
        signatoryTitle: "",
        signatorySignatureUrl: "",
        secondSignatoryName: "",
        secondSignatoryTitle: "",
        secondSignatorySignatureUrl: "",
        showQrCode: true,
        showExpiry: true,
        showVerifyUrl: true,
        borderStyle: "thin-rule" as const,
        customHeaderText: "CERTIFICATE OF COMPLETION",
      };
      const finalConfig = { ...defaultConfig, ...templateConfig };

      const issuedDate = ic.issuedAt
        ? new Date(ic.issuedAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })
        : new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });

      const expiresDate = ic.expiresAt
        ? new Date(ic.expiresAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })
        : null;

      const { buffer, hash } = await generateCertificatePDF(templateId, finalConfig, {
        learnerName,
        certificationTitle: cert.title,
        certificateNumber: ic.certificateNumber || "N/A",
        issuedDate,
        expiresDate,
        organizationName: finalConfig.organizationName,
      });

      // Update the issued certification with the PDF hash
      await db.update(issuedCertifications)
        .set({ pdfHash: hash })
        .where(eq(issuedCertifications.issuedId, issuedId));

      // Send PDF
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", `attachment; filename="certificate-${ic.certificateNumber || issuedId}.pdf"`);
      res.setHeader("Content-Length", buffer.length);
      res.setHeader("X-PDF-Hash", hash);
      res.send(buffer);
    } catch (error) {
      console.error("Certificate PDF generation error:", error);
      res.status(500).json({ error: "Failed to generate certificate PDF" });
    }
  });


  // CMS preview certificate PDF (sample data)
  app.post("/api/cms/certifications/:id/preview-pdf", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;

      const cert = await storage.getCMSCertification(req.params.id);
      if (!cert) {
        return res.status(404).json({ error: "Certification not found" });
      }

      const { generateCertificatePDF } = await import("../certificate-pdf");
      const templateId = (cert as any).templateId || "minimal-clean";
      const templateConfig = (cert as any).templateConfig || {};

      const defaultConfig = {
        primaryColor: "#111827",
        accentColor: "#6b7280",
        fontFamily: "'Inter', sans-serif",
        organizationName: "LearnHub Academy",
        organizationLogoUrl: "",
        signatoryName: "",
        signatoryTitle: "",
        signatorySignatureUrl: "",
        secondSignatoryName: "",
        secondSignatoryTitle: "",
        secondSignatorySignatureUrl: "",
        showQrCode: true,
        showExpiry: true,
        showVerifyUrl: true,
        borderStyle: "thin-rule" as const,
        customHeaderText: "CERTIFICATE OF COMPLETION",
      };
      const finalConfig = { ...defaultConfig, ...templateConfig };

      const { buffer } = await generateCertificatePDF(templateId, finalConfig, {
        learnerName: "Priya Sharma",
        certificationTitle: cert.title,
        certificateNumber: "CERT-PREVIEW-2026",
        issuedDate: "March 11, 2026",
        expiresDate: cert.validityDays ? "March 11, 2027" : null,
        organizationName: finalConfig.organizationName,
      });

      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", `inline; filename="preview-${cert.certKey}.pdf"`);
      res.setHeader("Content-Length", buffer.length);
      res.send(buffer);
    } catch (error) {
      console.error("Certificate preview PDF error:", error);
      res.status(500).json({ error: "Failed to generate preview PDF" });
    }
  });
}
