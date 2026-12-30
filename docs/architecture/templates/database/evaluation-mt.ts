/**
 * Translation evaluation: the input and each output are text.
 * Real time: two models run on the person's own text, and the person chooses the better translation.
 * Tables: rounds, round_models, evaluations.
 */
export const TEMPLATE_EVALUATION_MT = {
  // ── The request ───────────────────────────────────────────────────────────
  id: "7f3c1a52-8f0e-4c55-9a57-2f6f0c1d9e10",
  task: "translation",
  source_code: "en",
  target_code: "am",
  input: "Take this medicine twice a day.",
  dataset_id: null, // set when the input is a sample (see evaluation-dataset.ts)
  prompt_id: null,
  // What the round asked for: the service's `realtime.evaluations` when it started.
  // If only one model supports the language there is nothing to compare: rate is true, better is false.
  evaluations: { rate: false, rank: false, better: true },
  origin: "models", // "models" (ran live) | "dataset" (stored outputs) | "placeholder" (demo)
  // How the models were chosen, so fairness can be checked later.
  selection: { selector_version: "coverage-v1", probability: 0.25 },
  created_at: "2026-12-31T10:00:00Z",

  // ── The outputs, and every model that was called ──────────────────────────
  models: [
    {
      slot: "A", // position on screen
      model_id: "google-translate-nmt", // an id from src/constants/models.ts, never the name
      output: "(translation A)",
      status: "succeeded", // "succeeded" | "failed" | "timeout"
      is_replacement: false,
      latency_ms: 420,
      model_version: null, // when the provider reports one
      rate: null, // stars, 1 to 5. Not asked for
      rank: null, // 1 = best. Not asked for
    },
    {
      slot: null, // failed, so never shown
      model_id: "nllb-200-3.3b",
      output: null,
      status: "timeout",
      is_replacement: false,
      latency_ms: 60000,
      model_version: null,
      rate: null,
      rank: null,
    },
    {
      slot: "B",
      model_id: "lesan-mt",
      output: "(translation B)",
      status: "succeeded",
      is_replacement: true, // took the failed model's place
      latency_ms: 610,
      model_version: null,
      rate: null,
      rank: null,
    },
  ],

  // ── The person's answer. All null until they submit ───────────────────────
  winner: "model_b", // "Translation B is better". "model_a" = slot A, "model_b" = slot B, as in Arena
  domain_id: "health",
  evaluator_id: "c0a8017e-3b7b-4a53-8a06-5d1f6b1f2a44", // anonymous
  evaluated_at: "2026-12-31T10:01:30Z",
  excluded_at: null, // set with a reason when it is spam. Never deleted
  excluded_reason: null,
};
