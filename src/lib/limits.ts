/** Input limits, shared by the browser and the API. */
export const MAX_WORDS = { translation: 250, tts: 100 } as const;
/** Hard character cap behind the word limit (guards against one endless "word"). */
export const MAX_TEXT = 5000;
export const MAX_REFERENCE = 2500;

const segmenter = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter(undefined, { granularity: "word" }) : null;

/**
 * Number of words in `text`. Uses Intl.Segmenter so scripts without spaces
 * (Chinese) count per word, not as one long token; falls back to whitespace.
 */
export function countWords(text: string): number {
  if (!text.trim()) return 0;
  if (!segmenter) return text.trim().split(/\s+/).length;
  let n = 0;
  for (const s of segmenter.segment(text)) if (s.isWordLike) n++;
  return n;
}
