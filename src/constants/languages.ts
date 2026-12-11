/**
 * Every language the app knows, in one place. Edit a language here and the
 * change shows up everywhere: language pickers, leaderboard filters, the About
 * page counts, API validation and which models run for it.
 *
 * - `iso2` / `iso3`: ISO 639-1 and ISO 639-3 codes. The app identifies a
 *   language by `iso2`, or by `iso3` when there is no 2-letter code (see
 *   `code` below); stored votes and URLs use that id, so don't change it for
 *   an existing language.
 * - `services`: whether the language is offered for machine translation (mt),
 *   speech recognition (asr) and text-to-speech (tts). A language is listed
 *   for a service only when its flag is true.
 * - `models`: the code each open model family uses for the language. A model
 *   only runs for a language it has a code for, so turning a service on also
 *   needs at least one matching model code (in development the server warns
 *   about any language that has a service on but no model for it):
 *     mt  → nllb (NLLB-200), m2m (M2M100), madlad (MADLAD-400)
 *     asr → whisper (Whisper), mms (MMS-1B-all), seamless (SeamlessM4T v2)
 *     tts → mmsTts (facebook/mms-tts-<code>), seamlessTts (SeamlessM4T v2)
 * - `bridge`: a high-resource language (English, French, Chinese) offered only
 *   as the other side of a translation; at least one side must be African.
 * - `rtl`: written right to left.
 */

import type { Service } from "./services";

export type ModelCodes = {
  nllb?: string; // NLLB-200 / FLORES-200 code, e.g. amh_Ethi
  m2m?: string; // M2M100
  madlad?: string; // MADLAD-400 target token
  whisper?: string; // Whisper language
  mms?: string; // MMS-1B-all ASR adapter (ISO 639-3)
  mmsTts?: string; // MMS-TTS checkpoint suffix
  seamless?: string; // SeamlessM4T v2 code
  seamlessTts?: boolean; // SeamlessM4T v2 can also speak it
  bark?: boolean;
  kokoro?: boolean;
};

export type LanguageEntry = {
  name: string;
  native: string;
  iso2?: string;
  iso3: string;
  services: Record<Service, boolean>;
  models: ModelCodes;
  bridge?: boolean;
  rtl?: boolean;
};

export type Language = LanguageEntry & {
  /** The app's id for the language: `iso2`, or `iso3` when there is no 2-letter code. */
  code: string;
};

/** Kept in alphabetical order by name. */
const ENTRIES: LanguageEntry[] = [
  {
    name: "Afaan Oromo",
    native: "Afaan Oromoo",
    iso2: "om",
    iso3: "orm",
    services: { mt: true, asr: true, tts: true },
    models: { nllb: "gaz_Latn", madlad: "om", mms: "orm", mmsTts: "orm", seamless: "gaz" },
  },
  {
    name: "Afrikaans",
    native: "Afrikaans",
    iso2: "af",
    iso3: "afr",
    services: { mt: true, asr: true, tts: false },
    models: { nllb: "afr_Latn", m2m: "af", madlad: "af", whisper: "af", mms: "afr", seamless: "afr" },
  },
  {
    name: "Amharic",
    native: "አማርኛ",
    iso2: "am",
    iso3: "amh",
    services: { mt: true, asr: true, tts: true },
    models: { nllb: "amh_Ethi", m2m: "am", madlad: "am", whisper: "am", mms: "amh", mmsTts: "amh", seamless: "amh" },
  },
  {
    name: "Arabic",
    native: "العربية",
    iso2: "ar",
    iso3: "ara",
    rtl: true,
    services: { mt: true, asr: true, tts: true },
    models: { nllb: "arb_Arab", m2m: "ar", madlad: "ar", whisper: "ar", mms: "ara", mmsTts: "ara", seamless: "arb", seamlessTts: true },
  },
  {
    name: "Arabic (Egyptian)",
    native: "مصرى",
    iso3: "arz",
    rtl: true,
    services: { mt: true, asr: true, tts: false },
    models: { nllb: "arz_Arab", seamless: "arz" },
  },
  {
    name: "Arabic (Moroccan)",
    native: "الدارجة",
    iso3: "ary",
    rtl: true,
    services: { mt: true, asr: true, tts: false },
    models: { nllb: "ary_Arab", seamless: "ary" },
  },
  {
    name: "Arabic (Tunisian)",
    native: "تونسي",
    iso3: "aeb",
    rtl: true,
    services: { mt: true, asr: false, tts: false },
    models: { nllb: "aeb_Arab" },
  },
  {
    name: "Bambara",
    native: "Bamanankan",
    iso2: "bm",
    iso3: "bam",
    services: { mt: true, asr: true, tts: true },
    models: { nllb: "bam_Latn", madlad: "bm", mms: "bam", mmsTts: "bam" },
  },
  {
    name: "Bemba",
    native: "Ichibemba",
    iso3: "bem",
    services: { mt: true, asr: true, tts: true },
    models: { nllb: "bem_Latn", mms: "bem", mmsTts: "bem" },
  },
  {
    name: "Chinese (Simplified)",
    native: "中文",
    iso2: "zh",
    iso3: "zho",
    bridge: true,
    services: { mt: true, asr: false, tts: false },
    models: { nllb: "zho_Hans", m2m: "zh", madlad: "zh", whisper: "zh", bark: true, kokoro: true },
  },
  {
    name: "Chokwe",
    native: "Chokwe",
    iso3: "cjk",
    services: { mt: true, asr: false, tts: false },
    models: { nllb: "cjk_Latn" },
  },
  {
    name: "Dinka",
    native: "Thuɔŋjäŋ",
    iso3: "din",
    services: { mt: true, asr: true, tts: true },
    models: { nllb: "dik_Latn", mms: "dik", mmsTts: "dik" },
  },
  {
    name: "Dyula",
    native: "Julakan",
    iso3: "dyu",
    services: { mt: true, asr: true, tts: true },
    models: { nllb: "dyu_Latn", mms: "dyu", mmsTts: "dyu" },
  },
  {
    name: "English",
    native: "English",
    iso2: "en",
    iso3: "eng",
    bridge: true,
    services: { mt: true, asr: false, tts: false },
    models: { nllb: "eng_Latn", m2m: "en", madlad: "en", whisper: "en", bark: true, kokoro: true },
  },
  {
    name: "Ewe",
    native: "Eʋegbe",
    iso2: "ee",
    iso3: "ewe",
    services: { mt: true, asr: true, tts: true },
    models: { nllb: "ewe_Latn", madlad: "ee", mms: "ewe", mmsTts: "ewe" },
  },
  {
    name: "Fon",
    native: "Fɔ̀ngbè",
    iso3: "fon",
    services: { mt: true, asr: true, tts: true },
    models: { nllb: "fon_Latn", mms: "fon", mmsTts: "fon" },
  },
  {
    name: "French",
    native: "Français",
    iso2: "fr",
    iso3: "fra",
    bridge: true,
    services: { mt: true, asr: false, tts: false },
    models: { nllb: "fra_Latn", m2m: "fr", madlad: "fr", whisper: "fr", bark: true, kokoro: true },
  },
  {
    name: "Fulfulde",
    native: "Fulfulde",
    iso2: "ff",
    iso3: "ful",
    services: { mt: true, asr: true, tts: true },
    models: { nllb: "fuv_Latn", m2m: "ff", madlad: "ff", mms: "ful", mmsTts: "ful" },
  },
  {
    name: "Hausa",
    native: "Hausa",
    iso2: "ha",
    iso3: "hau",
    services: { mt: true, asr: true, tts: true },
    models: { nllb: "hau_Latn", m2m: "ha", madlad: "ha", whisper: "ha", mms: "hau", mmsTts: "hau" },
  },
  {
    name: "Igbo",
    native: "Igbo",
    iso2: "ig",
    iso3: "ibo",
    services: { mt: true, asr: true, tts: false },
    models: { nllb: "ibo_Latn", m2m: "ig", madlad: "ig", mms: "ibo", seamless: "ibo" },
  },
  {
    name: "Kabiyè",
    native: "Kabɩyɛ",
    iso3: "kbp",
    services: { mt: true, asr: true, tts: true },
    models: { nllb: "kbp_Latn", mms: "kbp", mmsTts: "kbp" },
  },
  {
    name: "Kabuverdianu",
    native: "Kabuverdianu",
    iso3: "kea",
    services: { mt: true, asr: true, tts: false },
    models: { nllb: "kea_Latn", mms: "kea" },
  },
  {
    name: "Kabyle",
    native: "Taqbaylit",
    iso3: "kab",
    services: { mt: true, asr: true, tts: true },
    models: { nllb: "kab_Latn", mms: "kab", mmsTts: "kab" },
  },
  {
    name: "Kamba",
    native: "Kikamba",
    iso3: "kam",
    services: { mt: true, asr: true, tts: false },
    models: { nllb: "kam_Latn", mms: "kam", seamless: "kam" },
  },
  {
    name: "Kanuri",
    native: "Kanuri",
    iso2: "kr",
    iso3: "kau",
    services: { mt: true, asr: false, tts: false },
    models: { nllb: "knc_Latn" },
  },
  {
    name: "Kikuyu",
    native: "Gĩkũyũ",
    iso2: "ki",
    iso3: "kik",
    services: { mt: true, asr: true, tts: true },
    models: { nllb: "kik_Latn", mms: "kik", mmsTts: "kik" },
  },
  {
    name: "Kimbundu",
    native: "Kimbundu",
    iso3: "kmb",
    services: { mt: true, asr: false, tts: false },
    models: { nllb: "kmb_Latn" },
  },
  {
    name: "Kinyarwanda",
    native: "Ikinyarwanda",
    iso2: "rw",
    iso3: "kin",
    services: { mt: true, asr: true, tts: true },
    models: { nllb: "kin_Latn", madlad: "rw", mms: "kin", mmsTts: "kin" },
  },
  {
    name: "Kongo",
    native: "Kikongo",
    iso2: "kg",
    iso3: "kon",
    services: { mt: true, asr: false, tts: false },
    models: { nllb: "kon_Latn" },
  },
  {
    name: "Lingala",
    native: "Lingála",
    iso2: "ln",
    iso3: "lin",
    services: { mt: true, asr: true, tts: false },
    models: { nllb: "lin_Latn", m2m: "ln", madlad: "ln", whisper: "ln", mms: "lin" },
  },
  {
    name: "Luba-Kasai",
    native: "Tshiluba",
    iso3: "lua",
    services: { mt: true, asr: false, tts: false },
    models: { nllb: "lua_Latn" },
  },
  {
    name: "Luganda",
    native: "Luganda",
    iso2: "lg",
    iso3: "lug",
    services: { mt: true, asr: true, tts: true },
    models: { nllb: "lug_Latn", m2m: "lg", madlad: "lg", mms: "lug", mmsTts: "lug", seamless: "lug" },
  },
  {
    name: "Luo",
    native: "Dholuo",
    iso3: "luo",
    services: { mt: true, asr: true, tts: false },
    models: { nllb: "luo_Latn", mms: "luo", seamless: "luo" },
  },
  {
    name: "Malagasy",
    native: "Malagasy",
    iso2: "mg",
    iso3: "mlg",
    services: { mt: true, asr: true, tts: true },
    models: { nllb: "plt_Latn", m2m: "mg", madlad: "mg", whisper: "mg", mms: "mlg", mmsTts: "mlg" },
  },
  {
    name: "Mossi",
    native: "Mooré",
    iso3: "mos",
    services: { mt: true, asr: true, tts: true },
    models: { nllb: "mos_Latn", mms: "mos", mmsTts: "mos" },
  },
  {
    name: "Northern Sotho",
    native: "Sesotho sa Leboa",
    iso3: "nso",
    services: { mt: true, asr: true, tts: false },
    models: { nllb: "nso_Latn", m2m: "ns", mms: "nso" },
  },
  {
    name: "Nuer",
    native: "Thok Naath",
    iso3: "nus",
    services: { mt: true, asr: true, tts: true },
    models: { nllb: "nus_Latn", mms: "nus", mmsTts: "nus" },
  },
  {
    name: "Nyanja (Chichewa)",
    native: "Chichewa",
    iso2: "ny",
    iso3: "nya",
    services: { mt: true, asr: true, tts: true },
    models: { nllb: "nya_Latn", madlad: "ny", mms: "nya", mmsTts: "nya", seamless: "nya" },
  },
  {
    name: "Rundi",
    native: "Ikirundi",
    iso2: "rn",
    iso3: "run",
    services: { mt: true, asr: true, tts: true },
    models: { nllb: "run_Latn", madlad: "rn", mms: "run", mmsTts: "run" },
  },
  {
    name: "Sango",
    native: "Sängö",
    iso2: "sg",
    iso3: "sag",
    services: { mt: true, asr: true, tts: true },
    models: { nllb: "sag_Latn", madlad: "sg", mms: "sag", mmsTts: "sag" },
  },
  {
    name: "Shona",
    native: "chiShona",
    iso2: "sn",
    iso3: "sna",
    services: { mt: true, asr: true, tts: true },
    models: { nllb: "sna_Latn", madlad: "sn", whisper: "sn", mms: "sna", mmsTts: "sna", seamless: "sna" },
  },
  {
    name: "Somali",
    native: "Soomaali",
    iso2: "so",
    iso3: "som",
    services: { mt: true, asr: true, tts: true },
    models: { nllb: "som_Latn", m2m: "so", madlad: "so", whisper: "so", mms: "som", mmsTts: "som", seamless: "som" },
  },
  {
    name: "Southern Sotho",
    native: "Sesotho",
    iso2: "st",
    iso3: "sot",
    services: { mt: true, asr: false, tts: false },
    models: { nllb: "sot_Latn", madlad: "st" },
  },
  {
    name: "Swahili",
    native: "Kiswahili",
    iso2: "sw",
    iso3: "swa",
    services: { mt: true, asr: true, tts: true },
    models: { nllb: "swh_Latn", m2m: "sw", madlad: "sw", whisper: "sw", mms: "swh", mmsTts: "swh", seamless: "swh", seamlessTts: true },
  },
  {
    name: "Swati",
    native: "siSwati",
    iso2: "ss",
    iso3: "ssw",
    services: { mt: true, asr: false, tts: false },
    models: { nllb: "ssw_Latn" },
  },
  {
    name: "Tamasheq",
    native: "Tamajaq",
    iso3: "taq",
    services: { mt: true, asr: true, tts: true },
    models: { nllb: "taq_Latn", mms: "taq", mmsTts: "taq" },
  },
  {
    name: "Tamazight (Tifinagh)",
    native: "ⵜⴰⵎⴰⵣⵉⵖⵜ",
    iso3: "tzm",
    services: { mt: true, asr: false, tts: false },
    models: { nllb: "tzm_Tfng" },
  },
  {
    name: "Tigrinya",
    native: "ትግርኛ",
    iso2: "ti",
    iso3: "tir",
    services: { mt: true, asr: true, tts: true },
    models: { nllb: "tir_Ethi", madlad: "ti", mms: "tir", mmsTts: "tir" },
  },
  {
    name: "Tsonga",
    native: "Xitsonga",
    iso2: "ts",
    iso3: "tso",
    services: { mt: true, asr: true, tts: true },
    models: { nllb: "tso_Latn", madlad: "ts", mms: "tso", mmsTts: "tso" },
  },
  {
    name: "Tswana",
    native: "Setswana",
    iso2: "tn",
    iso3: "tsn",
    services: { mt: true, asr: false, tts: false },
    models: { nllb: "tsn_Latn", m2m: "tn", madlad: "tn" },
  },
  {
    name: "Tumbuka",
    native: "chiTumbuka",
    iso3: "tum",
    services: { mt: true, asr: false, tts: false },
    models: { nllb: "tum_Latn" },
  },
  {
    name: "Twi",
    native: "Twi",
    iso2: "tw",
    iso3: "twi",
    services: { mt: true, asr: true, tts: true },
    models: { nllb: "twi_Latn", madlad: "ak", mms: "aka", mmsTts: "aka" },
  },
  {
    name: "Umbundu",
    native: "Umbundu",
    iso3: "umb",
    services: { mt: true, asr: true, tts: false },
    models: { nllb: "umb_Latn", mms: "umb" },
  },
  {
    name: "Wolof",
    native: "Wolof",
    iso2: "wo",
    iso3: "wol",
    services: { mt: true, asr: true, tts: false },
    models: { nllb: "wol_Latn", m2m: "wo", madlad: "wo", mms: "wol" },
  },
  {
    name: "Xhosa",
    native: "isiXhosa",
    iso2: "xh",
    iso3: "xho",
    services: { mt: true, asr: true, tts: false },
    models: { nllb: "xho_Latn", m2m: "xh", madlad: "xh", mms: "xho", seamless: "xho" },
  },
  {
    name: "Yoruba",
    native: "Yorùbá",
    iso2: "yo",
    iso3: "yor",
    services: { mt: true, asr: true, tts: true },
    models: { nllb: "yor_Latn", m2m: "yo", madlad: "yo", whisper: "yo", mms: "yor", mmsTts: "yor", seamless: "yor" },
  },
  {
    name: "Zulu",
    native: "isiZulu",
    iso2: "zu",
    iso3: "zul",
    services: { mt: true, asr: true, tts: false },
    models: { nllb: "zul_Latn", m2m: "zu", madlad: "zu", mms: "zul", seamless: "zul" },
  },];

export const LANGUAGES: Language[] = ENTRIES.map((l) => ({ ...l, code: l.iso2 ?? l.iso3 })).sort((a, b) =>
  a.name.localeCompare(b.name),
);

export function getLanguage(code: string) {
  return LANGUAGES.find((l) => l.code === code);
}

/** Languages offered for a service. */
export function languagesFor(service: Service) {
  return LANGUAGES.filter((l) => l.services[service]);
}

/** African languages (everything except the translation-only bridge languages). */
export const AFRICAN_LANGUAGES = LANGUAGES.filter((l) => !l.bridge);
