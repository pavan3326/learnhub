import { GoogleGenAI } from "@google/genai";
import { storage } from "./storage";

// ─── Types ─────────────────────────────────────────────────────────────────

export interface TaxonomySuggestion {
  topics: Array<{
    name: string;
    topicKey: string;
    description?: string;
    action: "reuse" | "create_new";
    existingId?: string;
  }>;
  skills: Array<{
    name: string;
    skillKey: string;
    category: string;
    categoryKey: string;
    proficiencyLevel: string;
    description?: string;
    action: "reuse" | "create_new";
    existingId?: string;
    existingCategoryId?: string;
  }>;
  tags: string[];
}

interface ContentContext {
  title: string;
  description?: string;
  difficulty?: string;
  learningObjectives?: string[];
  slideTopics?: string[];
  narrationText?: string;
  keyTerms?: Array<{ term: string; definition: string }>;
  assessmentTopics?: string[];
}

// ─── Retry & JSON Parsing ──────────────────────────────────────────────────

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

function parseJsonObject(text: string): any {
  try {
    return JSON.parse(text);
  } catch { /* continue */ }

  const fenceMatch = text.match(/```(?:json)?\s*\n?([\s\S]*?)\n?```/);
  if (fenceMatch) {
    try {
      return JSON.parse(fenceMatch[1].trim());
    } catch { /* continue */ }
  }

  const objStart = text.indexOf("{");
  const objEnd = text.lastIndexOf("}");
  if (objStart !== -1 && objEnd > objStart) {
    try {
      return JSON.parse(text.substring(objStart, objEnd + 1));
    } catch { /* continue */ }
  }

  throw new Error("Failed to parse AI response as JSON");
}

// ─── System Prompt ─────────────────────────────────────────────────────────

const TAXONOMY_SYSTEM_PROMPT = `You are a learning content taxonomy specialist for an enterprise BFSI (Banking, Financial Services, Insurance) LMS platform.

Given learning content context (title, narration, objectives, slide topics), extract meaningful taxonomy:

RULES:
- Topics should be broad subject areas (e.g., "Mutual Funds", "SEBI Regulations", "Portfolio Management")
- Skills should be specific competencies being taught (e.g., "Mutual Fund Basics", "Regulatory Compliance", "Risk Assessment")
- Skill categories group related skills (e.g., "Domain Knowledge", "Compliance", "Technical", "Advisory", "Operations")
- Tags should be lowercase, hyphenated keywords for search/filtering
- Proficiency levels: "beginner", "intermediate", "advanced" — match content difficulty
- Generate 3-6 topics, 2-5 skills, and 5-10 tags
- Keys must be lowercase, hyphenated, unique identifiers (e.g., "mutual-funds", "sebi-regulations")
- Prefer reusing existing taxonomy entries when they match — check the provided existing lists

OUTPUT FORMAT: Return ONLY a JSON object (no markdown, no explanation):
{
  "topics": [
    { "name": "string", "topicKey": "string (lowercase-hyphenated)", "description": "string (1 sentence)" }
  ],
  "skills": [
    { "name": "string", "skillKey": "string (lowercase-hyphenated)", "category": "string", "categoryKey": "string (lowercase-hyphenated)", "proficiencyLevel": "beginner|intermediate|advanced", "description": "string (1 sentence)" }
  ],
  "tags": ["string", "string"]
}`;

// ─── Taxonomy Generation ───────────────────────────────────────────────────

function getGeminiClient(): GoogleGenAI {
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY environment variable is not set.");
  }
  return new GoogleGenAI({ apiKey });
}

export async function generateTaxonomy(
  context: ContentContext,
  existingTopics: Array<{ topicId: string; name: string; topicKey: string }>,
  existingSkills: Array<{ skillId: string; name: string; skillKey: string; categoryId?: string | null }>,
  existingCategories: Array<{ categoryId: string; name: string; categoryKey: string }>
): Promise<TaxonomySuggestion> {
  const userPrompt = `Analyze this learning content and extract taxonomy:

CONTENT:
- Title: ${context.title}
${context.description ? `- Description: ${context.description}` : ""}
${context.difficulty ? `- Difficulty: ${context.difficulty}` : ""}

${context.learningObjectives?.length ? `LEARNING OBJECTIVES:\n${context.learningObjectives.map((o, i) => `${i + 1}. ${o}`).join("\n")}` : ""}

${context.slideTopics?.length ? `SLIDE TOPICS:\n${context.slideTopics.map((t, i) => `${i + 1}. ${t}`).join("\n")}` : ""}

${context.narrationText ? `NARRATION TEXT (excerpt):\n${context.narrationText.substring(0, 2000)}` : ""}

${context.keyTerms?.length ? `KEY TERMS:\n${context.keyTerms.map(t => `- ${t.term}: ${t.definition}`).join("\n")}` : ""}

${context.assessmentTopics?.length ? `ASSESSMENT COVERS:\n${context.assessmentTopics.join(", ")}` : ""}

EXISTING TOPICS IN SYSTEM (reuse these when relevant — use exact names):
${existingTopics.length > 0 ? existingTopics.map(t => `- "${t.name}" (key: ${t.topicKey})`).join("\n") : "None yet"}

EXISTING SKILLS IN SYSTEM (reuse these when relevant — use exact names):
${existingSkills.length > 0 ? existingSkills.map(s => `- "${s.name}" (key: ${s.skillKey})`).join("\n") : "None yet"}

EXISTING SKILL CATEGORIES (reuse these when relevant — use exact names):
${existingCategories.length > 0 ? existingCategories.map(c => `- "${c.name}" (key: ${c.categoryKey})`).join("\n") : "None yet"}

Generate relevant topics, skills (with categories), and tags for this content.`;

  const ai = getGeminiClient();

  const result = await withRetry(async () => {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-05-20",
      contents: [{ parts: [{ text: userPrompt }] }],
      config: {
        systemInstruction: TAXONOMY_SYSTEM_PROMPT,
        responseMimeType: "application/json",
        temperature: 0.5,
      },
    });
    const text = response.text || "";
    if (!text.trim()) throw new Error("Empty response from AI");
    return text;
  });

  const parsed = parseJsonObject(result);

  // Match against existing taxonomy to set reuse/create flags
  const topicMap = new Map(existingTopics.map(t => [t.topicKey, t]));
  const topicNameMap = new Map(existingTopics.map(t => [t.name.toLowerCase(), t]));
  const skillMap = new Map(existingSkills.map(s => [s.skillKey, s]));
  const skillNameMap = new Map(existingSkills.map(s => [s.name.toLowerCase(), s]));
  const categoryMap = new Map(existingCategories.map(c => [c.categoryKey, c]));
  const categoryNameMap = new Map(existingCategories.map(c => [c.name.toLowerCase(), c]));

  const topics: TaxonomySuggestion["topics"] = (parsed.topics || []).map((t: any) => {
    const key = t.topicKey || t.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const existing = topicMap.get(key) || topicNameMap.get(t.name.toLowerCase());
    return {
      name: existing?.name || t.name,
      topicKey: existing?.topicKey || key,
      description: t.description,
      action: existing ? "reuse" as const : "create_new" as const,
      ...(existing && { existingId: existing.topicId }),
    };
  });

  const skills: TaxonomySuggestion["skills"] = (parsed.skills || []).map((s: any) => {
    const key = s.skillKey || s.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const catKey = s.categoryKey || s.category?.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "general";
    const existingSkill = skillMap.get(key) || skillNameMap.get(s.name.toLowerCase());
    const existingCat = categoryMap.get(catKey) || categoryNameMap.get((s.category || "").toLowerCase());
    return {
      name: existingSkill?.name || s.name,
      skillKey: existingSkill?.skillKey || key,
      category: existingCat?.name || s.category || "General",
      categoryKey: existingCat?.categoryKey || catKey,
      proficiencyLevel: s.proficiencyLevel || "beginner",
      description: s.description,
      action: existingSkill ? "reuse" as const : "create_new" as const,
      ...(existingSkill && { existingId: existingSkill.skillId }),
      ...(existingCat && { existingCategoryId: existingCat.categoryId }),
    };
  });

  const tags: string[] = (parsed.tags || []).map((t: string) =>
    t.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "")
  ).filter(Boolean);

  return { topics, skills, tags };
}

/**
 * Fallback taxonomy generation without AI — extracts from suggestedTaxonomy
 * provided by Studio, matching against existing system taxonomy.
 */
export function matchTaxonomyWithoutAI(
  suggestedTopics: string[],
  suggestedSkills: Array<{ name: string; category?: string; proficiencyLevel?: string }>,
  suggestedTags: string[],
  existingTopics: Array<{ topicId: string; name: string; topicKey: string }>,
  existingSkills: Array<{ skillId: string; name: string; skillKey: string; categoryId?: string | null }>,
  existingCategories: Array<{ categoryId: string; name: string; categoryKey: string }>
): TaxonomySuggestion {
  const topicNameMap = new Map(existingTopics.map(t => [t.name.toLowerCase(), t]));
  const skillNameMap = new Map(existingSkills.map(s => [s.name.toLowerCase(), s]));
  const categoryNameMap = new Map(existingCategories.map(c => [c.name.toLowerCase(), c]));

  const topics: TaxonomySuggestion["topics"] = suggestedTopics.map(name => {
    const existing = topicNameMap.get(name.toLowerCase());
    const key = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    return {
      name: existing?.name || name,
      topicKey: existing?.topicKey || key,
      action: existing ? "reuse" as const : "create_new" as const,
      ...(existing && { existingId: existing.topicId }),
    };
  });

  const skills: TaxonomySuggestion["skills"] = suggestedSkills.map(s => {
    const existing = skillNameMap.get(s.name.toLowerCase());
    const key = s.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const catKey = (s.category || "general").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const existingCat = s.category ? categoryNameMap.get(s.category.toLowerCase()) : undefined;
    return {
      name: existing?.name || s.name,
      skillKey: existing?.skillKey || key,
      category: existingCat?.name || s.category || "General",
      categoryKey: existingCat?.categoryKey || catKey,
      proficiencyLevel: s.proficiencyLevel || "beginner",
      action: existing ? "reuse" as const : "create_new" as const,
      ...(existing && { existingId: existing.skillId }),
      ...(existingCat && { existingCategoryId: existingCat.categoryId }),
    };
  });

  const tags = suggestedTags.map(t =>
    t.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "")
  ).filter(Boolean);

  return { topics, skills, tags };
}
