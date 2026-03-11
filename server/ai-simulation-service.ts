import { GoogleGenAI } from "@google/genai";
import * as fs from "fs";
import * as path from "path";
import { getScormContentPath } from "./scorm-processor";
import { storage } from "./storage";

// ─── Types ─────────────────────────────────────────────────────────────────

interface GeneratedHotspot {
  hotspotType: "click" | "type" | "select" | "drag";
  label: string;
  xPercent: number;
  yPercent: number;
  widthPercent: number;
  heightPercent: number;
  isCorrect: boolean;
  isRequired: boolean;
  expectedValue?: string;
  feedbackCorrect: string;
  feedbackIncorrect: string;
  voiceOverText: string;
}

interface GeneratedStep {
  title: string;
  instructions: string;
  voiceOverText: string;
  hintText: string;
  successMessage: string;
  failureMessage: string;
  imageFile: string; // relative path in SCORM package
  hotspots: GeneratedHotspot[];
}

interface GeneratedSimulation {
  title: string;
  description: string;
  category: string;
  steps: GeneratedStep[];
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

function getGeminiClient(): GoogleGenAI {
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY environment variable is not set.");
  }
  return new GoogleGenAI({ apiKey });
}

// ─── SCORM Slide Extraction ────────────────────────────────────────────────

const IMAGE_EXTENSIONS = new Set([".png", ".jpg", ".jpeg", ".gif", ".webp", ".svg", ".bmp"]);

/**
 * Recursively find all image files in a SCORM extraction directory.
 * Returns paths relative to the extraction root.
 */
function findImagesInDirectory(dir: string, basePath = ""): string[] {
  const images: string[] = [];
  
  if (!fs.existsSync(dir)) return images;
  
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const relativePath = basePath ? `${basePath}/${entry.name}` : entry.name;
    
    if (entry.isDirectory()) {
      images.push(...findImagesInDirectory(path.join(dir, entry.name), relativePath));
    } else if (entry.isFile() && IMAGE_EXTENSIONS.has(path.extname(entry.name).toLowerCase())) {
      images.push(relativePath);
    }
  }
  
  return images;
}

/**
 * Extract HTML content from SCORM package files for context analysis.
 * Reads the main launch HTML plus related HTML files, extracting text content.
 */
function extractTextFromHtml(htmlContent: string): string {
  // Strip HTML tags, keep text
  return htmlContent
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

function extractHtmlContext(extractedDir: string, maxChars = 5000): string {
  const htmlFiles: string[] = [];
  
  function findHtml(dir: string) {
    if (!fs.existsSync(dir)) return;
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.isDirectory()) {
        findHtml(path.join(dir, entry.name));
      } else if (entry.isFile() && /\.(html?|htm)$/i.test(entry.name)) {
        htmlFiles.push(path.join(dir, entry.name));
      }
    }
  }
  
  findHtml(extractedDir);
  
  let text = "";
  for (const file of htmlFiles.slice(0, 10)) { // Limit to 10 files
    try {
      const content = fs.readFileSync(file, "utf-8");
      text += extractTextFromHtml(content) + "\n\n";
      if (text.length > maxChars) break;
    } catch { /* skip unreadable files */ }
  }
  
  return text.substring(0, maxChars);
}

// ─── Image list for SCORM package ──────────────────────────────────────────

export async function getScormSlides(packageId: string): Promise<{ images: string[]; title: string; description: string }> {
  const pkg = await storage.getScormPackage(packageId);
  if (!pkg) throw new Error("SCORM package not found");
  
  const extractedDir = getScormContentPath(pkg.extractedPath);
  if (!fs.existsSync(extractedDir)) {
    throw new Error("SCORM extracted content not found on disk");
  }
  
  const images = findImagesInDirectory(extractedDir);
  
  // Filter out tiny icons/buttons (< 5KB typically) by checking file size
  const filteredImages = images.filter(img => {
    const filePath = path.join(extractedDir, img);
    try {
      const stat = fs.statSync(filePath);
      return stat.size > 5000; // > 5KB
    } catch { return false; }
  });
  
  return {
    images: filteredImages,
    title: pkg.title || "Untitled",
    description: pkg.description || "",
  };
}

// ─── AI Simulation Generation ──────────────────────────────────────────────

const SIMULATION_SYSTEM_PROMPT = `You are an expert instructional designer specializing in creating interactive click-through training simulations.

Given a SCORM e-learning package's content (slide images, text content), generate an interactive simulation that teaches the same material through guided practice.

RULES:
- Create logical sequential steps, each with one screenshot/slide
- Each step should have ONE primary hotspot (the correct action) and optionally 1-2 distractor hotspots
- Hotspot coordinates are PERCENTAGE-based (0-100 for both x and y): xPercent positions the center horizontally, yPercent positions vertically
- Width/height are also percentages of the image dimensions
- Voice-over text should be conversational and guiding: "Now click on the Submit button", "Great! Let's fill in the form fields", "We'll handle the remaining fields automatically"
- Instructions should be clear and actionable
- Hints should give directional guidance without giving away the answer
- Generate 3-12 steps per simulation (match content complexity)

HOTSPOT TYPES:
- "click": User must click on an element (buttons, links, menus)
- "type": User must type text (form fields, search boxes) — set expectedValue
- "select": User must select from options (dropdowns)
- "drag": User must drag to a target (rarely used)

OUTPUT FORMAT: Return ONLY a JSON object:
{
  "title": "string — simulation title",
  "description": "string — what learners will practice",
  "category": "string — e.g., Software Training, Process Flow, Form Filling",
  "steps": [
    {
      "title": "string — brief step title",
      "instructions": "string — what the learner should do",
      "voiceOverText": "string — conversational narration for TTS",
      "hintText": "string — help text after wrong attempts",
      "successMessage": "string — shown on correct action",
      "failureMessage": "string — shown on wrong action",
      "imageFile": "string — filename of the screenshot to use from the provided list",
      "hotspots": [
        {
          "hotspotType": "click|type|select|drag",
          "label": "string — admin label",
          "xPercent": 50,
          "yPercent": 50,
          "widthPercent": 12,
          "heightPercent": 8,
          "isCorrect": true,
          "isRequired": true,
          "expectedValue": "string (for type hotspots only)",
          "feedbackCorrect": "string",
          "feedbackIncorrect": "string",
          "voiceOverText": "string — narration for this specific action"
        }
      ]
    }
  ]
}`;

export async function generateSimulationFromScorm(
  packageId: string,
  selectedImages: string[],
  userId: string
): Promise<{ simulationId: string }> {
  const pkg = await storage.getScormPackage(packageId);
  if (!pkg) throw new Error("SCORM package not found");
  
  const extractedDir = getScormContentPath(pkg.extractedPath);
  if (!fs.existsSync(extractedDir)) {
    throw new Error("SCORM extracted content not found");
  }
  
  // Gather context from SCORM HTML content
  const textContext = extractHtmlContext(extractedDir);
  
  // Build the user prompt
  const userPrompt = `Generate an interactive training simulation from this SCORM e-learning package.

PACKAGE INFO:
- Title: ${pkg.title || "Untitled"}
- Description: ${pkg.description || "No description"}

TEXT CONTENT FROM SLIDES:
${textContext || "(No text content extracted)"}

AVAILABLE SLIDE IMAGES (these are the screenshots to use for steps):
${selectedImages.map((img, i) => `${i + 1}. ${img}`).join("\n")}

Create a simulation using these images as step screenshots. Map each selected image to a logical step with appropriate hotspots and voice-over narration. The voice-over should guide the user through the process naturally, as if a trainer is walking them through it. For steps with multiple form fields, the voice can say things like "We'll auto-fill the remaining fields" or "Let's focus on the key input here."`;

  const ai = getGeminiClient();

  const result = await withRetry(async () => {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [{ parts: [{ text: userPrompt }] }],
      config: {
        systemInstruction: SIMULATION_SYSTEM_PROMPT,
        responseMimeType: "application/json",
        temperature: 0.7,
      },
    });
    const text = response.text || "";
    if (!text.trim()) throw new Error("Empty response from AI");
    return text;
  });

  const generated: GeneratedSimulation = parseJsonObject(result);
  
  // Create the simulation in DB
  const simulation = await storage.createSimulation({
    title: generated.title || pkg.title || "AI Generated Simulation",
    description: generated.description || pkg.description || "",
    category: generated.category || "AI Generated",
    status: "draft",
    enableVoiceOver: true,
    showHints: true,
    showFeedback: true,
    createdBy: userId,
  });
  
  try {
    // Create steps and hotspots
    for (let i = 0; i < generated.steps.length; i++) {
      const stepData = generated.steps[i];
      
      // Build the screenshot URL from SCORM extracted path
      let screenshotUrl: string | undefined;
      if (stepData.imageFile) {
        screenshotUrl = `/api/scorm-content/${pkg.packageId}/${stepData.imageFile}`;
      }
      
      const step = await storage.createSimulationStep({
        simulationId: simulation.simulationId,
        orderIndex: i,
        title: stepData.title || `Step ${i + 1}`,
        instructions: stepData.instructions || "",
        screenshotUrl,
        voiceOverText: stepData.voiceOverText || "",
        hintText: stepData.hintText || "",
        successMessage: stepData.successMessage || "Correct!",
        failureMessage: stepData.failureMessage || "Try again",
        pointsValue: 10,
      });
      
      // Create hotspots for this step
      if (stepData.hotspots && Array.isArray(stepData.hotspots)) {
        for (let j = 0; j < stepData.hotspots.length; j++) {
          const h = stepData.hotspots[j];
          await storage.createHotspot({
            stepId: step.stepId,
            hotspotType: h.hotspotType || "click",
            label: h.label || "",
            xPercent: Math.round(Math.max(0, Math.min(100, h.xPercent || 50))),
            yPercent: Math.round(Math.max(0, Math.min(100, h.yPercent || 50))),
            widthPercent: Math.round(Math.max(5, Math.min(50, h.widthPercent || 12))),
            heightPercent: Math.round(Math.max(3, Math.min(50, h.heightPercent || 8))),
            isCorrect: h.isCorrect ?? true,
            isRequired: h.isRequired ?? true,
            expectedValue: h.expectedValue || null,
            feedbackCorrect: h.feedbackCorrect || "Correct!",
            feedbackIncorrect: h.feedbackIncorrect || "Try again",
            voiceOverText: h.voiceOverText || "",
            orderIndex: j,
          });
        }
      }
    }
  } catch (dbError: any) {
    // Clean up the partially-created simulation so orphan records don't accumulate
    try { await storage.deleteSimulation(simulation.simulationId); } catch {}
    throw new Error(`Failed to save generated simulation: ${dbError.message}`);
  }
  
  return { simulationId: simulation.simulationId };
}
