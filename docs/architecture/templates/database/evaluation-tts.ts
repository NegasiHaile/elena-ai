/**
 * Text-to-speech evaluation: the input is text, each output is audio.
 * Real time: two models run on the person's own text, and the person chooses the better audio.
 * Tables: rounds, round_models, evaluations.
 */
export const TEMPLATE_EVALUATION_TTS = {
  // ── The request ───────────────────────────────────────────────────────────
  id: "e94b2f0c-6c0b-4f5d-9b0e-3d2c5a7e8f43",
  task: "tts",
  source_code: null, // translation only
  target_code: "sw", // the language spoken
  input: "Habari ya asubuhi",
  dataset_id: null, // set when the input is a sample (see evaluation-dataset.ts)
  prompt_id: null,
  evaluations: { rate: false, rank: false, better: true }, // what the round asked for
  origin: "models",
  selection: { selector_version: "coverage-v1", probability: 1 },
  created_at: "2026-12-31T11:00:00Z",

  // ── The outputs ───────────────────────────────────────────────────────────
  models: [
    {
      slot: "A",
      model_id: "mms-tts",
      output: "audio/tts/sw/e94b2f0c-A.wav",
      status: "succeeded",
      is_replacement: false,
      latency_ms: 2100,
      model_version: null,
      rate: null, // not asked for
      rank: null, // not asked for
    },
    {
      slot: "B",
      model_id: "seamless-m4t-v2-tts",
      output: "audio/tts/sw/e94b2f0c-B.wav",
      status: "succeeded",
      is_replacement: false,
      latency_ms: 1800,
      model_version: null,
      rate: null,
      rank: null,
    },
  ],

  // ── The person's answer. All null until they submit ───────────────────────
  winner: "model_b", // "Audio B is better"
  domain_id: "general",
  evaluator_id: "c0a8017e-3b7b-4a53-8a06-5d1f6b1f2a44", // anonymous
  evaluated_at: "2026-12-31T11:01:00Z",
  excluded_at: null,
  excluded_reason: null,
};
