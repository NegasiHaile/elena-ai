/**
 * Leaderboard as STORED: one snapshot with its rows.
 * Tables: leaderboard_snapshots, leaderboard_rows.
 *
 * Computed from evaluations, never typed in. Column names follow the dataset
 * Arena (LMArena) publishes; `scope`, the rank range, `avg_rate` and
 * `is_provisional` are our additions. The public version, with model names
 * filled in, is in ../published/leaderboard.ts.
 */
export const TEMPLATE_LEADERBOARD = {
  method: "bradley-terry-v1", // how the ratings were computed
  data_until: "2026-12-31T12:00:00Z", // evaluations up to this time
  leaderboard_publish_date: "2026-12-31",

  rows: [
    {
      task: "translation",
      scope: "en:am", // "source:target", one language for speech, or "*" for any
      category: "overall", // or a domain id, such as "health"
      model_id: "lesan-mt",
      rank: 1,
      rank_lower: 1, // best rank the evidence allows
      rank_upper: 2, // worst rank the evidence allows
      rating: 1038,
      rating_lower: 998.8, // 95% confidence interval
      rating_upper: 1077.2,
      variance: 400,
      vote_count: 140, // evaluations this model took part in
      avg_rate: null, // average stars. null when no counted round asked for them, as in real time now
      is_provisional: false,
    },
    {
      task: "translation",
      scope: "en:am",
      category: "overall",
      model_id: "google-translate-nmt",
      rank: 2,
      rank_lower: 1, // its interval overlaps the first model's: not clearly worse
      rank_upper: 2,
      rating: 1015,
      rating_lower: 977.8,
      rating_upper: 1052.2,
      variance: 361,
      vote_count: 152,
      avg_rate: null,
      is_provisional: false,
    },
    {
      task: "translation",
      scope: "en:am",
      category: "overall",
      model_id: "nllb-200-3.3b",
      rank: 3,
      rank_lower: 3,
      rank_upper: 3,
      rating: 930,
      rating_lower: 888.8,
      rating_upper: 971.2,
      variance: 441,
      vote_count: 131,
      avg_rate: null,
      is_provisional: false,
    },
    {
      task: "translation",
      scope: "en:am",
      category: "overall",
      model_id: "m2m100-1.2b",
      rank: null, // too few votes to rank yet
      rank_lower: null,
      rank_upper: null,
      rating: 1002,
      rating_lower: 806,
      rating_upper: 1198,
      variance: 10000,
      vote_count: 3,
      avg_rate: null,
      is_provisional: true,
    },
  ],
};
