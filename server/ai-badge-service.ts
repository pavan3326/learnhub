import { GoogleGenAI } from "@google/genai";
import { storage } from "./storage";

// ─── Types ─────────────────────────────────────────────────────────────────

export interface AIBadgeResult {
  title: string;
  badgeKey: string;
  description: string;
  category: string;
  tier: string;
  track: string;
  shape: string;
  colors: string[];
  points: number;
  rules: Array<{ ruleType: string; ruleParams: Record<string, any> }>;
}

interface ProductContext {
  product: { productId: string; title: string; description: string | null };
  modules: Array<{
    moduleId: string;
    title: string;
    description: string | null;
    units: Array<{
      unitId: string;
      title: string;
      summary: string | null;
      assessments: Array<{ assessmentId: string; title: string }>;
    }>;
  }>;
  paths: Array<{ pathId: string; title: string; description: string | null }>;
  personas: string[];
  skills: string[];
  topics: string[];
}

// ─── Retry & JSON Parsing (reused from lms-video-studio patterns) ──────────

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 3, initialDelay = 2000): Promise<T> {
  let lastError: any;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: any) {
      lastError = err;
      const status = err?.status || err?.httpStatusCode;
      if (status === 429 || status === 500 || status === 503) {
        if (attempt < maxRetries) {
          const delay = initialDelay * Math.pow(2, attempt);
          await new Promise((r) => setTimeout(r, delay));
          continue;
        }
      }
      throw err;
    }
  }
  throw lastError;
}

function parseJsonArray(text: string): any[] {
  // 1. Direct parse
  try {
    const parsed = JSON.parse(text);
    return Array.isArray(parsed) ? parsed : [parsed];
  } catch { /* continue */ }

  // 2. Strip markdown fences
  const fenceMatch = text.match(/```(?:json)?\s*\n?([\s\S]*?)\n?```/);
  if (fenceMatch) {
    try {
      const parsed = JSON.parse(fenceMatch[1].trim());
      return Array.isArray(parsed) ? parsed : [parsed];
    } catch { /* continue */ }
  }

  // 3. Find [ ... ] boundaries with bracket depth tracking
  const start = text.indexOf("[");
  const end = text.lastIndexOf("]");
  if (start !== -1 && end > start) {
    try {
      const parsed = JSON.parse(text.substring(start, end + 1));
      return Array.isArray(parsed) ? parsed : [parsed];
    } catch { /* continue */ }
  }

  // 4. Find { ... } for single object
  const objStart = text.indexOf("{");
  const objEnd = text.lastIndexOf("}");
  if (objStart !== -1 && objEnd > objStart) {
    try {
      const parsed = JSON.parse(text.substring(objStart, objEnd + 1));
      return Array.isArray(parsed) ? parsed : [parsed];
    } catch { /* continue */ }
  }

  throw new Error("Failed to parse AI response as JSON");
}

// ─── Context Assembly ──────────────────────────────────────────────────────

export async function gatherProductContext(productId: string): Promise<ProductContext> {
  const product = await storage.getCMSProduct(productId);
  if (!product) throw new Error(`Product ${productId} not found`);

  // Get modules linked to this product
  const { db } = await import("./db");
  const { eq } = await import("drizzle-orm");
  const { cmsProductModules, cmsModuleUnits, cmsModules, cmsLearningUnits, 
          cmsUnitAssessments, cmsAssessments, cmsLearningPaths, cmsLearningPathUnits,
          cmsProductPaths, cmsProductPersonas, cmsRolePersonas,
          cmsUnitSkills, cmsSkills, cmsProductTopics, cmsTopics } = await import("@shared/schema");

  // Product → Modules
  const productModuleLinks = await db.select().from(cmsProductModules)
    .where(eq(cmsProductModules.productId, productId));
  
  const modules: ProductContext["modules"] = [];
  for (const pm of productModuleLinks) {
    const mod = await storage.getCMSModule(pm.moduleId);
    if (!mod) continue;

    // Module → Units
    const moduleUnitLinks = await db.select().from(cmsModuleUnits)
      .where(eq(cmsModuleUnits.moduleId, pm.moduleId));
    
    const units: ProductContext["modules"][0]["units"] = [];
    for (const mu of moduleUnitLinks) {
      const unit = await storage.getCMSLearningUnit(mu.unitId);
      if (!unit) continue;

      // Unit → Assessments
      const unitAssessmentLinks = await db.select().from(cmsUnitAssessments)
        .where(eq(cmsUnitAssessments.unitId, mu.unitId));
      
      const assessments: Array<{ assessmentId: string; title: string }> = [];
      for (const ua of unitAssessmentLinks) {
        const assessment = await storage.getCMSAssessment(ua.assessmentId);
        if (assessment) {
          assessments.push({ assessmentId: assessment.assessmentId, title: assessment.title });
        }
      }

      units.push({
        unitId: unit.unitId,
        title: unit.title,
        summary: unit.summary,
        assessments,
      });
    }

    modules.push({
      moduleId: mod.moduleId,
      title: mod.title,
      description: mod.shortDescription,
      units,
    });
  }

  // Paths linked to this product
  const productPathLinks = await db.select().from(cmsProductPaths)
    .where(eq(cmsProductPaths.productId, productId));
  
  const paths: ProductContext["paths"] = [];
  for (const pp of productPathLinks) {
    const path = await storage.getCMSLearningPath(pp.pathId);
    if (path) {
      paths.push({ pathId: path.pathId, title: path.title, description: path.description });
    }
  }

  // Personas
  const personaLinks = await db.select().from(cmsProductPersonas)
    .where(eq(cmsProductPersonas.productId, productId));
  const personas: string[] = [];
  for (const pl of personaLinks) {
    const persona = await db.select().from(cmsRolePersonas)
      .where(eq(cmsRolePersonas.personaId, pl.personaId));
    if (persona[0]) personas.push(persona[0].name);
  }

  // Skills from units
  const allUnitIds = modules.flatMap(m => m.units.map(u => u.unitId));
  const skills: string[] = [];
  for (const unitId of allUnitIds) {
    const unitSkillLinks = await db.select().from(cmsUnitSkills)
      .where(eq(cmsUnitSkills.unitId, unitId));
    for (const us of unitSkillLinks) {
      const skill = await db.select().from(cmsSkills)
        .where(eq(cmsSkills.skillId, us.skillId));
      if (skill[0] && !skills.includes(skill[0].name)) skills.push(skill[0].name);
    }
  }

  // Topics
  const topicLinks = await db.select().from(cmsProductTopics)
    .where(eq(cmsProductTopics.productId, productId));
  const topics: string[] = [];
  for (const tl of topicLinks) {
    const topic = await db.select().from(cmsTopics)
      .where(eq(cmsTopics.topicId, tl.topicId));
    if (topic[0] && !topics.includes(topic[0].name)) topics.push(topic[0].name);
  }

  return {
    product: { productId: product.productId, title: product.title, description: product.shortDescription },
    modules,
    paths,
    personas,
    skills,
    topics,
  };
}

export async function gatherPathContext(pathId: string): Promise<{
  path: { pathId: string; title: string; description: string | null };
  units: Array<{ unitId: string; title: string; summary: string | null; assessments: Array<{ assessmentId: string; title: string }> }>;
}> {
  const path = await storage.getCMSLearningPath(pathId);
  if (!path) throw new Error(`Path ${pathId} not found`);

  const { db } = await import("./db");
  const { eq } = await import("drizzle-orm");
  const { cmsLearningPathUnits, cmsUnitAssessments, cmsAssessments } = await import("@shared/schema");

  const pathUnitLinks = await db.select().from(cmsLearningPathUnits)
    .where(eq(cmsLearningPathUnits.pathId, pathId));

  const units: Array<{ unitId: string; title: string; summary: string | null; assessments: Array<{ assessmentId: string; title: string }> }> = [];
  for (const pu of pathUnitLinks) {
    const unit = await storage.getCMSLearningUnit(pu.unitId);
    if (!unit) continue;

    const unitAssessmentLinks = await db.select().from(cmsUnitAssessments)
      .where(eq(cmsUnitAssessments.unitId, pu.unitId));
    
    const assessments: Array<{ assessmentId: string; title: string }> = [];
    for (const ua of unitAssessmentLinks) {
      const assessment = await storage.getCMSAssessment(ua.assessmentId);
      if (assessment) assessments.push({ assessmentId: assessment.assessmentId, title: assessment.title });
    }

    units.push({ unitId: unit.unitId, title: unit.title, summary: unit.summary, assessments });
  }

  return { path: { pathId: path.pathId, title: path.title, description: path.description }, units };
}

// ─── System Prompt ─────────────────────────────────────────────────────────

const BADGE_SYSTEM_PROMPT = `You are an enterprise BFSI learning and credentialing designer for IntellectAI's wealth management and financial services platform.

Given a learning content hierarchy, generate professional competency badges. These badges appear in an enterprise LMS used by product, engineering, delivery, and consulting teams.

RULES:
- Badge titles MUST sound like professional credentials or competency recognitions, NOT game achievements
- Use BFSI terminology: regulation, advisory, markets, compliance, onboarding, portfolio, risk, governance, wealth, analytics, architecture
- Avoid childish, fantasy, gamified, or arcade-style naming (no "Champion", "Warrior", "Hero", "Ninja", "Wizard", etc.)
- Generate badges at multiple levels:
  • Unit-level badges (bronze or silver tier): For significant individual learning units
  • Module-level badges (silver or gold tier): For completing an entire module's units
  • Path-level badges (gold or platinum tier): For completing an entire learning path
  • Product-level badges (platinum tier): For mastering all content in a product (only if product has 3+ modules)
- Map trigger rules to the EXACT entity IDs provided in the context — do NOT invent IDs
- Each badge MUST have at least one rule

CATEGORY OPTIONS (pick the most relevant):
domain_mastery, regulatory, advisory, wealthtech, architecture, operations, analytics, security, learning_path, legendary

SHAPE SEMANTICS (pick based on meaning):
- seal: certification / compliance / assessment excellence
- shield: governance / regulatory / trust
- hexagon: technology / architecture / platform
- column: institutional / banking / ecosystem
- ribbon: milestone / completion
- circle: foundational / general learning

COLOR PALETTES BY CATEGORY (use these defaults, return as [primaryColor, secondaryColor]):
- regulatory: ["#1e293b", "#94a3b8"]
- wealthtech: ["#064e3b", "#d4a853"]
- advisory: ["#7f1d1d", "#b87333"]
- architecture: ["#312e81", "#67e8f9"]
- operations: ["#1e3a5f", "#60a5fa"]
- analytics: ["#4c1d95", "#a78bfa"]
- security: ["#374151", "#e5e7eb"]
- domain_mastery: ["#1a365d", "#63b3ed"]
- learning_path: ["#065f46", "#6ee7b7"]
- legendary: ["#92400e", "#fbbf24"]

POINTS BY TIER:
- bronze: 100
- silver: 250
- gold: 500
- platinum: 1000

RULE TYPES AND PARAMS:
- unit_complete: { "unitId": "<exact-uuid>" }
- assessment_pass: { "assessmentId": "<exact-uuid>" }
- path_complete: { "pathId": "<exact-uuid>" }
- product_complete: { "productId": "<exact-uuid>" }

For module-level badges, use multiple unit_complete rules (one per unit in the module) — all rules use AND logic.
For path-level badges, use a single path_complete rule.
For product-level badges, use a single product_complete rule.

OUTPUT FORMAT: Return ONLY a JSON array (no markdown, no explanation):
[{
  "title": "string",
  "badgeKey": "string (snake_case, unique, lowercase)",
  "description": "string (1-2 professional sentences)",
  "category": "string (from options above)",
  "tier": "bronze|silver|gold|platinum",
  "track": "string (sub-domain grouping, e.g. kyc_compliance, wealth_advisory)",
  "shape": "seal|shield|hexagon|column|ribbon|circle",
  "colors": ["#primary", "#secondary"],
  "points": number,
  "rules": [{ "ruleType": "string", "ruleParams": { ... } }]
}]`;

// ─── AI Badge Generation ───────────────────────────────────────────────────

function getGeminiClient(): GoogleGenAI {
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY environment variable is not set. Add it to your .env file.");
  }
  return new GoogleGenAI({ apiKey });
}

export async function generateBadgesForProduct(productId: string): Promise<AIBadgeResult[]> {
  const context = await gatherProductContext(productId);
  
  const userPrompt = `Generate professional BFSI competency badges for this product academy:

PRODUCT: ${context.product.title}
${context.product.description ? `Description: ${context.product.description}` : ""}
${context.personas.length > 0 ? `Target Personas: ${context.personas.join(", ")}` : ""}
${context.skills.length > 0 ? `Skills Covered: ${context.skills.join(", ")}` : ""}
${context.topics.length > 0 ? `Topics: ${context.topics.join(", ")}` : ""}

CONTENT HIERARCHY:
${context.modules.map((m, mi) => `
Module ${mi + 1}: ${m.title}${m.description ? ` — ${m.description}` : ""}
  Module ID: ${m.moduleId}
${m.units.map((u, ui) => `  Unit ${mi + 1}.${ui + 1}: ${u.title}${u.summary ? ` — ${u.summary}` : ""}
    Unit ID: ${u.unitId}${u.assessments.length > 0 ? `
    Assessments: ${u.assessments.map(a => `${a.title} (ID: ${a.assessmentId})`).join(", ")}` : ""}`).join("\n")}
`).join("\n")}

${context.paths.length > 0 ? `LEARNING PATHS:
${context.paths.map(p => `- ${p.title} (ID: ${p.pathId})${p.description ? ` — ${p.description}` : ""}`).join("\n")}` : ""}

PRODUCT ID: ${context.product.productId}

Generate badges for unit completions, module mastery, path completions, and overall product mastery. Use the exact IDs provided above in rule params.`;

  return callGeminiForBadges(userPrompt);
}

export async function generateBadgesForPath(pathId: string): Promise<AIBadgeResult[]> {
  const context = await gatherPathContext(pathId);
  
  const userPrompt = `Generate professional BFSI competency badges for this learning path:

LEARNING PATH: ${context.path.title}
${context.path.description ? `Description: ${context.path.description}` : ""}
Path ID: ${context.path.pathId}

UNITS IN PATH:
${context.units.map((u, i) => `Unit ${i + 1}: ${u.title}${u.summary ? ` — ${u.summary}` : ""}
  Unit ID: ${u.unitId}${u.assessments.length > 0 ? `
  Assessments: ${u.assessments.map(a => `${a.title} (ID: ${a.assessmentId})`).join(", ")}` : ""}`).join("\n")}

Generate badges for individual unit completions, assessment passes, and path completion. Use the exact IDs provided above in rule params.`;

  return callGeminiForBadges(userPrompt);
}

export async function enhanceBadge(badge: {
  title: string;
  description: string | null;
  category?: string | null;
  tier?: string | null;
}, entityContext?: string): Promise<Partial<AIBadgeResult>> {
  const userPrompt = `Improve this badge's metadata for a BFSI enterprise learning platform:

Current Badge:
- Title: ${badge.title}
- Description: ${badge.description || "None"}
- Category: ${badge.category || "Not set"}
- Tier: ${badge.tier || "Not set"}

${entityContext ? `Context: ${entityContext}` : ""}

Return a single JSON object with improved title, description, category, tier, track, shape, colors, and points. The badge should sound like a professional BFSI competency credential.`;

  const results = await callGeminiForBadges(userPrompt);
  return results[0] || {};
}

async function callGeminiForBadges(userPrompt: string): Promise<AIBadgeResult[]> {
  const ai = getGeminiClient();

  const result = await withRetry(async () => {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-05-20",
      contents: [{ parts: [{ text: userPrompt }] }],
      config: {
        systemInstruction: BADGE_SYSTEM_PROMPT,
        responseMimeType: "application/json",
        temperature: 0.7,
      },
    });

    const text = response.text || "";
    if (!text.trim()) throw new Error("Empty response from AI");
    return text;
  });

  const parsed = parseJsonArray(result);
  
  // Validate and normalize each badge
  const validCategories = ["domain_mastery", "regulatory", "advisory", "wealthtech", "architecture", "operations", "analytics", "security", "learning_path", "legendary"];
  const validTiers = ["bronze", "silver", "gold", "platinum"];
  const validShapes = ["seal", "shield", "hexagon", "column", "ribbon", "circle"];
  const validRuleTypes = ["assessment_pass", "unit_complete", "path_complete", "product_complete"];
  const tierPoints: Record<string, number> = { bronze: 100, silver: 250, gold: 500, platinum: 1000 };

  return parsed.map((badge: any, i: number) => {
    const tier = validTiers.includes(badge.tier) ? badge.tier : "bronze";
    return {
      title: badge.title || `Badge ${i + 1}`,
      badgeKey: badge.badgeKey || badge.title?.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") || `badge_${i + 1}`,
      description: badge.description || "",
      category: validCategories.includes(badge.category) ? badge.category : "domain_mastery",
      tier,
      track: badge.track || "",
      shape: validShapes.includes(badge.shape) ? badge.shape : "circle",
      colors: Array.isArray(badge.colors) && badge.colors.length >= 2 ? badge.colors.slice(0, 2) : ["#1a365d", "#63b3ed"],
      points: typeof badge.points === "number" ? badge.points : (tierPoints[tier] || 100),
      rules: Array.isArray(badge.rules)
        ? badge.rules.filter((r: any) => r.ruleType && validRuleTypes.includes(r.ruleType))
        : [],
    };
  });
}
