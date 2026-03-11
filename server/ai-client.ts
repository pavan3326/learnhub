import OpenAI from "openai";

let _client: OpenAI | null = null;

export function getAIClient(): OpenAI {
  if (_client) return _client;
  const apiKey = (process.env.OPENAI_API_KEY || "").trim();
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY environment variable is not set.");
  }
  _client = new OpenAI({ apiKey });
  return _client;
}

export async function withRetry<T>(fn: () => Promise<T>, maxRetries = 3, initialDelay = 2000): Promise<T> {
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

/**
 * Call OpenAI chat completion with JSON response format.
 * Replaces the Gemini generateContent pattern throughout the codebase.
 */
export async function generateJSON(opts: {
  systemPrompt: string;
  userPrompt: string;
  temperature?: number;
}): Promise<string> {
  const client = getAIClient();
  const result = await withRetry(async () => {
    const response = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: opts.systemPrompt },
        { role: "user", content: opts.userPrompt },
      ],
      response_format: { type: "json_object" },
      temperature: opts.temperature ?? 0.7,
    });
    const text = response.choices[0]?.message?.content || "";
    if (!text.trim()) throw new Error("Empty response from AI");
    return text;
  });
  return result;
}

export function parseJsonObject(text: string): any {
  try { return JSON.parse(text); } catch { /* continue */ }
  const fenceMatch = text.match(/```(?:json)?\s*\n?([\s\S]*?)\n?```/);
  if (fenceMatch) {
    try { return JSON.parse(fenceMatch[1].trim()); } catch { /* continue */ }
  }
  const objStart = text.indexOf("{");
  const objEnd = text.lastIndexOf("}");
  if (objStart !== -1 && objEnd > objStart) {
    try { return JSON.parse(text.substring(objStart, objEnd + 1)); } catch { /* continue */ }
  }
  throw new Error("Failed to parse AI response as JSON");
}

export function parseJsonArray(text: string): any[] {
  try {
    const parsed = JSON.parse(text);
    return Array.isArray(parsed) ? parsed : [parsed];
  } catch { /* continue */ }
  const fenceMatch = text.match(/```(?:json)?\s*\n?([\s\S]*?)\n?```/);
  if (fenceMatch) {
    try {
      const parsed = JSON.parse(fenceMatch[1].trim());
      return Array.isArray(parsed) ? parsed : [parsed];
    } catch { /* continue */ }
  }
  const arrStart = text.indexOf("[");
  const arrEnd = text.lastIndexOf("]");
  if (arrStart !== -1 && arrEnd > arrStart) {
    try { return JSON.parse(text.substring(arrStart, arrEnd + 1)); } catch { /* continue */ }
  }
  // Try as single object
  const objStart = text.indexOf("{");
  const objEnd = text.lastIndexOf("}");
  if (objStart !== -1 && objEnd > objStart) {
    try { return [JSON.parse(text.substring(objStart, objEnd + 1))]; } catch { /* continue */ }
  }
  throw new Error("Failed to parse AI response as JSON");
}
