/**
 * Speech-to-text evaluation: the input is audio, each output is text.
 * Real time: two models run on the person's own audio, and the person chooses the better transcription.
 * Tables: rounds, round_models, evaluations.
 */
export const TEMPLATE_EVALUATION_ASR = {
  // ── The request ───────────────────────────────────────────────────────────
  id: "a1d0c7de-52a4-4a0e-8a43-0f1a6f0f7b21",
  task: "asr",
  source_code: null, // translation only
  target_code: "am", // the language spoken
  input: "audio/asr/am/a1d0c7de.mp3", // storage path. Create the signed link when it is played
  dataset_id: null, // set when the input is a sample (see evaluation-dataset.ts)
  prompt_id: null,
  evaluations: { rate: false, rank: false, better: true }, // what the round asked for
  origin: "models",
  selection: { selector_version: "coverage-v1", probability: 0.1 },
  created_at: "2026-12-31T11:00:00Z",

  // ── The outputs ───────────────────────────────────────────────────────────
  models: [
    {
      slot: "A",
      model_id: "whisper-large-v3",
      output: "(transcription A)",
      status: "succeeded",
      is_replacement: false,
      latency_ms: 2100,
      model_version: null,
      rate: null, // not asked for
      rank: null, // not asked for
    },
    {
      slot: "B",
      model_id: "mms-1b-all",
      output: "(transcription B)",
      status: "succeeded",
      is_replacement: false,
      latency_ms: 1800,
      model_version: null,
      rate: null,
      rank: null,
    },
  ],

  // ── The person's answer. All null until they submit ───────────────────────
  winner: "model_b", // "Transcription B is better"
  domain_id: "general",
  evaluator_id: "c0a8017e-3b7b-4a53-8a06-5d1f6b1f2a44", // anonymous
  evaluated_at: "2026-12-31T11:01:00Z",
  excluded_at: null,
  excluded_reason: null,
};
