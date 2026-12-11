import type { Language } from "@/constants/languages";

export type BattleOutput =
  | { kind: "text"; text: string }
  | { kind: "audio"; audio: string /* data URL */ };

export type InferenceRequest =
  | { task: "translation"; text: string; source: Language; target: Language }
  | { task: "asr"; audio: { bytes: ArrayBuffer; type: string }; language: Language }
  | { task: "tts"; text: string; language: Language };

export class InferenceError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "InferenceError";
  }
}
