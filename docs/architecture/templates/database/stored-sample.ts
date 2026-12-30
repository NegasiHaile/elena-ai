/**
 * What the database really holds, table by table and row by row, after two
 * evaluations: a real-time one and one on a sample dataset. The other
 * templates show the same data grouped together; here it is split up, and rows
 * point to each other by id.
 *
 * Models, languages, domains and datasets are not here. Rows hold only their
 * ids ("lesan-mt", "am", "health"); the rest comes from the constants.
 */
export const TEMPLATE_STORED_SAMPLE = {
  // ── 1. Saved when a round starts ──────────────────────────────────────────
  rounds: [
    // Real time: which one is better?
    {
      id: "7f3c1a52-8f0e-4c55-9a57-2f6f0c1d9e10",
      task: "translation",
      source_code: "en",
      target_code: "am",
      input: "Take this medicine twice a day.",
      dataset_id: null,
      prompt_id: null,
      evaluations: { rate: false, rank: false, better: true },
      origin: "models",
      selector_version: "coverage-v1",
      probability: 1,
      created_at: "2026-12-31T10:00:00Z",
    },
    // Sample dataset: stars and an order
    {
      id: "5b0e6a3d-1c57-4f0e-9d0a-7e2b8c4f6a10",
      task: "translation",
      source_code: "en",
      target_code: "am",
      input: "Take this medicine twice a day.",
      dataset_id: "health",
      prompt_id: "take-medicine",
      evaluations: { rate: true, rank: true, better: false },
      origin: "dataset",
      selector_version: "dataset",
      probability: 1,
      created_at: "2026-12-31T10:05:00Z",
    },
  ],
  round_models: [
    { round_id: "7f3c1a52-8f0e-4c55-9a57-2f6f0c1d9e10", slot: "A", model_id: "google-translate-nmt", status: "succeeded", is_replacement: false, latency_ms: 420, model_version: null, output: "(translation A)" },
    { round_id: "7f3c1a52-8f0e-4c55-9a57-2f6f0c1d9e10", slot: "B", model_id: "lesan-mt", status: "succeeded", is_replacement: false, latency_ms: 610, model_version: null, output: "(translation B)" },

    { round_id: "5b0e6a3d-1c57-4f0e-9d0a-7e2b8c4f6a10", slot: "A", model_id: "google-translate-nmt", status: "succeeded", is_replacement: false, latency_ms: null, model_version: null, output: "(translation A)" },
    { round_id: "5b0e6a3d-1c57-4f0e-9d0a-7e2b8c4f6a10", slot: "B", model_id: "lesan-mt", status: "succeeded", is_replacement: false, latency_ms: null, model_version: null, output: "(translation B)" },
    { round_id: "5b0e6a3d-1c57-4f0e-9d0a-7e2b8c4f6a10", slot: "C", model_id: "nllb-200-3.3b", status: "succeeded", is_replacement: false, latency_ms: null, model_version: null, output: "(translation C)" },
  ],

  // ── 2. Saved when the person presses Submit, in one transaction ───────────
  evaluators: [{ id: "c0a8017e-3b7b-4a53-8a06-5d1f6b1f2a44", created_at: "2026-12-31T09:58:00Z" }],
  evaluations: [
    { round_id: "7f3c1a52-8f0e-4c55-9a57-2f6f0c1d9e10", evaluator_id: "c0a8017e-3b7b-4a53-8a06-5d1f6b1f2a44", domain_id: "health", winner: "model_b", created_at: "2026-12-31T10:01:30Z", excluded_at: null, excluded_reason: null },
    { round_id: "5b0e6a3d-1c57-4f0e-9d0a-7e2b8c4f6a10", evaluator_id: "c0a8017e-3b7b-4a53-8a06-5d1f6b1f2a44", domain_id: "health", winner: null, created_at: "2026-12-31T10:07:00Z", excluded_at: null, excluded_reason: null },
  ],
  // Stars and order, one row per output. The real-time round asked for neither, so it has no rows.
  evaluation_results: [
    { round_id: "5b0e6a3d-1c57-4f0e-9d0a-7e2b8c4f6a10", slot: "A", model_id: "google-translate-nmt", rate: 4, rank: 2 },
    { round_id: "5b0e6a3d-1c57-4f0e-9d0a-7e2b8c4f6a10", slot: "B", model_id: "lesan-mt", rate: 5, rank: 1 },
    { round_id: "5b0e6a3d-1c57-4f0e-9d0a-7e2b8c4f6a10", slot: "C", model_id: "nllb-200-3.3b", rate: 2, rank: 3 },
  ],
  // Only real models count, so only the real-time round is here.
  pair_counts: [{ task: "translation", scope: "en:am", model_a: "google-translate-nmt", model_b: "lesan-mt", compared: 1 }],

  // ── 3. Saved when the leaderboard is recomputed, from many evaluations ────
  leaderboard_snapshots: [{ id: 1, method: "bradley-terry-v1", data_until: "2026-12-31T12:00:00Z", leaderboard_publish_date: "2026-12-31" }],
  leaderboard_rows: [
    { snapshot_id: 1, task: "translation", scope: "en:am", category: "overall", model_id: "lesan-mt", rank: 1, rank_lower: 1, rank_upper: 2, rating: 1038, rating_lower: 998.8, rating_upper: 1077.2, variance: 400, vote_count: 140, avg_rate: null, is_provisional: false },
    { snapshot_id: 1, task: "translation", scope: "en:am", category: "overall", model_id: "google-translate-nmt", rank: 2, rank_lower: 1, rank_upper: 2, rating: 1015, rating_lower: 975.8, rating_upper: 1054.2, variance: 400, vote_count: 152, avg_rate: null, is_provisional: false },
  ],
};
