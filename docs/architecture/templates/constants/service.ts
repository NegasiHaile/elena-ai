/**
 * Services: a CONSTANT in the code (src/constants/services.ts), not in the
 * database. `realtime` is what people are asked for when models run on their
 * own text or audio. Sample datasets have their own `evaluations` (see dataset.ts).
 */
export const TEMPLATE_SERVICES = [
  {
    id: "mt", // used by the models: service: "mt"
    task: "translation", // stored with every round; never change it
    name: "Translation", // shown to people
    output: "Translation", // "… A is better"
    realtime: {
      evaluations: {
        rate: false, // give each output 1 to 5 stars
        rank: false, // put the outputs in order, best to worst
        better: true, // "Translation A is better". At least one must be true
      },
    },
  },
  {
    id: "asr",
    task: "asr",
    name: "Speech to Text",
    output: "Transcription", // "… A is better"
    realtime: { evaluations: { rate: false, rank: false, better: true } },
  },
  {
    id: "tts",
    task: "tts",
    name: "Text to Speech",
    output: "Audio", // "… A is better"
    realtime: { evaluations: { rate: false, rank: false, better: true } },
  },
];
