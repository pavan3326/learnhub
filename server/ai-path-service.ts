import { generateJSON, parseJsonObject } from "./ai-client";
import { storage } from "./storage";

// ─── Types ─────────────────────────────────────────────────────────────────

export interface ContentCatalogUnit {
  unitId: string;
  title: string;
  summary: string | null;
  difficulty: string | null;
  unitType: string | null;
  estimatedDurationMins: number | null;
  topics: string[];
  skills: Array<{ name: string; proficiencyLevel: string | null }>;
  prerequisites: any;
  feedbackPositiveRate: number | null; // 0-100, null if no feedback
}

export interface ContentCatalogProduct {
  productId: string;
  title: string;
  description: string | null;
  objectives: any[];
  difficulty: string | null;
  topics: string[];
  modules: Array<{
    moduleId: string;
    title: string;
    unitIds: string[];
  }>;
}

export interface PathSuggestion {
  title: string;
  pathKey: string;
  description: string;
  objective: string;
  estimatedDurationMins: number;
  difficultyProgression: string;
  units: Array<{
    unitId: string;
    title: string;
    relevanceScore: number; // 0-100
    rationale: string;
    position: number;
  }>;
  gaps: Array<{
    description: string;
    suggestedAction: string;
  }>;
  skillsCovered: string[];
  topicsCovered: string[];
}

export interface PrerequisiteSuggestion {
  unitId: string;
  unitTitle: string;
  suggestedPrerequisites: Array<{
    unitId: string;
    unitTitle: string;
    reason: string;
    confidence: number; // 0-100
  }>;
}

export interface PathBadgeSuggestion {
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

// Retry, JSON parsing, and AI client imported from ./ai-client

// ─── Content Catalog Assembly ──────────────────────────────────────────────

export async function gatherContentCatalog(): Promise<{
  units: ContentCatalogUnit[];
  products: ContentCatalogProduct[];
}> {
  const { db } = await import("./db");
  const { eq, sql } = await import("drizzle-orm");
  const {
    cmsLearningUnits, cmsUnitTopics, cmsUnitSkills,
    cmsTopics, cmsSkills, cmsProducts, cmsProductTopics,
    cmsProductModules, cmsModuleUnits, cmsModules,
    unitFeedback,
  } = await import("@shared/schema");

  // Fetch all published units
  const allUnits = await db.select().from(cmsLearningUnits)
    .where(eq(cmsLearningUnits.status, "published"));

  // Fetch all topic and skill link tables in bulk
  const allUnitTopicLinks = await db.select().from(cmsUnitTopics);
  const allUnitSkillLinks = await db.select().from(cmsUnitSkills);
  const allTopics = await db.select().from(cmsTopics);
  const allSkills = await db.select().from(cmsSkills);

  const topicMap = new Map(allTopics.map(t => [t.topicId, t.name]));
  const skillMap = new Map(allSkills.map(s => [s.skillId, s]));

  // Feedback aggregates per unit
  const feedbackAgg = await db.select({
    unitId: unitFeedback.unitId,
    total: sql<number>`count(*)`,
    positive: sql<number>`count(*) filter (where ${unitFeedback.sentiment} = 'positive')`,
  }).from(unitFeedback).groupBy(unitFeedback.unitId);
  const feedbackMap = new Map(feedbackAgg.map(f => [f.unitId, f.total > 0 ? Math.round(f.positive / f.total * 100) : null]));

  // Build unit catalog
  const unitTopicIndex = new Map<string, string[]>();
  for (const link of allUnitTopicLinks) {
    const name = topicMap.get(link.topicId);
    if (name) {
      if (!unitTopicIndex.has(link.unitId)) unitTopicIndex.set(link.unitId, []);
      unitTopicIndex.get(link.unitId)!.push(name);
    }
  }

  const unitSkillIndex = new Map<string, Array<{ name: string; proficiencyLevel: string | null }>>();
  for (const link of allUnitSkillLinks) {
    const skill = skillMap.get(link.skillId);
    if (skill) {
      if (!unitSkillIndex.has(link.unitId)) unitSkillIndex.set(link.unitId, []);
      unitSkillIndex.get(link.unitId)!.push({
        name: skill.name,
        proficiencyLevel: link.proficiencyLevel,
      });
    }
  }

  const units: ContentCatalogUnit[] = allUnits.map(u => ({
    unitId: u.unitId,
    title: u.title,
    summary: u.summary,
    difficulty: u.difficulty,
    unitType: u.unitType,
    estimatedDurationMins: u.estimatedDurationMins,
    topics: unitTopicIndex.get(u.unitId) || [],
    skills: unitSkillIndex.get(u.unitId) || [],
    prerequisites: u.prerequisites,
    feedbackPositiveRate: feedbackMap.get(u.unitId) ?? null,
  }));

  // Fetch all published products with their modules + unit structure
  const allProducts = await db.select().from(cmsProducts)
    .where(eq(cmsProducts.status, "published"));
  const allProdModLinks = await db.select().from(cmsProductModules);
  const allModUnitLinks = await db.select().from(cmsModuleUnits);
  const allProductTopicLinks = await db.select().from(cmsProductTopics);

  const products: ContentCatalogProduct[] = allProducts.map(p => {
    const modLinks = allProdModLinks.filter(l => l.productId === p.productId)
      .sort((a, b) => a.orderIndex - b.orderIndex);
    const modules = modLinks.map(ml => {
      const unitLinks = allModUnitLinks.filter(l => l.moduleId === ml.moduleId)
        .sort((a, b) => a.orderIndex - b.orderIndex);
      return {
        moduleId: ml.moduleId,
        title: "", // will fill below
        unitIds: unitLinks.map(ul => ul.unitId),
      };
    });

    const topicLinks = allProductTopicLinks.filter(l => l.productId === p.productId);
    const topics = topicLinks.map(tl => topicMap.get(tl.topicId)).filter(Boolean) as string[];

    return {
      productId: p.productId,
      title: p.title,
      description: p.shortDescription,
      objectives: (p.learningObjectives as any[]) || [],
      difficulty: p.difficulty,
      topics,
      modules,
    };
  });

  // Fill module titles
  const allModules = await db.select().from(cmsModules);
  const moduleNameMap = new Map(allModules.map(m => [m.moduleId, m.title]));
  for (const product of products) {
    for (const mod of product.modules) {
      mod.title = moduleNameMap.get(mod.moduleId) || "Untitled Module";
    }
  }

  return { units, products };
}

// ─── System Prompts ────────────────────────────────────────────────────────

const PATH_GENERATION_SYSTEM_PROMPT = `You are an expert learning path designer for an enterprise BFSI (Banking, Financial Services, Insurance) LMS platform.

You receive a content catalog of published learning units (with topics, skills, difficulty, duration, type) and a goal description from a CMS author. Your job is to select and sequence the most relevant units into a coherent learning path.

SEQUENCING RULES:
1. Difficulty progression: beginner → intermediate → advanced
2. Honor declared prerequisites (if unit B lists unit A as prerequisite, A must come before B)
3. Skill dependencies: if unit B requires a skill taught by unit A, A must come before B
4. Content type variety: avoid 3+ consecutive readings or 3+ consecutive videos; interleave types
5. Prefer units with higher feedback positive rates when choosing between similar alternatives
6. Each unit must have a clear rationale for why it's included

GAP DETECTION:
- If a later unit requires knowledge/skills not covered by any earlier unit in the path, flag it as a gap
- Suggest either an existing unit that could fill the gap OR note that new content may be needed

OUTPUT FORMAT: Return ONLY a JSON object (no markdown, no explanation):
{
  "title": "string — professional learning path title",
  "pathKey": "string — lowercase-hyphenated key",
  "description": "string — 2-3 sentence path description",
  "objective": "string — what learners will achieve",
  "estimatedDurationMins": number,
  "difficultyProgression": "beginner-to-intermediate | beginner-to-advanced | intermediate-to-advanced | single-level",
  "units": [
    { "unitId": "exact-uuid-from-catalog", "title": "string", "relevanceScore": 0-100, "rationale": "1 sentence why", "position": 1 }
  ],
  "gaps": [
    { "description": "what knowledge is missing", "suggestedAction": "add unit X or create new content on Y" }
  ],
  "skillsCovered": ["skill-name-1", "skill-name-2"],
  "topicsCovered": ["topic-name-1", "topic-name-2"]
}`;

const CLUSTER_SYSTEM_PROMPT = `You are an expert learning path designer for an enterprise BFSI (Banking, Financial Services, Insurance) LMS platform.

Given a set of content (products and/or units), identify natural learning path clusters — groups of units that belong together thematically and form a coherent learning journey.

CLUSTERING RULES:
1. Group by topic + skill overlap — units sharing 2+ topics or teaching related skills go together
2. Each cluster should form a standalone learning journey (beginner to advanced within the cluster)
3. Identify 2-5 clusters depending on content diversity
4. Name each cluster as a professional learning track
5. Note if clusters have dependencies (e.g., "Complete Track A before Track B")

OUTPUT FORMAT: Return ONLY a JSON object:
{
  "paths": [
    {
      "title": "string",
      "pathKey": "string (lowercase-hyphenated)",
      "description": "string",
      "objective": "string",
      "estimatedDurationMins": number,
      "difficultyProgression": "string",
      "units": [{ "unitId": "uuid", "title": "string", "relevanceScore": 0-100, "rationale": "string", "position": 1 }],
      "gaps": [{ "description": "string", "suggestedAction": "string" }],
      "skillsCovered": ["string"],
      "topicsCovered": ["string"]
    }
  ],
  "crossPathDependencies": [
    { "from": "path-key-a", "to": "path-key-b", "reason": "string" }
  ]
}`;

const PREREQUISITE_SYSTEM_PROMPT = `You are a learning content analyst for an enterprise BFSI LMS. Given a catalog of learning units with their topics, skills, and difficulty levels, infer prerequisite relationships.

RULES:
1. Unit A is a prerequisite of Unit B if:
   - A teaches a skill/topic that B assumes knowledge of
   - A is beginner level and B is intermediate/advanced on the same topic
   - A covers foundational concepts that B builds upon
2. Only suggest high-confidence prerequisites (avoid noise)
3. Avoid circular dependencies
4. Confidence score: 90-100 = certain, 70-89 = strong, 50-69 = moderate

OUTPUT FORMAT: Return ONLY a JSON array:
[
  {
    "unitId": "uuid-of-unit",
    "unitTitle": "string",
    "suggestedPrerequisites": [
      { "unitId": "uuid-of-prerequisite", "unitTitle": "string", "reason": "1 sentence", "confidence": 50-100 }
    ]
  }
]
Only include units that have at least one suggested prerequisite.`;

// ─── Mode 1: Goal-Driven Path Generation ──────────────────────────────────

export async function generatePathFromGoal(
  goal: string,
  options?: {
    maxDurationMins?: number;
    difficultyRange?: string;
    maxUnits?: number;
    productIds?: string[];
    unitIds?: string[];
  }
): Promise<PathSuggestion> {
  const catalog = await gatherContentCatalog();

  // Filter catalog if content scope is specified
  let scopedUnits = catalog.units;
  if (options?.productIds?.length || options?.unitIds?.length) {
    const selectedUnitIds = new Set<string>();
    if (options.unitIds) options.unitIds.forEach(id => selectedUnitIds.add(id));
    if (options.productIds) {
      for (const product of catalog.products) {
        if (options.productIds.includes(product.productId)) {
          for (const mod of product.modules) {
            mod.unitIds.forEach(id => selectedUnitIds.add(id));
          }
        }
      }
    }
    if (selectedUnitIds.size > 0) {
      scopedUnits = catalog.units.filter(u => selectedUnitIds.has(u.unitId));
    }
  }

  const scopedCatalog = { units: scopedUnits, products: catalog.products };
  const catalogText = buildCatalogText(scopedCatalog);
  const userPrompt = `LEARNING GOAL:
${goal}

${options?.maxDurationMins ? `DURATION BUDGET: Maximum ${options.maxDurationMins} minutes total` : ""}
${options?.difficultyRange ? `DIFFICULTY RANGE: ${options.difficultyRange}` : ""}
${options?.maxUnits ? `MAX UNITS: ${options.maxUnits}` : ""}

CONTENT CATALOG:
${catalogText}

Select and sequence the most relevant units from the catalog to create a learning path that achieves this goal. Use ONLY unitIds from the catalog. Return the path as a JSON object.`;

  const result = await generateJSON({
    systemPrompt: PATH_GENERATION_SYSTEM_PROMPT,
    userPrompt,
    temperature: 0.5,
  });

  const parsed = parseJsonObject(result);
  return validatePathSuggestion(parsed, scopedUnits);
}

// ─── Mode 2: Content-First Clustering ──────────────────────────────────────

export async function clusterContentIntoPaths(
  contentIds?: { productIds?: string[]; unitIds?: string[] }
): Promise<{ paths: PathSuggestion[]; crossPathDependencies: Array<{ from: string; to: string; reason: string }> }> {
  const catalog = await gatherContentCatalog();

  // Filter catalog if specific IDs are provided
  let filteredUnits = catalog.units;
  if (contentIds) {
    const selectedUnitIds = new Set<string>();
    if (contentIds.unitIds) contentIds.unitIds.forEach(id => selectedUnitIds.add(id));
    if (contentIds.productIds) {
      for (const product of catalog.products) {
        if (contentIds.productIds.includes(product.productId)) {
          for (const mod of product.modules) {
            mod.unitIds.forEach(id => selectedUnitIds.add(id));
          }
        }
      }
    }
    if (selectedUnitIds.size > 0) {
      filteredUnits = catalog.units.filter(u => selectedUnitIds.has(u.unitId));
    }
  }

  const catalogText = buildUnitCatalogText(filteredUnits);
  const userPrompt = `Analyze this content catalog and identify natural learning path clusters:

CONTENT CATALOG (${filteredUnits.length} units):
${catalogText}

Identify 2-5 natural learning paths from this content. Return as a JSON object.`;

  const result = await generateJSON({
    systemPrompt: CLUSTER_SYSTEM_PROMPT,
    userPrompt,
    temperature: 0.5,
  });

  const parsed = parseJsonObject(result);
  const validPaths = (parsed.paths || []).map((p: any) => validatePathSuggestion(p, filteredUnits));
  return {
    paths: validPaths,
    crossPathDependencies: parsed.crossPathDependencies || [],
  };
}

// ─── Mode 3: Smart Path Extension ─────────────────────────────────────────

export async function extendExistingPath(pathId: string): Promise<PathSuggestion> {
  const catalog = await gatherContentCatalog();

  // Get existing path units
  const { db } = await import("./db");
  const { eq } = await import("drizzle-orm");
  const { cmsLearningPathUnits, cmsLearningPaths } = await import("@shared/schema");

  const path = await db.select().from(cmsLearningPaths)
    .where(eq(cmsLearningPaths.pathId, pathId));
  if (!path[0]) throw new Error("Learning path not found");

  const existingLinks = await db.select().from(cmsLearningPathUnits)
    .where(eq(cmsLearningPathUnits.pathId, pathId));
  const existingUnitIds = new Set(existingLinks.map(l => l.unitId));

  const existingUnits = catalog.units.filter(u => existingUnitIds.has(u.unitId));
  const candidateUnits = catalog.units.filter(u => !existingUnitIds.has(u.unitId));

  const existingText = buildUnitCatalogText(existingUnits);
  const candidateText = buildUnitCatalogText(candidateUnits);

  const userPrompt = `EXISTING LEARNING PATH: "${path[0].title}"
${path[0].description ? `Description: ${path[0].description}` : ""}
${path[0].objective ? `Objective: ${path[0].objective}` : ""}

CURRENT UNITS IN PATH (${existingUnits.length}):
${existingText}

AVAILABLE UNITS NOT YET IN PATH (${candidateUnits.length}):
${candidateText}

Analyze the current path's topic and skill coverage. Identify gaps and suggest additional units from the available catalog to make this path more complete. Return a complete suggested path (existing + new units, properly sequenced). Mark new additions with higher rationale detail.`;

  const result = await generateJSON({
    systemPrompt: PATH_GENERATION_SYSTEM_PROMPT,
    userPrompt,
    temperature: 0.5,
  });

  const parsed = parseJsonObject(result);
  return validatePathSuggestion(parsed, catalog.units);
}

// ─── Auto-Prerequisite Inference ───────────────────────────────────────────

export async function inferPrerequisites(
  unitIds?: string[]
): Promise<PrerequisiteSuggestion[]> {
  const catalog = await gatherContentCatalog();

  const targetUnits = unitIds
    ? catalog.units.filter(u => unitIds.includes(u.unitId))
    : catalog.units;

  const catalogText = buildUnitCatalogText(catalog.units);
  const targetText = unitIds
    ? `\nANALYZE PREREQUISITES FOR THESE UNITS ONLY:\n${targetUnits.map(u => `- ${u.title} (ID: ${u.unitId})`).join("\n")}`
    : "";

  const userPrompt = `CONTENT CATALOG (${catalog.units.length} units):
${catalogText}
${targetText}

Infer prerequisite relationships between these units. Return as a JSON array.`;

  const result = await generateJSON({
    systemPrompt: PREREQUISITE_SYSTEM_PROMPT,
    userPrompt,
    temperature: 0.3,
  });

  const parsed = parseJsonObject(result);
  const suggestions = Array.isArray(parsed) ? parsed : [];

  // Validate unit IDs exist
  const validUnitIds = new Set(catalog.units.map(u => u.unitId));
  return suggestions.filter((s: any) =>
    validUnitIds.has(s.unitId) &&
    Array.isArray(s.suggestedPrerequisites) &&
    s.suggestedPrerequisites.every((p: any) => validUnitIds.has(p.unitId))
  );
}

// ─── Badge Generation for Path ─────────────────────────────────────────────

export async function generatePathBadge(
  pathId: string,
  pathTitle: string,
  pathDescription: string | null,
  unitTitles: string[]
): Promise<PathBadgeSuggestion> {
  const userPrompt = `Generate a professional BFSI competency badge for completing this learning path:

LEARNING PATH: ${pathTitle}
${pathDescription ? `Description: ${pathDescription}` : ""}
Path ID: ${pathId}

UNITS IN PATH (${unitTitles.length}):
${unitTitles.map((t, i) => `${i + 1}. ${t}`).join("\n")}

Generate a SINGLE professional credential badge for completing this entire learning path. Use the path_complete rule type with the exact pathId. Return a JSON object.`;

  const result = await generateJSON({
    systemPrompt: `You are an enterprise BFSI credentialing designer. Generate a single professional badge for learning path completion.

Return ONLY a JSON object:
{
  "title": "string — professional credential title",
  "badgeKey": "string (snake_case)",
  "description": "string — 1-2 professional sentences",
  "category": "learning_path",
  "tier": "gold|platinum",
  "track": "string",
  "shape": "ribbon|seal",
  "colors": ["#primary", "#secondary"],
  "points": 500,
  "rules": [{ "ruleType": "path_complete", "ruleParams": { "pathId": "<exact-uuid>" } }]
}`,
    userPrompt,
    temperature: 0.5,
  });

  const parsed = parseJsonObject(result);
  const badge = Array.isArray(parsed) ? parsed[0] : parsed;

  const validShapes = ["seal", "shield", "hexagon", "column", "ribbon", "circle"];
  const validTiers = ["bronze", "silver", "gold", "platinum"];
  const tierPoints: Record<string, number> = { bronze: 100, silver: 250, gold: 500, platinum: 1000 };
  const tier = validTiers.includes(badge.tier) ? badge.tier : "gold";

  return {
    title: badge.title || `${pathTitle} Certified`,
    badgeKey: badge.badgeKey || pathTitle.toLowerCase().replace(/[^a-z0-9]+/g, "_"),
    description: badge.description || `Awarded for completing the ${pathTitle} learning path.`,
    category: "learning_path",
    tier,
    track: badge.track || "",
    shape: validShapes.includes(badge.shape) ? badge.shape : "ribbon",
    colors: Array.isArray(badge.colors) && badge.colors.length >= 2 ? badge.colors.slice(0, 2) : ["#065f46", "#6ee7b7"],
    points: typeof badge.points === "number" ? badge.points : tierPoints[tier],
    rules: [{ ruleType: "path_complete", ruleParams: { pathId } }],
  };
}

// ─── Helpers ───────────────────────────────────────────────────────────────

// ─── AI Assessment Generation for Path ─────────────────────────────────────

export interface PathAssessmentSuggestion {
  title: string;
  assessmentKey: string;
  description: string;
  passScorePercent: number;
  questions: Array<{
    questionText: string;
    questionType: "single_choice" | "true_false";
    explanation: string;
    difficulty: "easy" | "medium" | "hard";
    points: number;
    options: Array<{ optionText: string; isCorrect: boolean }>;
  }>;
}

export async function generatePathAssessment(
  pathTitle: string,
  pathDescription: string | null,
  unitTitles: string[],
  skillsCovered: string[],
  topicsCovered: string[]
): Promise<PathAssessmentSuggestion> {
  const userPrompt = `Generate a final assessment quiz for this learning path:

LEARNING PATH: ${pathTitle}
${pathDescription ? `Description: ${pathDescription}` : ""}

UNITS (${unitTitles.length}):
${unitTitles.map((t, i) => `${i + 1}. ${t}`).join("\n")}

SKILLS COVERED: ${skillsCovered.join(", ") || "General"}
TOPICS COVERED: ${topicsCovered.join(", ") || "General"}

Generate 8-12 assessment questions that test comprehension across the entire learning path. Mix difficulty levels. Return as a JSON object.`;

  const result = await generateJSON({
    systemPrompt: `You are an expert assessment designer for enterprise BFSI training. Generate a final assessment quiz for a completed learning path.

RULES:
1. Questions should cover material across ALL units in the path, not just one
2. Mix difficulty: ~30% easy, ~50% medium, ~20% hard
3. Each question must have 4 options for single_choice, or 2 for true_false
4. Exactly one option must be correct per question
5. Include a clear explanation for the correct answer
6. Questions should test real understanding, not just memorization

Return ONLY a JSON object:
{
  "title": "string — assessment title",
  "assessmentKey": "string (lowercase-hyphenated)",
  "description": "string — 1-2 sentences about the assessment",
  "passScorePercent": 70,
  "questions": [
    {
      "questionText": "string",
      "questionType": "single_choice" or "true_false",
      "explanation": "string — why the correct answer is correct",
      "difficulty": "easy" | "medium" | "hard",
      "points": 1-3,
      "options": [
        { "optionText": "string", "isCorrect": true/false }
      ]
    }
  ]
}`,
    userPrompt,
    temperature: 0.5,
  });

  const parsed = parseJsonObject(result);
  const assessment = Array.isArray(parsed) ? parsed[0] : parsed;

  // Validate and sanitize
  const questions = (assessment.questions || []).map((q: any) => {
    const options = (q.options || []).map((o: any) => ({
      optionText: o.optionText || o.text || String(o),
      isCorrect: !!o.isCorrect,
    }));
    // Ensure exactly one correct option
    const hasCorrect = options.some((o: any) => o.isCorrect);
    if (!hasCorrect && options.length > 0) options[0].isCorrect = true;

    return {
      questionText: q.questionText || q.question || "",
      questionType: q.questionType === "true_false" ? "true_false" as const : "single_choice" as const,
      explanation: q.explanation || "",
      difficulty: (["easy", "medium", "hard"].includes(q.difficulty) ? q.difficulty : "medium") as "easy" | "medium" | "hard",
      points: typeof q.points === "number" ? q.points : 1,
      options,
    };
  }).filter((q: any) => q.questionText && q.options.length >= 2);

  return {
    title: assessment.title || `${pathTitle} — Final Assessment`,
    assessmentKey: assessment.assessmentKey || pathTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + "-assessment",
    description: assessment.description || `Final assessment for the "${pathTitle}" learning path.`,
    passScorePercent: typeof assessment.passScorePercent === "number" ? assessment.passScorePercent : 70,
    questions,
  };
}


function buildCatalogText(catalog: { units: ContentCatalogUnit[]; products: ContentCatalogProduct[] }): string {
  let text = `=== UNITS (${catalog.units.length}) ===\n`;
  text += buildUnitCatalogText(catalog.units);

  if (catalog.products.length > 0) {
    text += `\n=== PRODUCTS (${catalog.products.length}) ===\n`;
    for (const p of catalog.products) {
      text += `\nProduct: ${p.title} (ID: ${p.productId})`;
      if (p.description) text += `\n  Desc: ${p.description.substring(0, 200)}`;
      if (p.difficulty) text += ` | Difficulty: ${p.difficulty}`;
      if (p.topics.length > 0) text += `\n  Topics: ${p.topics.join(", ")}`;
      if (p.objectives.length > 0) text += `\n  Objectives: ${p.objectives.slice(0, 5).join("; ")}`;
      text += `\n  Modules: ${p.modules.map(m => `${m.title} (${m.unitIds.length} units)`).join(", ")}`;
    }
  }

  return text;
}

function buildUnitCatalogText(units: ContentCatalogUnit[]): string {
  return units.map(u => {
    let line = `- ${u.title} (ID: ${u.unitId})`;
    if (u.difficulty) line += ` [${u.difficulty}]`;
    if (u.unitType) line += ` <${u.unitType}>`;
    if (u.estimatedDurationMins) line += ` ~${u.estimatedDurationMins}min`;
    if (u.topics.length > 0) line += `\n  Topics: ${u.topics.join(", ")}`;
    if (u.skills.length > 0) line += `\n  Skills: ${u.skills.map(s => `${s.name}${s.proficiencyLevel ? ` (${s.proficiencyLevel})` : ""}`).join(", ")}`;
    if (u.summary) line += `\n  Summary: ${u.summary.substring(0, 150)}`;
    if (u.feedbackPositiveRate !== null) line += `\n  Satisfaction: ${u.feedbackPositiveRate}%`;
    return line;
  }).join("\n");
}

function validatePathSuggestion(parsed: any, catalogUnits: ContentCatalogUnit[]): PathSuggestion {
  const validUnitIds = new Set(catalogUnits.map(u => u.unitId));
  const unitMap = new Map(catalogUnits.map(u => [u.unitId, u]));

  const suggestedUnits = (parsed.units || [])
    .filter((u: any) => u.unitId && validUnitIds.has(u.unitId))
    .map((u: any, i: number) => ({
      unitId: u.unitId,
      title: u.title || unitMap.get(u.unitId)?.title || "Unknown",
      relevanceScore: typeof u.relevanceScore === "number" ? Math.min(100, Math.max(0, u.relevanceScore)) : 75,
      rationale: u.rationale || "Selected by AI",
      position: u.position || i + 1,
    }));

  // Calculate total duration
  const totalDuration = suggestedUnits.reduce((sum: number, u: any) => {
    const catalogUnit = unitMap.get(u.unitId);
    return sum + (catalogUnit?.estimatedDurationMins || 0);
  }, 0);

  return {
    title: parsed.title || "AI-Generated Learning Path",
    pathKey: parsed.pathKey || parsed.title?.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "ai-path",
    description: parsed.description || "",
    objective: parsed.objective || "",
    estimatedDurationMins: totalDuration || parsed.estimatedDurationMins || 0,
    difficultyProgression: parsed.difficultyProgression || "beginner-to-advanced",
    units: suggestedUnits,
    gaps: Array.isArray(parsed.gaps) ? parsed.gaps : [],
    skillsCovered: Array.isArray(parsed.skillsCovered) ? parsed.skillsCovered : [],
    topicsCovered: Array.isArray(parsed.topicsCovered) ? parsed.topicsCovered : [],
  };
}
