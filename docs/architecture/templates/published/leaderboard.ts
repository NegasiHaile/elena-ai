/**
 * Leaderboard as PUBLISHED: what the page, the API and a downloadable dataset
 * show. Not stored: built from ../database/leaderboard.ts, with the name,
 * organization and license looked up from the model.
 *
 * The first group of fields has the same names as Arena's public dataset:
 * https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset
 * One flat row per model, so it opens directly as a table or CSV.
 */
export const TEMPLATE_PUBLISHED_LEADERBOARD = [
  {
    // Same fields as Arena
    model_name: "Lesan",
    organization: "Lesan",
    license: "Proprietary",
    rating: 1038,
    rating_lower: 998.8,
    rating_upper: 1077.2,
    variance: 400,
    vote_count: 140,
    rank: 1,
    category: "overall", // or a domain id, such as "health"
    leaderboard_publish_date: "2026-12-26",

    // Added by ELENAU
    model_id: "lesan-mt", // names can change, this can't
    task: "translation",
    source_language: "en", // null for speech
    target_language: "am",
    rank_lower: 1,
    rank_upper: 2,
    avg_rate: null,
    is_provisional: false,
  },
  {
    model_name: "Google Translate",
    organization: "Google",
    license: "Proprietary",
    rating: 1015,
    rating_lower: 977.8,
    rating_upper: 1052.2,
    variance: 361,
    vote_count: 152,
    rank: 2,
    category: "overall",
    leaderboard_publish_date: "2026-12-26",

    model_id: "google-translate-nmt",
    task: "translation",
    source_language: "en",
    target_language: "am",
    rank_lower: 1,
    rank_upper: 2,
    avg_rate: null,
    is_provisional: false,
  },
];
