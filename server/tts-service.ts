import { getAIClient } from "./ai-client";
import fs from "fs";
import path from "path";
import crypto from "crypto";

const TTS_DIR = path.join(
  process.env.LOCAL_STORAGE_PATH || "./storage",
  "tts"
);

// Ensure the TTS storage directory exists
function ensureTTSDir() {
  if (!fs.existsSync(TTS_DIR)) {
    fs.mkdirSync(TTS_DIR, { recursive: true });
  }
}

/**
 * Generate TTS audio from text using OpenAI's tts-1 model.
 * Returns the relative URL path to the generated audio file.
 */
export async function generateTTSAudio(
  text: string,
  voice: "alloy" | "echo" | "fable" | "onyx" | "nova" | "shimmer" = "nova"
): Promise<string> {
  if (!text || text.trim().length === 0) {
    throw new Error("Text is required for TTS generation");
  }

  ensureTTSDir();

  // Deterministic filename based on text + voice to avoid regenerating same content
  const hash = crypto
    .createHash("sha256")
    .update(`${voice}:${text}`)
    .digest("hex")
    .substring(0, 16);
  const filename = `tts_${hash}.mp3`;
  const filePath = path.join(TTS_DIR, filename);

  // Return existing file if already generated
  if (fs.existsSync(filePath)) {
    return `/api/tts/audio/${filename}`;
  }

  const client = getAIClient();
  const response = await client.audio.speech.create({
    model: "tts-1",
    voice,
    input: text,
    response_format: "mp3",
  });

  const buffer = Buffer.from(await response.arrayBuffer());
  fs.writeFileSync(filePath, buffer);

  return `/api/tts/audio/${filename}`;
}

/**
 * Generate TTS audio for all voice-over text in a simulation.
 * Returns a map of stepId/hotspotId → audio URL.
 */
export async function generateSimulationAudio(
  steps: Array<{
    stepId: string;
    voiceOverText?: string | null;
    hotspots?: Array<{
      hotspotId: string;
      voiceOverText?: string | null;
    }>;
  }>,
  voice: "alloy" | "echo" | "fable" | "onyx" | "nova" | "shimmer" = "nova"
): Promise<{
  stepAudioUrls: Record<string, string>;
  hotspotAudioUrls: Record<string, string>;
}> {
  const stepAudioUrls: Record<string, string> = {};
  const hotspotAudioUrls: Record<string, string> = {};

  for (const step of steps) {
    if (step.voiceOverText?.trim()) {
      stepAudioUrls[step.stepId] = await generateTTSAudio(step.voiceOverText, voice);
    }
    if (step.hotspots) {
      for (const hotspot of step.hotspots) {
        if (hotspot.voiceOverText?.trim()) {
          hotspotAudioUrls[hotspot.hotspotId] = await generateTTSAudio(hotspot.voiceOverText, voice);
        }
      }
    }
  }

  return { stepAudioUrls, hotspotAudioUrls };
}

/** Serve a TTS audio file; returns the absolute filesystem path or null. */
export function getTTSFilePath(filename: string): string | null {
  // Sanitize: only allow alphanumeric, underscore, dot, hyphen
  const safe = path.basename(filename).replace(/[^a-zA-Z0-9._-]/g, "");
  const filePath = path.join(TTS_DIR, safe);
  if (fs.existsSync(filePath)) return filePath;
  return null;
}
