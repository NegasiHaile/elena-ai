/**
 * Model: a CONSTANT in the code, not in the database (src/constants/models.ts).
 * The database only stores the `id`, for example model_id: "lesan-mt".
 */
export const TEMPLATE_MODELS = [
  {
    id: "lesan-mt", // permanent: family-version-size. Never change or reuse it
    name: "Lesan", // shown to people, may change
    organization: "Lesan",
    license: "Proprietary",
    description: "Machine translation for Ethiopian and Eritrean languages.",
    url: "https://lesan.ai",
    service: "mt", // "mt" | "asr" | "tts"
    status: "draft", // "draft" | "active" | "paused" | "retired"

    // How it is called. The API key is an environment variable, never written here.
    provider: "lesan",
    adapter: "lesan", // the code that makes the call, in src/lib/inference
    repo: "default", // the provider's name for the model

    // Our language code → the code this model expects.
    // Making the model active turns these languages on.
    languages: { en: "en", am: "am", ti: "ti" },

    // Only when it can't translate between every two of them.
    // pairs: [["en", "am"], ["am", "en"]],
  },
];
