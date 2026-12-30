/**
 * Pair count: how often two models were compared, for fair selection. Add one
 * when an evaluation is submitted, for rounds with origin "models" only.
 */
export const TEMPLATE_PAIR_COUNT = {
  task: "translation",
  scope: "en:am", // "source:target", or one language for speech
  model_a: "google-translate-nmt", // alphabetical order here, not the slot
  model_b: "lesan-mt",
  compared: 1, // how many times
};
