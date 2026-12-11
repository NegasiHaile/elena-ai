import type { Language } from "./languages";

export const TASKS = ["translation", "asr", "tts"] as const;
export type Task = (typeof TASKS)[number];

export const TASK_META: Record<Task, { label: string; short: string; href: string; description: string }> = {
  translation: {
    label: "Translation",
    short: "MT",
    href: "/mt",
    description: "Enter text, compare anonymous translations, rank them.",
  },
  asr: {
    label: "Speech to Text",
    short: "ASR",
    href: "/asr",
    description: "Record or upload audio, compare anonymous transcripts, rank them.",
  },
  tts: {
    label: "Text to Speech",
    short: "TTS",
    href: "/tts",
    description: "Enter text, listen to anonymous voices, rank them.",
  },
};

export function isTask(value: unknown): value is Task {
  return typeof value === "string" && (TASKS as readonly string[]).includes(value);
}

/**
 * How a model is called. Each adapter lives in `src/lib/inference`.
 * - hf-translation: HF `translation` task with src_lang / tgt_lang
 * - hf-madlad:      HF text2text with a `<2xx>` target prefix
 * - hf-asr:         HF `automatic-speech-recognition`, raw audio body
 * - hf-tts:         HF `text-to-speech`, returns audio bytes
 * - hf-seamless:    SeamlessM4T v2 behind a dedicated endpoint (HF_ENDPOINT_<ID>);
 *                   JSON `{ inputs, parameters: { task, src_lang?, tgt_lang } }`,
 *                   where ASR inputs are base64 audio. Returns `{ text }` or audio.
 */
export type Adapter = "hf-translation" | "hf-madlad" | "hf-asr" | "hf-tts" | "hf-seamless";

export type ModelSpec = {
  id: string; // stable internal id, used in votes
  task: Task;
  name: string;
  org: string;
  license: string;
  params?: string;
  url: string;
  adapter: Adapter;
  /** HF repo id. May depend on the language (e.g. MMS-TTS ships one model per language). */
  repo: (ctx: { source?: Language; target?: Language; language?: Language }) => string;
  /** Whether the model can handle this request. */
  supports: (ctx: { source?: Language; target?: Language; language?: Language }) => boolean;
};

const fixed = (repo: string) => () => repo;
const hf = (repo: string) => `https://huggingface.co/${repo}`;

export const MODELS: ModelSpec[] = [
  // ── Translation ─────────────────────────────────────────────
  {
    id: "nllb-200-distilled-600m",
    task: "translation",
    name: "NLLB-200 Distilled",
    org: "Meta",
    license: "CC-BY-NC-4.0",
    params: "600M",
    url: hf("facebook/nllb-200-distilled-600M"),
    adapter: "hf-translation",
    repo: fixed("facebook/nllb-200-distilled-600M"),
    supports: ({ source, target }) => !!source?.nllb && !!target?.nllb,
  },
  {
    id: "nllb-200-distilled-1.3b",
    task: "translation",
    name: "NLLB-200 Distilled",
    org: "Meta",
    license: "CC-BY-NC-4.0",
    params: "1.3B",
    url: hf("facebook/nllb-200-distilled-1.3B"),
    adapter: "hf-translation",
    repo: fixed("facebook/nllb-200-distilled-1.3B"),
    supports: ({ source, target }) => !!source?.nllb && !!target?.nllb,
  },
  {
    id: "nllb-200-3.3b",
    task: "translation",
    name: "NLLB-200",
    org: "Meta",
    license: "CC-BY-NC-4.0",
    params: "3.3B",
    url: hf("facebook/nllb-200-3.3B"),
    adapter: "hf-translation",
    repo: fixed("facebook/nllb-200-3.3B"),
    supports: ({ source, target }) => !!source?.nllb && !!target?.nllb,
  },
  {
    id: "m2m100-1.2b",
    task: "translation",
    name: "M2M100",
    org: "Meta",
    license: "MIT",
    params: "1.2B",
    url: hf("facebook/m2m100_1.2B"),
    adapter: "hf-translation",
    repo: fixed("facebook/m2m100_1.2B"),
    supports: ({ source, target }) => !!source?.m2m && !!target?.m2m,
  },
  {
    id: "madlad400-3b-mt",
    task: "translation",
    name: "MADLAD-400 MT",
    org: "Google",
    license: "Apache-2.0",
    params: "3B",
    url: hf("google/madlad400-3b-mt"),
    adapter: "hf-madlad",
    repo: fixed("google/madlad400-3b-mt"),
    supports: ({ target }) => !!target?.madlad,
  },

  // ── Speech to text ──────────────────────────────────────────
  {
    id: "whisper-large-v3",
    task: "asr",
    name: "Whisper Large v3",
    org: "OpenAI",
    license: "MIT",
    params: "1.55B",
    url: hf("openai/whisper-large-v3"),
    adapter: "hf-asr",
    repo: fixed("openai/whisper-large-v3"),
    supports: ({ language }) => !!language?.whisper,
  },
  {
    id: "whisper-large-v3-turbo",
    task: "asr",
    name: "Whisper Large v3 Turbo",
    org: "OpenAI",
    license: "MIT",
    params: "809M",
    url: hf("openai/whisper-large-v3-turbo"),
    adapter: "hf-asr",
    repo: fixed("openai/whisper-large-v3-turbo"),
    supports: ({ language }) => !!language?.whisper,
  },
  {
    id: "whisper-small",
    task: "asr",
    name: "Whisper Small",
    org: "OpenAI",
    license: "MIT",
    params: "244M",
    url: hf("openai/whisper-small"),
    adapter: "hf-asr",
    repo: fixed("openai/whisper-small"),
    supports: ({ language }) => !!language?.whisper,
  },
  {
    id: "mms-1b-all",
    task: "asr",
    name: "MMS-1B All",
    org: "Meta",
    license: "CC-BY-NC-4.0",
    params: "1B",
    url: hf("facebook/mms-1b-all"),
    adapter: "hf-asr",
    repo: fixed("facebook/mms-1b-all"),
    supports: ({ language }) => !!language?.mms,
  },

  {
    id: "seamless-m4t-v2-asr",
    task: "asr",
    name: "SeamlessM4T v2",
    org: "Meta",
    license: "CC-BY-NC-4.0",
    params: "2.3B",
    url: hf("facebook/seamless-m4t-v2-large"),
    adapter: "hf-seamless",
    repo: fixed("facebook/seamless-m4t-v2-large"),
    supports: ({ language }) => !!language?.seamless,
  },

  // ── Text to speech ──────────────────────────────────────────
  {
    id: "mms-tts",
    task: "tts",
    name: "MMS-TTS",
    org: "Meta",
    license: "CC-BY-NC-4.0",
    params: "36M",
    url: hf("facebook/mms-tts"),
    adapter: "hf-tts",
    repo: ({ language }) => `facebook/mms-tts-${language?.mmsTts}`,
    supports: ({ language }) => !!language?.mmsTts,
  },
  {
    id: "seamless-m4t-v2-tts",
    task: "tts",
    name: "SeamlessM4T v2",
    org: "Meta",
    license: "CC-BY-NC-4.0",
    params: "2.3B",
    url: hf("facebook/seamless-m4t-v2-large"),
    adapter: "hf-seamless",
    repo: fixed("facebook/seamless-m4t-v2-large"),
    supports: ({ language }) => !!language?.seamlessTts,
  },
];

/**
 * A round shows 2 or 3 outputs, chosen at random and capped by how many models
 * support the request. A language with a single model gets a one-output round
 * (rated with stars, not ranked).
 */
export const MIN_BATTLE_SIZE = 1;
export const MAX_BATTLE_SIZE = 3;

export function getModel(id: string) {
  return MODELS.find((m) => m.id === id);
}

export function modelsForTask(task: Task) {
  return MODELS.filter((m) => m.task === task);
}

/** Public, serialisable view of a model (no functions). */
export type ModelInfo = Pick<ModelSpec, "id" | "name" | "org" | "license" | "params" | "url">;

export function toModelInfo(m: ModelSpec): ModelInfo {
  return { id: m.id, name: m.name, org: m.org, license: m.license, params: m.params, url: m.url };
}
