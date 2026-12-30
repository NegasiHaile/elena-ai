import "server-only";
import type { Model } from "@/constants/models";
import { runDemo } from "./demo";
import { runHuggingFace } from "./huggingface";
import type { BattleOutput, InferenceRequest } from "./types";

export type InferenceMode = "live" | "demo";

export function inferenceMode(): InferenceMode {
  if (process.env.INFERENCE_MODE === "demo") return "demo";
  return process.env.HF_TOKEN || process.env.HF_SPACE_URL ? "live" : "demo";
}

/** `latency: false` skips the demo provider's simulated model delay (used for built-in samples). */
export function runModel(model: Model, req: InferenceRequest, opts?: { latency?: boolean }): Promise<BattleOutput> {
  return inferenceMode() === "live" ? runHuggingFace(model, req) : runDemo(model, req, opts);
}

export * from "./types";
