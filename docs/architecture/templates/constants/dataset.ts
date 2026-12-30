/**
 * Sample dataset: files in the code (src/data/<folder>), not in the database.
 * In the app it is split in two: dataset.json has everything except the
 * outputs, and one file per target language (am.json) has the outputs.
 */
export const TEMPLATE_DATASET = {
  id: "health", // never change it
  name: "Health sample data", // shown in the Data dropdown
  description: "Clinical instructions and patient questions in English.",
  task: "translation",
  source: "en",
  targets: ["am"],

  // What people are asked for, in translation, speech to text and text to speech.
  // At least one must be true.
  evaluations: {
    rate: true, // give each output 1 to 5 stars: true | false | null
    rank: true, // put the outputs in order, best to worst: true | false | null
    better: false, // choose the better one, when there are exactly two: true | false | null
  },

  // Optional: the only prompts speech recognition offers in a language.
  // Languages not listed offer every prompt.
  asrPrompts: { am: ["take-medicine"] },

  prompts: [
    {
      id: "take-medicine", // never reuse one
      domain: "health",
      text: "Take this medicine twice a day.",

      // Two or more, as many models as you like.
      outputs: {
        am: [
          { model: "google-translate-nmt", text: "(translation A)", quality: "good" },
          { model: "lesan-mt", text: "(translation B)", quality: "good" },
          { model: "nllb-200-3.3b", text: "(translation C)", quality: "fair", note: "What is wrong with it" },
        ],
      },

      // Optional demo recordings for text to speech, in slot order: files in public/.
      // Played when no real models are connected.
      audio: {
        am: ["/demo-audios/am/health-sample/task-01-mode-A.mp3", "/demo-audios/am/health-sample/task-01-mode-B.mp3"],
      },

      // Optional demo recording for speech recognition: the clip people hear, and
      // the transcripts shown when no real models are connected.
      transcripts: {
        am: {
          audio: "/demo-audios/am/health-sample/task-01-mode-A.mp3",
          outputs: [
            { text: "(exact transcript)", quality: "good" },
            { text: "(transcript with mistakes)", quality: "fair", note: "What is wrong with it" },
          ],
        },
      },
    },
  ],
};
