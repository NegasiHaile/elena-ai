/** Word counting for the text limits (the limits themselves are in src/constants/limits.ts). */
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
