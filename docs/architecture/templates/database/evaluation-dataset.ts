/**
 * Sample dataset evaluation: people give each output stars and put them in
 * order, because the dataset has `evaluations: { rate: true, rank: true }`.
 * Tables: rounds, round_models, evaluations, evaluation_results.
 *
 * This is a translation, which shows all the dataset's stored outputs. Speech
 * samples are saved the same way, but two models run live on the sample, so
 * their origin is "models".
 */
export const TEMPLATE_EVALUATION_DATASET = {
  // ── The request ───────────────────────────────────────────────────────────
  id: "5b0e6a3d-1c57-4f0e-9d0a-7e2b8c4f6a10",
  task: "translation",
  source_code: "en",
  target_code: "am",
  input: "Take this medicine twice a day.",
  dataset_id: "health", // the dataset's `id`
  prompt_id: "take-medicine", // the prompt's `id`
  evaluations: { rate: true, rank: true, better: false }, // the dataset's, when the round started
  origin: "dataset", // stored outputs: kept out of the real rankings
  selection: { selector_version: "dataset", probability: 1 }, // nothing was selected
  created_at: "2026-12-31T10:00:00Z",

  // ── The outputs: all the dataset has for the prompt, two or more ──────────
  models: [
    {
      slot: "A",
      model_id: "google-translate-nmt", // the output's `model` in the dataset
      output: "(translation A)",
      status: "succeeded",
      is_replacement: false,
      latency_ms: null, // stored output, no model was called
      model_version: null,
      rate: 4, // stars, 1 to 5
      rank: 2,
    },
    {
      slot: "B",
      model_id: "lesan-mt", // the output's `model` in the dataset
      output: "(translation B)",
      status: "succeeded",
      is_replacement: false,
      latency_ms: null, // stored output, no model was called
      model_version: null,
      rate: 5,
      rank: 1, // 1 = best
    },
    {
      slot: "C",
      model_id: "nllb-200-3.3b", // the output's `model` in the dataset
      output: "(translation C)",
      status: "succeeded",
      is_replacement: false,
      latency_ms: null, // stored output, no model was called
      model_version: null,
      rate: 2,
      rank: 3,
    },
  ],

  // ── The person's answer. All null until they submit ───────────────────────
  winner: null, // not asked for
  domain_id: "health",
  evaluator_id: "c0a8017e-3b7b-4a53-8a06-5d1f6b1f2a44", // anonymous
  evaluated_at: "2026-12-31T10:02:00Z",
  excluded_at: null,
  excluded_reason: null,
};
