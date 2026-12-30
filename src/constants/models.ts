import type { Service } from "./services";

/**
 * Every model the arena knows, in one place: what people see (name,
 * organization, license), what it can do (service and languages) and how it is
 * called (provider, adapter, repo). Rounds, votes and the leaderboard store
 * only a model's `id`; everything else is looked up here.
 *
 *   getModel("nllb-200-3.3b")   one model by id
 *   modelsFor("mt")             the active models of a service
 *
 * Languages follow models: a language is offered for a service when an active
 * model lists it (src/constants/languages.ts). To add a model, add an entry
 * with its languages; to stop using one, change its `status`. Never delete or
 * rename the id of a model that has votes, or those votes stop counting.
 */

/** Our language id (src/constants/languages.ts) → the code the model expects. */
export type LanguageCodes = Readonly<Record<string, string>>;

/**
 * - draft:   being set up, shown nowhere
 * - active:  gets rounds and turns its languages on
 * - paused:  no new rounds for now; its results stay
 * - retired: no new rounds again; its results stay
 */
export type ModelStatus = "draft" | "active" | "paused" | "retired";

/**
 * Who runs the model. HF_ENDPOINT_<ID> can point any model somewhere else.
 * - hf-inference: Hugging Face's hosted inference (key: HF_TOKEN)
 * - hf-space:     the ELENAU AI Space, see hf-space/ (HF_SPACE_URL, HF_SPACE_KEY)
 */
export type Provider = "hf-inference" | "hf-space";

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

export type Model = {
  /** Permanent: family-version-size, lower case. Stored with every vote. */
  id: string;
  /** Shown to people; may change. */
  name: string;
  organization: string;
  license: string;
  /** Number of parameters, when published. */
  params?: string;
  description: string;
  /** Where to read about the model. */
  url: string;
  /** What it does. A model that does two things has one entry (and one rating) for each. */
  service: Service;
  status: ModelStatus;
  provider: Provider;
  adapter: Adapter;
  /** The provider's name for the model. "{code}" becomes the language's code. */
  repo: string;
  /** The languages it supports. Translation works between any two of them, unless `pairs` is set. */
  languages: LanguageCodes;
  /** Translation only: the directions it supports, when not all of them. */
  pairs?: readonly (readonly [source: string, target: string])[];
};

// ── Language codes per model family ─────────────────────────────────────────

/** NLLB-200: FLORES-200 codes. */
const NLLB: LanguageCodes = {
  om: "gaz_Latn", af: "afr_Latn", am: "amh_Ethi", ar: "arb_Arab", arz: "arz_Arab", ary: "ary_Arab",
  aeb: "aeb_Arab", bm: "bam_Latn", bem: "bem_Latn", zh: "zho_Hans", cjk: "cjk_Latn", din: "dik_Latn",
  dyu: "dyu_Latn", en: "eng_Latn", ee: "ewe_Latn", fon: "fon_Latn", fr: "fra_Latn", ff: "fuv_Latn",
  ha: "hau_Latn", ig: "ibo_Latn", kbp: "kbp_Latn", kea: "kea_Latn", kab: "kab_Latn", kam: "kam_Latn",
  kr: "knc_Latn", ki: "kik_Latn", kmb: "kmb_Latn", rw: "kin_Latn", kg: "kon_Latn", ln: "lin_Latn",
  lua: "lua_Latn", lg: "lug_Latn", luo: "luo_Latn", mg: "plt_Latn", mos: "mos_Latn", nso: "nso_Latn",
  nus: "nus_Latn", ny: "nya_Latn", rn: "run_Latn", sg: "sag_Latn", sn: "sna_Latn", so: "som_Latn",
  st: "sot_Latn", sw: "swh_Latn", ss: "ssw_Latn", taq: "taq_Latn", tzm: "tzm_Tfng", ti: "tir_Ethi",
  ts: "tso_Latn", tn: "tsn_Latn", tum: "tum_Latn", tw: "twi_Latn", umb: "umb_Latn", wo: "wol_Latn",
  xh: "xho_Latn", yo: "yor_Latn", zu: "zul_Latn",
};

/** M2M100 codes. */
const M2M: LanguageCodes = {
  af: "af", am: "am", ar: "ar", zh: "zh", en: "en", fr: "fr", ff: "ff", ha: "ha", ig: "ig", ln: "ln", lg: "lg",
  mg: "mg", nso: "ns", so: "so", sw: "sw", tn: "tn", wo: "wo", xh: "xh", yo: "yo", zu: "zu",
};

/** MADLAD-400 target tokens. */
const MADLAD: LanguageCodes = {
  om: "om", af: "af", am: "am", ar: "ar", bm: "bm", zh: "zh", en: "en", ee: "ee", fr: "fr", ff: "ff", ha: "ha",
  ig: "ig", rw: "rw", ln: "ln", lg: "lg", mg: "mg", ny: "ny", rn: "rn", sg: "sg", sn: "sn", so: "so", st: "st",
  sw: "sw", ti: "ti", ts: "ts", tn: "tn", tw: "ak", wo: "wo", xh: "xh", yo: "yo", zu: "zu",
};

/** Whisper codes. */
const WHISPER: LanguageCodes = {
  af: "af", am: "am", ar: "ar", zh: "zh", en: "en", fr: "fr", ha: "ha", ln: "ln", mg: "mg", sn: "sn", so: "so",
  sw: "sw", yo: "yo",
};

/** MMS-1B-all adapters (ISO 639-3). */
const MMS: LanguageCodes = {
  om: "orm", af: "afr", am: "amh", ar: "ara", bm: "bam", bem: "bem", din: "dik", dyu: "dyu", ee: "ewe",
  fon: "fon", ff: "ful", ha: "hau", ig: "ibo", kbp: "kbp", kea: "kea", kab: "kab", kam: "kam", ki: "kik",
  rw: "kin", ln: "lin", lg: "lug", luo: "luo", mg: "mlg", mos: "mos", nso: "nso", nus: "nus", ny: "nya",
  rn: "run", sg: "sag", sn: "sna", so: "som", sw: "swh", taq: "taq", ti: "tir", ts: "tso", tw: "aka", umb: "umb",
  wo: "wol", xh: "xho", yo: "yor", zu: "zul",
};

/** MMS-TTS: one checkpoint per language, facebook/mms-tts-<code>. */
const MMS_TTS: LanguageCodes = {
  om: "orm", am: "amh", ar: "ara", bm: "bam", bem: "bem", din: "dik", dyu: "dyu", ee: "ewe", fon: "fon",
  ff: "ful", ha: "hau", kbp: "kbp", kab: "kab", ki: "kik", rw: "kin", lg: "lug", mg: "mlg", mos: "mos",
  nus: "nus", ny: "nya", rn: "run", sg: "sag", sn: "sna", so: "som", sw: "swh", taq: "taq", ti: "tir", ts: "tso",
  tw: "aka", yo: "yor",
};

/** SeamlessM4T v2, languages it understands. */
const SEAMLESS: LanguageCodes = {
  om: "gaz", af: "afr", am: "amh", ar: "arb", arz: "arz", ary: "ary", ig: "ibo", kam: "kam", lg: "lug",
  luo: "luo", ny: "nya", sn: "sna", so: "som", sw: "swh", xh: "xho", yo: "yor", zu: "zul",
};

/** SeamlessM4T v2, languages it can speak. */
const SEAMLESS_TTS: LanguageCodes = {
  ar: "arb", sw: "swh",
};

// ── Models ──────────────────────────────────────────────────────────────────

export const MODELS: readonly Model[] = [
  // ── Translation ─────────────────────────────────────────────────
  {
    id: "nllb-200-distilled-600m",
    name: "NLLB-200 Distilled",
    organization: "Meta",
    license: "CC-BY-NC-4.0",
    params: "600M",
    description: "The smallest NLLB-200, distilled from the 54B model.",
    url: "https://huggingface.co/facebook/nllb-200-distilled-600M",
    service: "mt",
    status: "active",
    provider: "hf-space",
    adapter: "hf-translation",
    repo: "facebook/nllb-200-distilled-600M",
    languages: NLLB,
  },
  {
    id: "nllb-200-distilled-1.3b",
    name: "NLLB-200 Distilled",
    organization: "Meta",
    license: "CC-BY-NC-4.0",
    params: "1.3B",
    description: "A mid-size NLLB-200, distilled from the 54B model.",
    url: "https://huggingface.co/facebook/nllb-200-distilled-1.3B",
    service: "mt",
    status: "active",
    provider: "hf-space",
    adapter: "hf-translation",
    repo: "facebook/nllb-200-distilled-1.3B",
    languages: NLLB,
  },
  {
    id: "nllb-200-3.3b",
    name: "NLLB-200",
    organization: "Meta",
    license: "CC-BY-NC-4.0",
    params: "3.3B",
    description: "No Language Left Behind: translation between 200 languages.",
    url: "https://huggingface.co/facebook/nllb-200-3.3B",
    service: "mt",
    status: "active",
    provider: "hf-space",
    adapter: "hf-translation",
    repo: "facebook/nllb-200-3.3B",
    languages: NLLB,
  },
  {
    id: "m2m100-1.2b",
    name: "M2M100",
    organization: "Meta",
    license: "MIT",
    params: "1.2B",
    description: "Translation between 100 languages without going through English.",
    url: "https://huggingface.co/facebook/m2m100_1.2B",
    service: "mt",
    status: "active",
    provider: "hf-space",
    adapter: "hf-translation",
    repo: "facebook/m2m100_1.2B",
    languages: M2M,
  },
  {
    id: "madlad400-3b-mt",
    name: "MADLAD-400 MT",
    organization: "Google",
    license: "Apache-2.0",
    params: "3B",
    description: "Translation model trained on the MADLAD-400 dataset, for over 400 languages.",
    url: "https://huggingface.co/google/madlad400-3b-mt",
    service: "mt",
    status: "active",
    provider: "hf-space",
    adapter: "hf-madlad",
    repo: "google/madlad400-3b-mt",
    languages: MADLAD,
  },
  // ── Speech to text ──────────────────────────────────────────────
  {
    id: "whisper-large-v3",
    name: "Whisper Large v3",
    organization: "OpenAI",
    license: "MIT",
    params: "1.55B",
    description: "The largest Whisper speech recognition model.",
    url: "https://huggingface.co/openai/whisper-large-v3",
    service: "asr",
    status: "active",
    provider: "hf-inference",
    adapter: "hf-asr",
    repo: "openai/whisper-large-v3",
    languages: WHISPER,
  },
  {
    id: "whisper-large-v3-turbo",
    name: "Whisper Large v3 Turbo",
    organization: "OpenAI",
    license: "MIT",
    params: "809M",
    description: "A faster Whisper Large v3 with a smaller decoder.",
    url: "https://huggingface.co/openai/whisper-large-v3-turbo",
    service: "asr",
    status: "active",
    provider: "hf-inference",
    adapter: "hf-asr",
    repo: "openai/whisper-large-v3-turbo",
    languages: WHISPER,
  },
  {
    id: "whisper-small",
    name: "Whisper Small",
    organization: "OpenAI",
    license: "MIT",
    params: "244M",
    description: "A small Whisper model.",
    url: "https://huggingface.co/openai/whisper-small",
    service: "asr",
    status: "active",
    provider: "hf-space",
    adapter: "hf-asr",
    repo: "openai/whisper-small",
    languages: WHISPER,
  },
  {
    id: "mms-1b-all",
    name: "MMS-1B All",
    organization: "Meta",
    license: "CC-BY-NC-4.0",
    params: "1B",
    description: "Massively Multilingual Speech: recognition for over 1,000 languages.",
    url: "https://huggingface.co/facebook/mms-1b-all",
    service: "asr",
    status: "active",
    provider: "hf-space",
    adapter: "hf-asr",
    repo: "facebook/mms-1b-all",
    languages: MMS,
  },
  {
    id: "seamless-m4t-v2-asr",
    name: "SeamlessM4T v2",
    organization: "Meta",
    license: "CC-BY-NC-4.0",
    params: "2.3B",
    description: "Speech and text translation model, used here for speech recognition.",
    url: "https://huggingface.co/facebook/seamless-m4t-v2-large",
    service: "asr",
    status: "active",
    provider: "hf-space",
    adapter: "hf-seamless",
    repo: "facebook/seamless-m4t-v2-large",
    languages: SEAMLESS,
  },
  // ── Text to speech ──────────────────────────────────────────────
  {
    id: "mms-tts",
    name: "MMS-TTS",
    organization: "Meta",
    license: "CC-BY-NC-4.0",
    params: "36M",
    description: "Massively Multilingual Speech: one voice model per language.",
    url: "https://huggingface.co/facebook/mms-tts",
    service: "tts",
    status: "active",
    provider: "hf-space",
    adapter: "hf-tts",
    repo: "facebook/mms-tts-{code}",
    languages: MMS_TTS,
  },
  {
    id: "seamless-m4t-v2-tts",
    name: "SeamlessM4T v2",
    organization: "Meta",
    license: "CC-BY-NC-4.0",
    params: "2.3B",
    description: "Speech and text translation model, used here for speech synthesis.",
    url: "https://huggingface.co/facebook/seamless-m4t-v2-large",
    service: "tts",
    status: "active",
    provider: "hf-space",
    adapter: "hf-seamless",
    repo: "facebook/seamless-m4t-v2-large",
    languages: SEAMLESS_TTS,
  },
];

/** One model by its id, whatever its status. */
export function getModel(id: string): Model | undefined {
  return MODELS.find((m) => m.id === id);
}

/** The active models of a service: the ones that get rounds. */
export function modelsFor(service: Service): Model[] {
  return MODELS.filter((m) => m.service === service && m.status === "active");
}

/** The active models of a service that support a language. */
export function modelsForLanguage(service: Service, code: string): Model[] {
  return modelsFor(service).filter((m) => code in m.languages);
}
