import { SAMPLE_PROMPTS } from "@/constants/sample-prompts";
import { SHOWCASES } from "@/constants/showcase";
import type { InferenceRequest } from "./inference/types";

/** Hand-picked demo outputs for this request (src/constants/showcase.ts), or null. */
export function showcaseFor(req: InferenceRequest): string[] | null {
  if (req.task !== "translation") return null;
  const match = SHOWCASES.find(
    (s) =>
      s.source === req.source.code &&
      s.target === req.target.code &&
      SAMPLE_PROMPTS[s.sample]?.text.trim() === req.text.trim(),
  );
  return match?.outputs ?? null;
}
