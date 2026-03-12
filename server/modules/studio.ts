import type { Express, Request, Response } from "express";
import { storage } from "../storage";
import { db } from "../db";
import { eq, and, inArray, like } from "drizzle-orm";
import { cmsModuleUnits, cmsBadges, cmsAssessments, cmsQuestions, cmsUnitAssessments, cmsLearningUnits, cmsUnitSkills, cmsProductTopics, cmsStudioImports, scormPackages } from "@shared/schema";
import { requireSystemRole } from "../helpers";
import { logAudit } from "../audit";
import { extractScormPackage } from "../scorm-processor";

const STUDIO_API_URL = (process.env.STUDIO_API_URL || "").replace(/\/$/, "");
const STUDIO_API_KEY = process.env.STUDIO_API_KEY || "";

async function studioFetch(path: string) {
  if (!STUDIO_API_URL) throw new Error("STUDIO_API_URL is not configured. Set it in your environment variables.");
  if (!STUDIO_API_KEY) throw new Error("STUDIO_API_KEY is not configured. Set it in your environment variables.");
  const url = `${STUDIO_API_URL}${path}`;
  const resp = await fetch(url, {
    headers: { "Authorization": `Bearer ${STUDIO_API_KEY}` },
  });
  if (!resp.ok) {
    const body = await resp.text().catch(() => "");
    throw new Error(`Studio API error ${resp.status}: ${body}`);
  }
  return resp.json();
}

async function makeUniqueKey(
  baseKey: string,
  table: any,
  keyColumn: any,
): Promise<string> {
  const existing = await db.select({ key: keyColumn }).from(table).where(like(keyColumn, `${baseKey}%`));
  const existingKeys = new Set(existing.map((r: any) => r.key));
  if (!existingKeys.has(baseKey)) return baseKey;
  let suffix = 2;
  while (existingKeys.has(`${baseKey}-${suffix}`)) suffix++;
  return `${baseKey}-${suffix}`;
}

export function registerStudioRoutes(app: Express) {

  // List Studio projects
  app.get("/api/cms/studio/projects", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ["admin", "author"]);
      if (!authResult) return;

      const { status = "published", search, page, limit } = req.query;
      const params = new URLSearchParams();
      if (status) params.set("status", String(status));
      if (search) params.set("search", String(search));
      if (page) params.set("page", String(page));
      if (limit) params.set("limit", String(limit));

      const data = await studioFetch(`/api/v1/projects?${params.toString()}`);

      // Annotate each project with import status from our DB (batch query)
      const projects = data.projects || data;
      const studioIds = projects.map((p: any) => p.vvid || p.projectId).filter(Boolean);
      const existingImports = studioIds.length > 0
        ? await db.select().from(cmsStudioImports).where(inArray(cmsStudioImports.studioProjectId, studioIds))
        : [];
      const importMap = new Map(existingImports.map((imp: any) => [imp.studioProjectId, imp]));

      for (const proj of projects) {
        const studioId = proj.vvid || proj.projectId;
        proj.vvid = studioId;
        const existing = importMap.get(studioId);
        proj.importedToLMS = !!existing;
        proj.importedVersion = existing?.studioVersion || null;
        proj.importStatus = existing?.importStatus || null;
        proj.existingUnitId = existing?.unitId || null;
      }
      res.json(data);
    } catch (error: any) {
      console.error("Studio projects list error:", error);
      if (error.message?.includes("not configured")) {
        return res.status(503).json({ error: error.message });
      }
      res.status(500).json({ error: "Failed to fetch Studio projects" });
    }
  });


  // Get single Studio project export
  app.get("/api/cms/studio/projects/:projectId/export", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ["admin", "author"]);
      if (!authResult) return;

      const data = await studioFetch(`/api/v1/projects/${encodeURIComponent(req.params.projectId)}/export`);
      res.json(data);
    } catch (error: any) {
      console.error("Studio project export error:", error);
      res.status(500).json({ error: "Failed to fetch Studio project" });
    }
  });


  // Preview import — fetches Studio data, runs AI taxonomy + badge, returns preview (NO DB writes)
  app.post("/api/cms/studio/import/preview", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ["admin", "author"]);
      if (!authResult) return;

      const { productId, moduleId, studioProjectIds, createNewUnit = true, existingUnitId, unitTitle } = req.body;

      if (!productId || !moduleId || !Array.isArray(studioProjectIds) || studioProjectIds.length === 0) {
        return res.status(400).json({ error: "productId, moduleId, and studioProjectIds[] are required" });
      }

      // Validate product and module exist
      const product = await storage.getCMSProduct(productId);
      if (!product) return res.status(404).json({ error: "Product not found" });
      const module_ = await storage.getCMSModule(moduleId);
      if (!module_) return res.status(404).json({ error: "Module not found" });

      // Check for duplicate imports
      for (const pid of studioProjectIds) {
        const existing = await storage.getStudioImportByProjectId(pid);
        if (existing && existing.importStatus === "completed") {
          return res.status(409).json({
            error: `Studio project "${pid}" has already been imported as unit "${existing.unitId}"`,
            existingImport: existing,
          });
        }
      }

      // Fetch exports from Studio
      const studioExports: any[] = [];
      for (const pid of studioProjectIds) {
        const exp = await studioFetch(`/api/v1/projects/${encodeURIComponent(pid)}/export`);
        studioExports.push(exp);
      }

      // Merge context from all projects
      const mergedTitle = unitTitle || studioExports.map(e => e.title).join(" + ");
      const mergedDuration = studioExports.reduce((sum: number, e: any) => sum + (e.estimatedDurationMins || 0), 0);
      const mergedDescription = studioExports.map(e => e.description).filter(Boolean).join(". ");
      const firstDifficulty = studioExports[0]?.difficulty || "beginner";

      // Build blocks preview
      const blocks: any[] = [];
      let blockIndex = 0;

      // Intro block — use Studio's introContent if provided, otherwise auto-generate from context
      const allObjectivesForIntro = studioExports.flatMap((e: any) => e.context?.learningObjectives || []);
      let introContent = studioExports[0]?.introContent;
      if (!introContent && (allObjectivesForIntro.length > 0 || mergedDescription)) {
        const objectivesHtml = allObjectivesForIntro.length > 0
          ? `<h3>What You'll Learn</h3><ul>${allObjectivesForIntro.map((o: string) => `<li>${o}</li>`).join("")}</ul>`
          : "";
        const descHtml = mergedDescription ? `<p>${mergedDescription}</p>` : "";
        introContent = `${objectivesHtml}${descHtml}`;
      }
      if (introContent) {
        blocks.push({
          action: "create",
          blockType: "rich_text",
          orderIndex: blockIndex++,
          preview: introContent.substring(0, 200) + (introContent.length > 200 ? "..." : ""),
          contentData: { format: "rich_text", content: introContent },
        });
      }

      // SCORM blocks — one per project
      const scormAssets: any[] = [];
      for (const exp of studioExports) {
        if (exp.scorm?.zipUrl) {
          const studioId = exp.vvid || exp.projectId;
          blocks.push({
            action: "create",
            blockType: "scorm",
            orderIndex: blockIndex++,
            studioProject: exp.title,
            studioProjectId: studioId,
            durationMins: exp.estimatedDurationMins,
            totalSlides: exp.totalSlides || null,
            scormVersion: exp.scorm.version,
          });
          const safeTitle = exp.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
          scormAssets.push({
            action: "create",
            studioProjectId: studioId,
            fileName: `${safeTitle}-scorm.zip`,
            zipUrl: exp.scorm.zipUrl,
            scormVersion: exp.scorm.version,
            launchUrl: exp.scorm.launchUrl,
            fileSizeBytes: exp.scorm.fileSizeBytes || null,
            totalSlides: exp.totalSlides || null,
            estimatedDurationMins: exp.estimatedDurationMins || null,
          });
        }
      }

      // Assessment preview — merge questions from all projects
      let assessmentPreview = null;
      const allQuestions: any[] = [];
      for (const exp of studioExports) {
        if (exp.assessment?.questions?.length) {
          allQuestions.push(...exp.assessment.questions);
        }
      }
      if (allQuestions.length > 0) {
        const firstAssessment = studioExports.find(e => e.assessment)?.assessment;
        assessmentPreview = {
          action: "create",
          title: `${mergedTitle} Assessment`,
          questionCount: allQuestions.length,
          passingScore: firstAssessment?.passingScore || 80,
          timeLimit: firstAssessment?.timeLimit || null,
          shuffleQuestions: firstAssessment?.shuffleQuestions ?? true,
          shuffleOptions: firstAssessment?.shuffleOptions ?? true,
          questions: allQuestions.map(q => ({
            text: q.question || q.questionText,
            type: q.type,
            difficulty: q.difficulty,
            options: q.options || q.answers || [],
            correctAnswer: q.correctAnswer ?? q.correct ?? null,
            explanation: q.explanation || null,
          })),
        };
      }

      // Taxonomy — AI-powered or fallback
      let taxonomyPreview = null;
      try {
        const existingTopics = await storage.getCMSTopics();
        const existingSkills = await storage.getCMSSkills();
        const existingCategories = await storage.getCMSSkillCategories();

        // Build content context from all projects
        const allObjectives = studioExports.flatMap(e => e.context?.learningObjectives || []);
        const allSlideTopics = studioExports.flatMap(e => e.context?.slideTopics || []);
        const allNarration = studioExports.map(e => e.context?.narrationText || "").filter(Boolean).join(" ");
        const allKeyTerms = studioExports.flatMap(e => e.context?.keyTerms || []);
        const assessmentTopics = allQuestions.map(q => q.question || q.questionText).slice(0, 10);

        const hasRichContext = allObjectives.length > 0 || allNarration.length > 100 || allSlideTopics.length > 0;

        if (hasRichContext && process.env.OPENAI_API_KEY) {
          const { generateTaxonomy } = await import("../ai-taxonomy-service");
          taxonomyPreview = await generateTaxonomy(
            {
              title: mergedTitle,
              description: mergedDescription,
              difficulty: firstDifficulty,
              learningObjectives: allObjectives,
              slideTopics: allSlideTopics,
              narrationText: allNarration,
              keyTerms: allKeyTerms,
              assessmentTopics,
            },
            existingTopics.map((t: any) => ({ topicId: t.topicId, name: t.name, topicKey: t.topicKey })),
            existingSkills.map((s: any) => ({ skillId: s.skillId, name: s.name, skillKey: s.skillKey, categoryId: s.categoryId })),
            existingCategories.map((c: any) => ({ categoryId: c.categoryId, name: c.name, categoryKey: c.categoryKey })),
          );
        } else {
          // Fallback: use Studio's suggestedTaxonomy
          const sugTopics = studioExports.flatMap(e => e.suggestedTaxonomy?.topics || []);
          const sugSkills = studioExports.flatMap(e => e.suggestedTaxonomy?.skills || [])
            .map((s: any) => typeof s === "string" ? { name: s } : s);
          const sugTags = studioExports.flatMap(e => e.suggestedTaxonomy?.tags || []);
          if (sugTopics.length > 0 || sugSkills.length > 0) {
            const { matchTaxonomyWithoutAI } = await import("../ai-taxonomy-service");
            taxonomyPreview = matchTaxonomyWithoutAI(
              sugTopics,
              sugSkills,
              sugTags,
              existingTopics.map((t: any) => ({ topicId: t.topicId, name: t.name, topicKey: t.topicKey })),
              existingSkills.map((s: any) => ({ skillId: s.skillId, name: s.name, skillKey: s.skillKey, categoryId: s.categoryId })),
              existingCategories.map((c: any) => ({ categoryId: c.categoryId, name: c.name, categoryKey: c.categoryKey })),
            );
          }
        }
      } catch (taxError: any) {
        console.warn("Taxonomy generation failed, skipping:", taxError.message);
      }

      // Badge preview — AI-enhanced or from Studio hints
      let badgePreview = null;
      try {
        const studioHint = studioExports[0]?.suggestedBadge;
        const badgeTitle = studioHint?.title || `${mergedTitle} Certified`;
        const tierMap: Record<string, string> = { beginner: "bronze", intermediate: "silver", advanced: "gold" };
        const badgeTier = studioHint?.tier || tierMap[firstDifficulty] || "bronze";
        const tierPoints: Record<string, number> = { bronze: 100, silver: 250, gold: 500, platinum: 1000 };

        if (process.env.OPENAI_API_KEY) {
          const { enhanceBadge } = await import("../ai-badge-service");
          const enhanced = await enhanceBadge(
            { title: badgeTitle, description: studioHint?.description || mergedDescription, tier: badgeTier },
            `Unit: ${mergedTitle}. Module: ${module_.title}. Product: ${product.title}.`
          );
          badgePreview = {
            action: "create",
            title: enhanced.title || badgeTitle,
            badgeKey: enhanced.badgeKey || badgeTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
            description: enhanced.description || studioHint?.description || `Completed: ${mergedTitle}`,
            tier: enhanced.tier || badgeTier,
            category: enhanced.category || "domain_mastery",
            shape: enhanced.shape || "seal",
            colors: enhanced.colors || ["#1a365d", "#63b3ed"],
            points: enhanced.points || tierPoints[badgeTier] || 100,
            rules: ["unit_complete", "assessment_pass"],
          };
        } else {
          badgePreview = {
            action: "create",
            title: badgeTitle,
            badgeKey: badgeTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
            description: studioHint?.description || `Completed: ${mergedTitle}`,
            tier: badgeTier,
            category: "domain_mastery",
            shape: "seal",
            colors: ["#1a365d", "#63b3ed"],
            points: tierPoints[badgeTier] || 100,
            rules: ["unit_complete", "assessment_pass"],
          };
        }
      } catch (badgeError: any) {
        console.warn("Badge preview generation failed, skipping:", badgeError.message);
      }

      // Module link — compute next order index
      const { cmsModuleUnits } = await import("@shared/schema");
      const { eq: eq2 } = await import("drizzle-orm");
      const existingLinks = await db.select().from(cmsModuleUnits).where(eq2(cmsModuleUnits.moduleId, moduleId));
      const nextOrderIndex = existingLinks.length > 0
        ? Math.max(...existingLinks.map(l => l.orderIndex)) + 1
        : 0;

      // Build summary
      const newTopics = taxonomyPreview?.topics.filter(t => t.action === "create_new").length || 0;
      const reusedTopics = taxonomyPreview?.topics.filter(t => t.action === "reuse").length || 0;
      const newSkills = taxonomyPreview?.skills.filter(s => s.action === "create_new").length || 0;
      const reusedSkills = taxonomyPreview?.skills.filter(s => s.action === "reuse").length || 0;

      const preview = {
        learningUnit: {
          action: createNewUnit ? "create" : "update",
          title: mergedTitle,
          contentKey: mergedTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
          unitType: "video",
          difficulty: firstDifficulty,
          estimatedDurationMins: mergedDuration,
          summary: mergedDescription,
          ...(existingUnitId && { existingUnitId }),
        },
        blocks,
        moduleLink: {
          action: "create",
          moduleName: module_.title,
          productName: product.title,
          nextOrderIndex,
        },
        assessment: assessmentPreview,
        badge: badgePreview,
        taxonomy: taxonomyPreview,
        scormAssets,
        studioProjects: studioExports.map(e => ({
          projectId: e.vvid || e.projectId,
          title: e.title,
          version: e.version,
        })),
        summary: {
          totalEntitiesCreated:
            1 + // unit
            blocks.length +
            scormAssets.length * 2 + // asset + scorm package
            (assessmentPreview ? 1 + (assessmentPreview.questionCount || 0) : 0) +
            (badgePreview ? 1 + (badgePreview.rules?.length || 0) : 0) +
            newTopics + newSkills,
          breakdown: {
            learningUnit: 1,
            unitBlocks: blocks.length,
            scormAssets: scormAssets.length,
            scormPackages: scormAssets.length,
            assessment: assessmentPreview ? 1 : 0,
            assessmentQuestions: assessmentPreview?.questionCount || 0,
            badge: badgePreview ? 1 : 0,
            badgeRules: badgePreview?.rules?.length || 0,
            topics: newTopics,
            skills: newSkills,
            topicLinks: (taxonomyPreview?.topics.length || 0),
            skillLinks: (taxonomyPreview?.skills.length || 0),
          },
          reusedEntities: {
            topics: reusedTopics,
            skills: reusedSkills,
          },
        },
      };

      res.json({ preview });
    } catch (error: any) {
      console.error("Studio import preview error:", error);
      res.status(500).json({ error: error.message || "Failed to generate import preview" });
    }
  });


  // Confirm import — executes the full transaction
  app.post("/api/cms/studio/import/confirm", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ["admin", "author"]);
      if (!authResult) return;

      const { productId, moduleId, studioProjectIds, preview, overrides } = req.body;

      if (!productId || !moduleId || !preview || !Array.isArray(studioProjectIds)) {
        return res.status(400).json({ error: "productId, moduleId, studioProjectIds, and preview are required" });
      }

      // SSE setup — stream progress events to the client
      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");
      res.flushHeaders();

      const sendProgress = (step: number, label: string, detail?: string) => {
        res.write(`data: ${JSON.stringify({ type: "progress", step, label, detail })}\n\n`);
      };
      const sendComplete = (data: any) => {
        res.write(`data: ${JSON.stringify({ type: "complete", ...data })}\n\n`);
        res.end();
      };
      const sendError = (message: string) => {
        res.write(`data: ${JSON.stringify({ type: "error", error: message })}\n\n`);
        res.end();
      };

      sendProgress(0, "Validating import request", "Checking for duplicates...");

      // Re-check duplicate
      for (const pid of studioProjectIds) {
        const existing = await storage.getStudioImportByProjectId(pid);
        if (existing && existing.importStatus === "completed") {
          return sendError(`Studio project "${pid}" already imported`);
        }
      }

      const product = await storage.getCMSProduct(productId);
      if (!product) return sendError("Product not found");
      const module_ = await storage.getCMSModule(moduleId);
      if (!module_) return sendError("Module not found");

      const unitPreview = preview.learningUnit;
      const { extractScormPackage } = await import("../scorm-processor");

      // Apply overrides
      const finalTitle = overrides?.unitTitle || unitPreview.title;
      const finalDifficulty = overrides?.difficulty || unitPreview.difficulty;
      const finalSummary = overrides?.summary || unitPreview.summary;
      const skipBadge = overrides?.skipBadge === true;
      const skipAssessment = overrides?.skipAssessment === true;
      const removedTopics = new Set(overrides?.removedTopics || []);
      const removedSkills = new Set(overrides?.removedSkills || []);

      const results: any = { unitId: null, blockIds: [], scormPackageIds: [], assessmentId: null, badgeId: null, topicIds: [], skillIds: [], importIds: [] };

      // Fetch full Studio exports early — we need them for context preservation + assessment questions
      sendProgress(0, "Fetching Studio exports", "Retrieving full project data...");
      const studioExports: any[] = [];
      for (const pid of studioProjectIds) {
        const exp = await studioFetch(`/api/v1/projects/${encodeURIComponent(pid)}/export`);
        studioExports.push(exp);
      }

      // Extract rich context for persistence
      const studioContext = {
        learningObjectives: studioExports.flatMap((e: any) => e.context?.learningObjectives || []),
        slideTopics: studioExports.flatMap((e: any) => e.context?.slideTopics || []),
        narrationText: studioExports.map((e: any) => e.context?.narrationText || "").filter(Boolean).join("\n\n"),
        keyTerms: studioExports.flatMap((e: any) => e.context?.keyTerms || []),
        thumbnail: studioExports[0]?.thumbnail || null,
        assessmentDescription: studioExports.find((e: any) => e.assessment?.description)?.assessment?.description || null,
        suggestedTaxonomy: studioExports[0]?.suggestedTaxonomy || null,
        suggestedBadge: studioExports[0]?.suggestedBadge || null,
        studioCreatedAt: studioExports[0]?.createdAt || null,
        studioUpdatedAt: studioExports[0]?.updatedAt || null,
        studioPublishedAt: studioExports[0]?.publishedAt || null,
      };

      // 1) Create or find Learning Unit
      sendProgress(1, "Creating Learning Unit", `"${finalTitle}"`);
      let unitId: string;
      if (unitPreview.action === "update" && unitPreview.existingUnitId) {
        unitId = unitPreview.existingUnitId;
        await storage.updateCMSLearningUnit(unitId, {
          estimatedDurationMins: (unitPreview.estimatedDurationMins || 0),
        });
      } else {
        const baseContentKey = unitPreview.contentKey || finalTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
        const contentKey = await makeUniqueKey(baseContentKey, cmsLearningUnits, cmsLearningUnits.contentKey);
        const newUnit = await storage.createCMSLearningUnit({
          title: finalTitle,
          contentKey,
          summary: finalSummary,
          unitType: "video",
          difficulty: finalDifficulty,
          estimatedDurationMins: unitPreview.estimatedDurationMins,
          status: "draft",
          createdBy: authResult.userId,
          updatedBy: authResult.userId,
        });
        unitId = newUnit.unitId;

        // Link unit to module
        const { cmsModuleUnits } = await import("@shared/schema");
        await db.insert(cmsModuleUnits).values({
          moduleId,
          unitId,
          orderIndex: preview.moduleLink.nextOrderIndex,
          isRequired: true,
        } as any);
      }
      results.unitId = unitId;

      // Persist rich context as structured data on the unit
      const unitResources: Record<string, any> = {};
      if (studioContext.learningObjectives.length > 0) {
        unitResources.learningObjectives = studioContext.learningObjectives;
      }
      if (studioContext.keyTerms.length > 0) {
        unitResources.keyTerms = studioContext.keyTerms;
      }
      if (studioContext.narrationText) {
        unitResources.narrationText = studioContext.narrationText;
      }
      if (studioContext.slideTopics.length > 0) {
        unitResources.slideTopics = studioContext.slideTopics;
      }
      if (studioContext.thumbnail) {
        unitResources.studioThumbnailUrl = studioContext.thumbnail;
      }
      if (Object.keys(unitResources).length > 0) {
        await storage.updateCMSLearningUnit(unitId, { resources: unitResources });
      }

      // 2) Create blocks — intro + SCORM blocks
      sendProgress(2, "Creating content blocks", `${(preview.blocks || []).length} block(s)`);
      const existingBlocks = await storage.getCMSUnitBlocks(unitId);
      let blockOrder = existingBlocks.length > 0
        ? Math.max(...existingBlocks.map(b => b.orderIndex)) + 1
        : 0;

      for (const block of (preview.blocks || [])) {
        if (block.blockType === "rich_text") {
          const created = await storage.createCMSUnitBlock({
            unitId,
            blockType: "rich_text",
            orderIndex: blockOrder++,
            contentData: block.contentData || { format: "rich_text", content: block.preview },
          });
          results.blockIds.push(created.blockId);
        } else if (block.blockType === "scorm") {
          const scormInfo = (preview.scormAssets || []).find((s: any) => s.studioProjectId === block.studioProjectId);
          if (!scormInfo?.zipUrl) continue;

          // Download SCORM zip
          sendProgress(2, "Downloading SCORM package", block.studioProject);
          const zipResp = await fetch(scormInfo.zipUrl);
          if (!zipResp.ok) throw new Error(`Failed to download SCORM zip from ${scormInfo.zipUrl}`);
          const arrayBuf = await zipResp.arrayBuffer();
          const zipBuffer = Buffer.from(arrayBuf);

          // Create asset record
          const projectTitle = block.studioProject || block.studioProjectId;
          const safeProjectName = projectTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
          const assetFileName = scormInfo.fileName || `${safeProjectName}-scorm.zip`;
          const asset = await storage.createCMSAsset({
            name: assetFileName,
            originalFilename: assetFileName,
            fileType: "application/zip",
            category: "scorm",
            url: scormInfo.zipUrl,
            sizeBytes: scormInfo.fileSizeBytes || zipBuffer.length,
            uploadedBy: authResult.userId,
          });

          // Extract and process SCORM
          const { extractedPath, manifest } = await extractScormPackage(zipBuffer);

          // Create SCORM package record
          const pkg = await storage.createScormPackage({
            assetId: asset.assetId,
            title: manifest.title || block.studioProject,
            description: manifest.description,
            scormVersion: manifest.scormVersion || scormInfo.scormVersion || "1.2",
            launchUrl: manifest.launchUrl,
            extractedPath,
            manifestData: manifest as any,
            totalSlides: scormInfo.totalSlides || null,
            estimatedDurationMins: scormInfo.estimatedDurationMins || block.durationMins || null,
            processedBy: authResult.userId,
            status: "ready",
          });
          results.scormPackageIds.push(pkg.packageId);

          // Create SCORM block in unit
          const scormBlock = await storage.createCMSUnitBlock({
            unitId,
            blockType: "scorm",
            orderIndex: blockOrder++,
            contentData: {
              packageId: pkg.packageId,
              assetId: asset.assetId,
              title: block.studioProject,
              durationMins: block.durationMins,
            },
            assetId: asset.assetId,
          });
          results.blockIds.push(scormBlock.blockId);
        }
      }

      // 3) Create Assessment (if not skipped)
      if (!skipAssessment && preview.assessment && preview.assessment.questions?.length > 0) {
        sendProgress(3, "Building assessment", `${preview.assessment.questions.length} question(s)`);
        const typeMap: Record<string, string> = {
          mcq: "single_choice",
          "multi-select": "multi_choice",
          "true-false": "true_false",
          "fill-blank": "fill_blank",
          match: "matching",
          "short-answer": "short_answer",
        };

        // Use already-fetched studio exports for questions
        const fullQuestions: any[] = [];
        for (const exp of studioExports) {
          if (exp.assessment?.questions) fullQuestions.push(...exp.assessment.questions);
        }

        const baseAssessmentKey = `${finalTitle}-assessment`.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
        const assessmentKey = await makeUniqueKey(baseAssessmentKey, cmsAssessments, cmsAssessments.assessmentKey);

        const assessment = await storage.createCMSAssessment({
          title: preview.assessment.title || `${finalTitle} Assessment`,
          assessmentKey,
          description: studioContext.assessmentDescription || null,
          assessmentType: "quiz",
          passScorePercent: preview.assessment.passingScore || 80,
          timeLimitMins: preview.assessment.timeLimit || null,
          shuffleQuestions: preview.assessment.shuffleQuestions ?? true,
          shuffleOptions: preview.assessment.shuffleOptions ?? true,
          maxAttempts: 3,
          createdBy: authResult.userId,
          updatedBy: authResult.userId,
        });
        results.assessmentId = assessment.assessmentId;

        for (let idx = 0; idx < fullQuestions.length; idx++) {
          const q = fullQuestions[idx];
          const dbType = typeMap[q.type] || q.type;
          const baseQuestionKey = `${assessmentKey}-q${idx + 1}`;
          const questionKey = await makeUniqueKey(baseQuestionKey, cmsQuestions, cmsQuestions.questionKey);

          const metadata: Record<string, any> = {};
          if (q.difficulty) metadata.difficulty = q.difficulty;
          if (q.blankAnswer) metadata.blankAnswer = q.blankAnswer;
          if (q.acceptableAnswers) metadata.acceptableAnswers = q.acceptableAnswers;
          if (q.matchPairs) metadata.matchPairs = q.matchPairs;
          if (q.modelAnswer) metadata.modelAnswer = q.modelAnswer;

          const question = await storage.createCMSQuestion({
            questionKey,
            questionType: dbType,
            questionText: q.question || q.questionText || "",
            explanation: q.explanation || null,
            difficulty: q.difficulty || null,
            points: q.marks || q.points || 1,
            metadata,
          });

          if (Array.isArray(q.options)) {
            for (let oi = 0; oi < q.options.length; oi++) {
              const opt = q.options[oi];
              await storage.createCMSQuestionOption({
                questionId: question.questionId,
                optionText: opt.text || opt.optionText || String(opt),
                isCorrect: opt.correct ?? opt.isCorrect ?? false,
                orderIndex: oi,
              });
            }
          }

          await storage.addQuestionToAssessment({
            assessmentId: assessment.assessmentId,
            questionId: question.questionId,
            orderIndex: idx,
          });
        }

        // Link assessment to unit
        const { cmsUnitAssessments } = await import("@shared/schema");
        await db.insert(cmsUnitAssessments).values({
          unitId,
          assessmentId: assessment.assessmentId,
          assessmentPosition: "end",
          isRequired: true,
        } as any);
      }

      // 4) Create Badge (if not skipped)
      if (!skipBadge && preview.badge) {
        sendProgress(4, "Creating achievement badge", preview.badge.title);
        const badge = await storage.createCMSBadge({
          title: preview.badge.title,
          badgeKey: await makeUniqueKey(
            preview.badge.badgeKey || preview.badge.title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
            cmsBadges, cmsBadges.badgeKey
          ),
          description: preview.badge.description,
          category: preview.badge.category || "domain_mastery",
          tier: preview.badge.tier || "bronze",
          shape: preview.badge.shape || "seal",
          colors: preview.badge.colors || ["#1a365d", "#63b3ed"],
          points: preview.badge.points || 100,
          status: "published",
        });
        results.badgeId = badge.badgeId;

        await storage.createBadgeRule({
          badgeId: badge.badgeId,
          ruleType: "unit_complete",
          ruleParams: { unitId },
        });

        if (results.assessmentId) {
          await storage.createBadgeRule({
            badgeId: badge.badgeId,
            ruleType: "assessment_pass",
            ruleParams: { assessmentId: results.assessmentId },
          });
        }
      }

      // 5) Create Taxonomy (topics, skills, links)
      if (preview.taxonomy) {
        const topicCount = (preview.taxonomy.topics || []).length;
        const skillCount = (preview.taxonomy.skills || []).length;
        sendProgress(5, "Linking taxonomy", `${topicCount} topic(s), ${skillCount} skill(s)`);
        const { cmsUnitTopics, cmsProductTopics, cmsUnitSkills } = await import("@shared/schema");

        for (const topic of (preview.taxonomy.topics || [])) {
          if (removedTopics.has(topic.name)) continue;

          let topicId: string;
          if (topic.action === "reuse" && topic.existingId) {
            topicId = topic.existingId;
          } else {
            const created = await storage.createCMSTopic({
              name: topic.name,
              topicKey: topic.topicKey,
              description: topic.description,
            });
            topicId = created.topicId;
          }
          results.topicIds.push(topicId);

          try { await storage.addTopicToUnit(unitId, topicId); } catch { /* duplicate link */ }
          try { await storage.addTopicToProduct(productId, topicId); } catch { /* duplicate link */ }
        }

        for (const skill of (preview.taxonomy.skills || [])) {
          if (removedSkills.has(skill.name)) continue;

          let categoryId: string | null = null;
          if (skill.existingCategoryId) {
            categoryId = skill.existingCategoryId;
          } else if (skill.category && skill.categoryKey) {
            try {
              const created = await storage.createCMSSkillCategory({
                name: skill.category,
                categoryKey: skill.categoryKey,
              });
              categoryId = created.categoryId;
            } catch {
              const cats = await storage.getCMSSkillCategories();
              const found = cats.find((c: any) => c.categoryKey === skill.categoryKey);
              if (found) categoryId = found.categoryId;
            }
          }

          let skillId: string;
          if (skill.action === "reuse" && skill.existingId) {
            skillId = skill.existingId;
          } else {
            const created = await storage.createCMSSkill({
              name: skill.name,
              skillKey: skill.skillKey,
              description: skill.description,
              ...(categoryId && { categoryId }),
            });
            skillId = created.skillId;
          }
          results.skillIds.push(skillId);

          try { await storage.addSkillToUnit(unitId, skillId, skill.proficiencyLevel); } catch { /* duplicate link */ }
        }

        if (preview.taxonomy.tags?.length > 0) {
          const currentTags = (product.tags as string[] || []);
          const newTags = [...new Set([...currentTags, ...preview.taxonomy.tags])];
          await storage.updateCMSProduct(productId, { tags: newTags });
        }
      }

      // 6) Record import tracking
      sendProgress(6, "Recording import", "Finalizing...");
      for (const exp of (preview.studioProjects || [])) {
        const importRecord = await storage.createStudioImport({
          studioProjectId: exp.projectId,
          studioProjectTitle: exp.title,
          studioVersion: exp.version || 1,
          productId,
          moduleId,
          unitId,
          assessmentId: results.assessmentId,
          badgeId: results.badgeId,
          scormPackageId: results.scormPackageIds[0] || null,
          importStatus: "completed",
          importMetadata: {
            blocksCreated: results.blockIds.length,
            topicsCreated: results.topicIds.length,
            skillsCreated: results.skillIds.length,
            studioContext,
          },
          importedBy: authResult.userId,
          lastSyncedAt: new Date(),
        });
        results.importIds.push(importRecord.importId);
      }

      logAudit({
        req,
        userId: authResult.userId,
        action: "studio_import",
        entityType: "learning_unit",
        entityId: unitId,
        entityName: finalTitle,
        details: {
          studioProjects: studioProjectIds,
          blocksCreated: results.blockIds.length,
          assessmentCreated: !!results.assessmentId,
          badgeCreated: !!results.badgeId,
          topicsCreated: results.topicIds.length,
          skillsCreated: results.skillIds.length,
        },
      });

      sendComplete({
        success: true,
        results,
        message: `Successfully imported ${studioProjectIds.length} Studio project(s) into Learning Unit "${finalTitle}"`,
      });
    } catch (error: any) {
      console.error("Studio import confirm error:", error);
      if (error?.code === "23505" || error?.message?.includes("unique")) {
        // If headers already sent (SSE mode), send error event
        if (res.headersSent) {
          res.write(`data: ${JSON.stringify({ type: "error", error: "A content key, assessment key, or badge key already exists. Try changing the unit title." })}\n\n`);
          return res.end();
        }
        return res.status(409).json({ error: "A content key, assessment key, or badge key already exists. Try changing the unit title." });
      }
      if (res.headersSent) {
        res.write(`data: ${JSON.stringify({ type: "error", error: error.message || "Import failed" })}\n\n`);
        return res.end();
      }
      res.status(500).json({ error: error.message || "Import failed" });
    }
  });


  // Get import history
  app.get("/api/cms/studio/imports", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ["admin", "author"]);
      if (!authResult) return;

      const imports = await storage.getStudioImports();
      res.json(imports);
    } catch (error) {
      console.error("Studio imports list error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Backfill existing imports — re-fetches exports from Studio and persists missing context
  app.post("/api/cms/studio/imports/backfill", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ["admin"]);
      if (!authResult) return;

      if (!STUDIO_API_URL || !STUDIO_API_KEY) {
        return res.status(400).json({ error: "Studio API not configured (STUDIO_API_URL / STUDIO_API_KEY)" });
      }

      const imports = await storage.getStudioImports();
      const completedImports = imports.filter(i => i.importStatus === "completed");

      if (completedImports.length === 0) {
        return res.json({ message: "No completed imports to backfill", backfilled: 0 });
      }

      const results: Array<{ importId: string; studioProjectId: string; status: string; detail?: string }> = [];

      for (const imp of completedImports) {
        const existingMeta = (imp.importMetadata as Record<string, any>) || {};
        // Skip if already backfilled (has studioContext)
        if (existingMeta.studioContext) {
          results.push({ importId: imp.importId, studioProjectId: imp.studioProjectId, status: "skipped", detail: "Already has studioContext" });
          continue;
        }

        try {
          // Re-fetch full export from Studio
          const exp = await studioFetch(`/api/v1/projects/${encodeURIComponent(imp.studioProjectId)}/export`);

          // Build studioContext
          const studioContext: Record<string, any> = {
            learningObjectives: exp.context?.learningObjectives || [],
            slideTopics: exp.context?.slideTopics || [],
            narrationText: exp.context?.narrationText || "",
            keyTerms: exp.context?.keyTerms || [],
            thumbnail: exp.thumbnail || null,
            assessmentDescription: exp.assessment?.description || null,
            suggestedTaxonomy: exp.suggestedTaxonomy || null,
            suggestedBadge: exp.suggestedBadge || null,
            studioCreatedAt: exp.createdAt || null,
            studioUpdatedAt: exp.updatedAt || null,
            studioPublishedAt: exp.publishedAt || null,
          };

          // Update importMetadata with studioContext
          await storage.updateStudioImport(imp.importId, {
            importMetadata: { ...existingMeta, studioContext },
            lastSyncedAt: new Date(),
          });

          // Backfill unit resources if the unit exists
          if (imp.unitId) {
            const unit = await storage.getCMSLearningUnit(imp.unitId);
            if (unit) {
              const currentResources = (unit.resources as Record<string, any>) || {};
              const updatedResources = { ...currentResources };
              if (studioContext.learningObjectives.length > 0 && !currentResources.learningObjectives) {
                updatedResources.learningObjectives = studioContext.learningObjectives;
              }
              if (studioContext.keyTerms.length > 0 && !currentResources.keyTerms) {
                updatedResources.keyTerms = studioContext.keyTerms;
              }
              if (studioContext.narrationText && !currentResources.narrationText) {
                updatedResources.narrationText = studioContext.narrationText;
              }
              if (studioContext.slideTopics.length > 0 && !currentResources.slideTopics) {
                updatedResources.slideTopics = studioContext.slideTopics;
              }
              if (studioContext.thumbnail && !currentResources.studioThumbnailUrl) {
                updatedResources.studioThumbnailUrl = studioContext.thumbnail;
              }
              await storage.updateCMSLearningUnit(imp.unitId, { resources: updatedResources });
            }
          }

          // Backfill assessment description if missing
          if (imp.assessmentId && studioContext.assessmentDescription) {
            const assessment = await storage.getCMSAssessment(imp.assessmentId);
            if (assessment && !assessment.description) {
              await storage.updateCMSAssessment(imp.assessmentId, {
                description: studioContext.assessmentDescription,
              });
            }
          }

          results.push({ importId: imp.importId, studioProjectId: imp.studioProjectId, status: "backfilled" });
        } catch (err: any) {
          results.push({
            importId: imp.importId,
            studioProjectId: imp.studioProjectId,
            status: "error",
            detail: err.message || "Failed to fetch from Studio",
          });
        }
      }

      const backfilled = results.filter(r => r.status === "backfilled").length;
      const skipped = results.filter(r => r.status === "skipped").length;
      const errors = results.filter(r => r.status === "error").length;

      logAudit({
        req,
        userId: authResult.userId,
        action: "studio_backfill",
        entityType: "studio_import",
        entityId: "bulk",
        entityName: "Studio context backfill",
        details: { backfilled, skipped, errors },
      });

      res.json({
        message: `Backfill complete: ${backfilled} updated, ${skipped} skipped, ${errors} errors`,
        backfilled,
        skipped,
        errors,
        results,
      });
    } catch (error: any) {
      console.error("Studio backfill error:", error);
      res.status(500).json({ error: error.message || "Backfill failed" });
    }
  });
}
