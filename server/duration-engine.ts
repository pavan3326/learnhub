/**
 * Auto-computes estimated duration for CMS content based on block content analysis.
 * 
 * Buffer multiplier: 1.5x is applied to account for real-world learner pace
 * (navigation, re-reading, note-taking, context switching, etc.)
 * A raw 20 min estimate becomes ~30 min displayed.
 */

// Human pace buffer: raw computed time × 1.5
const BUFFER_MULTIPLIER = 1.5;

// Reading speeds (words per minute)
const READING_WPM = 200;          // average adult non-fiction reading speed
const CODE_READING_WPM = 80;      // developers read code much slower
const CALLOUT_READING_WPM = 150;  // callouts are read more carefully

// Fixed-time estimates (in minutes, before buffer)
const IMAGE_VIEW_MINS = 0.5;
const FILE_DOWNLOAD_MINS = 0.5;
const EMBED_VIEW_MINS = 2;

// Quiz/assessment estimates
const QUESTION_MINS = 1.5;  // per question including reading + answering

// SCORM fallback if no duration metadata
const SCORM_SLIDE_MINS = 2;

// Document estimate (if no page count)
const DOCUMENT_DEFAULT_MINS = 5;

interface ContentBlock {
  blockType: string;
  contentData: Record<string, any>;
}

interface DurationBreakdown {
  blockType: string;
  rawMinutes: number;
  description: string;
}

interface ComputedDuration {
  rawMinutes: number;
  bufferedMinutes: number;
  roundedMinutes: number;
  bufferMultiplier: number;
  breakdown: DurationBreakdown[];
}

/**
 * Strip HTML tags and return plain text for word counting.
 */
function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')    // remove tags
    .replace(/&nbsp;/g, ' ')     // decode common entities
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')        // collapse whitespace
    .trim();
}

/**
 * Count words in a string.
 */
function countWords(text: string): number {
  if (!text || !text.trim()) return 0;
  return text.trim().split(/\s+/).length;
}

/**
 * Compute estimated duration for a single content block (raw, no buffer).
 */
function computeBlockDuration(block: ContentBlock): DurationBreakdown {
  const data = block.contentData || {};

  switch (block.blockType) {
    case 'text':
    case 'rich_text': {
      const content = data.content || '';
      const words = countWords(stripHtml(content));
      const mins = words / READING_WPM;
      return { blockType: block.blockType, rawMinutes: mins, description: `${words} words @ ${READING_WPM} wpm` };
    }

    case 'video': {
      // If duration is stored in contentData, use it; otherwise estimate from title/context
      const durationMins = data.durationMins || data.duration ? (data.duration || 0) / 60 : 0;
      if (durationMins > 0) {
        return { blockType: 'video', rawMinutes: durationMins, description: `${Math.round(durationMins)} min video` };
      }
      // Fallback: no duration metadata available — use 5 min default
      return { blockType: 'video', rawMinutes: 5, description: 'Video (duration unknown, est. 5 min)' };
    }

    case 'audio': {
      const durationMins = data.durationMins || (data.duration ? data.duration / 60 : 0);
      if (durationMins > 0) {
        return { blockType: 'audio', rawMinutes: durationMins, description: `${Math.round(durationMins)} min audio` };
      }
      return { blockType: 'audio', rawMinutes: 3, description: 'Audio (duration unknown, est. 3 min)' };
    }

    case 'image': {
      const captionWords = countWords(stripHtml(data.caption || ''));
      const captionTime = captionWords / READING_WPM;
      const total = IMAGE_VIEW_MINS + captionTime;
      return { blockType: 'image', rawMinutes: total, description: `Image viewing${captionWords > 0 ? ` + ${captionWords} word caption` : ''}` };
    }

    case 'quiz': {
      // Inline quiz block: count questions (each quiz block is one question)
      const mins = QUESTION_MINS;
      return { blockType: 'quiz', rawMinutes: mins, description: `1 question @ ${QUESTION_MINS} min` };
    }

    case 'code': {
      const code = data.code || '';
      const words = countWords(code);
      const mins = words / CODE_READING_WPM;
      return { blockType: 'code', rawMinutes: mins, description: `${words} words of code @ ${CODE_READING_WPM} wpm` };
    }

    case 'callout': {
      const content = (data.title || '') + ' ' + (data.content || '');
      const words = countWords(stripHtml(content));
      const mins = words / CALLOUT_READING_WPM;
      return { blockType: 'callout', rawMinutes: mins, description: `${words} words @ ${CALLOUT_READING_WPM} wpm` };
    }

    case 'document': {
      return { blockType: 'document', rawMinutes: DOCUMENT_DEFAULT_MINS, description: 'Document review (est. 5 min)' };
    }

    case 'file': {
      return { blockType: 'file', rawMinutes: FILE_DOWNLOAD_MINS, description: 'File download' };
    }

    case 'embed': {
      return { blockType: 'embed', rawMinutes: EMBED_VIEW_MINS, description: 'External embed (est. 2 min)' };
    }

    case 'scorm': {
      // Use scorm package metadata if available
      const estimatedMins = data.estimatedDurationMins;
      if (estimatedMins && estimatedMins > 0) {
        return { blockType: 'scorm', rawMinutes: estimatedMins, description: `SCORM package (${estimatedMins} min from metadata)` };
      }
      const slides = data.totalSlides;
      if (slides && slides > 0) {
        const mins = slides * SCORM_SLIDE_MINS;
        return { blockType: 'scorm', rawMinutes: mins, description: `${slides} slides @ ${SCORM_SLIDE_MINS} min/slide` };
      }
      return { blockType: 'scorm', rawMinutes: 10, description: 'SCORM package (no metadata, est. 10 min)' };
    }

    case 'accordion': {
      const items = data.items || [];
      let totalWords = 0;
      for (const item of items) {
        totalWords += countWords(stripHtml(item.title || ''));
        totalWords += countWords(stripHtml(item.content || ''));
      }
      const mins = totalWords / READING_WPM;
      return { blockType: 'accordion', rawMinutes: mins, description: `${items.length} sections, ${totalWords} words` };
    }

    case 'tabs': {
      const tabs = data.tabs || [];
      let totalWords = 0;
      for (const tab of tabs) {
        totalWords += countWords(stripHtml(tab.label || ''));
        totalWords += countWords(stripHtml(tab.content || ''));
      }
      const mins = totalWords / READING_WPM;
      return { blockType: 'tabs', rawMinutes: mins, description: `${tabs.length} tabs, ${totalWords} words` };
    }

    default:
      return { blockType: block.blockType, rawMinutes: 1, description: `Unknown block type (est. 1 min)` };
  }
}

/**
 * Compute total estimated duration for a set of content blocks.
 */
export function computeUnitDuration(blocks: ContentBlock[]): ComputedDuration {
  const breakdown = blocks.map(computeBlockDuration);
  const rawMinutes = breakdown.reduce((sum, b) => sum + b.rawMinutes, 0);
  const bufferedMinutes = rawMinutes * BUFFER_MULTIPLIER;

  // Round up to nearest 5 minutes for clean display (minimum 5 min)
  const roundedMinutes = Math.max(5, Math.ceil(bufferedMinutes / 5) * 5);

  return {
    rawMinutes: Math.round(rawMinutes * 10) / 10,
    bufferedMinutes: Math.round(bufferedMinutes * 10) / 10,
    roundedMinutes,
    bufferMultiplier: BUFFER_MULTIPLIER,
    breakdown,
  };
}

/**
 * Compute module duration by summing all linked unit durations.
 */
export function computeModuleDuration(unitDurations: number[]): number {
  const total = unitDurations.reduce((sum, d) => sum + (d || 0), 0);
  return total;
}

/**
 * Compute product duration by summing all linked module durations.
 */
export function computeProductDuration(moduleDurations: number[]): number {
  const total = moduleDurations.reduce((sum, d) => sum + (d || 0), 0);
  return total;
}
