/**
 * Languages the app exposes, with the codes each open model family expects.
 * A missing code means that model family does not support the language
 * (NLLB-200 covers every entry, so every language works for translation).
 *
 * The arena is for African languages. A few high-resource "bridge" languages
 * (English, French, Chinese) are offered for translation only, so people can
 * judge translation between their language and the languages they need.
 */
export type Language = {
  code: string; // ISO 639-1, or 639-3 when no 2-letter code exists
  name: string;
  native: string;
  nllb: string; // NLLB-200 / FLORES-200 code
  m2m?: string; // M2M100
  madlad?: string; // MADLAD-400 target token
  whisper?: string; // Whisper language
  mms?: string; // MMS-1B-all ASR adapter (ISO 639-3)
  mmsTts?: string; // MMS-TTS checkpoint, facebook/mms-tts-<code>
  bark?: boolean;
  kokoro?: boolean;
  rtl?: boolean;
  seamless?: string; // SeamlessM4T v2 code (speech input)
  seamlessTts?: boolean; // SeamlessM4T v2 can also speak it
  /** High-resource language offered only as the other side of a translation. */
  bridge?: boolean;
};

const L = (l: Language) => l;

export const LANGUAGES: Language[] = [
  L({ code: "af", name: "Afrikaans", native: "Afrikaans", nllb: "afr_Latn", m2m: "af", madlad: "af", whisper: "af", seamless: "afr", mms: "afr" }),
  L({ code: "om", name: "Afaan Oromo", native: "Afaan Oromoo", nllb: "gaz_Latn", madlad: "om", seamless: "gaz", mms: "orm", mmsTts: "orm" }),
  L({ code: "am", name: "Amharic", native: "አማርኛ", nllb: "amh_Ethi", m2m: "am", madlad: "am", whisper: "am", seamless: "amh", mms: "amh", mmsTts: "amh" }),
  L({ code: "ar", name: "Arabic", native: "العربية", nllb: "arb_Arab", m2m: "ar", madlad: "ar", whisper: "ar", rtl: true, seamless: "arb", seamlessTts: true, mms: "ara", mmsTts: "ara" }),
  L({ code: "arz", name: "Arabic (Egyptian)", native: "مصرى", nllb: "arz_Arab", rtl: true, seamless: "arz" }),
  L({ code: "ary", name: "Arabic (Moroccan)", native: "الدارجة", nllb: "ary_Arab", rtl: true, seamless: "ary" }),
  L({ code: "bm", name: "Bambara", native: "Bamanankan", nllb: "bam_Latn", madlad: "bm", mms: "bam", mmsTts: "bam" }),
  L({ code: "zh", bridge: true, name: "Chinese (Simplified)", native: "中文", nllb: "zho_Hans", m2m: "zh", madlad: "zh", whisper: "zh", bark: true, kokoro: true }),
  L({ code: "din", name: "Dinka", native: "Thuɔŋjäŋ", nllb: "dik_Latn", mms: "dik", mmsTts: "dik" }),
  L({ code: "en", bridge: true, name: "English", native: "English", nllb: "eng_Latn", m2m: "en", madlad: "en", whisper: "en", bark: true, kokoro: true }),
  L({ code: "ee", name: "Ewe", native: "Eʋegbe", nllb: "ewe_Latn", madlad: "ee", mms: "ewe", mmsTts: "ewe" }),
  L({ code: "fon", name: "Fon", native: "Fɔ̀ngbè", nllb: "fon_Latn", mms: "fon", mmsTts: "fon" }),
  L({ code: "fr", bridge: true, name: "French", native: "Français", nllb: "fra_Latn", m2m: "fr", madlad: "fr", whisper: "fr", bark: true, kokoro: true }),
  L({ code: "ff", name: "Fulfulde", native: "Fulfulde", nllb: "fuv_Latn", m2m: "ff", madlad: "ff", mms: "ful", mmsTts: "ful" }),
  L({ code: "ha", name: "Hausa", native: "Hausa", nllb: "hau_Latn", m2m: "ha", madlad: "ha", whisper: "ha", mms: "hau", mmsTts: "hau" }),
  L({ code: "ig", name: "Igbo", native: "Igbo", nllb: "ibo_Latn", m2m: "ig", madlad: "ig", seamless: "ibo", mms: "ibo" }),
  L({ code: "kab", name: "Kabyle", native: "Taqbaylit", nllb: "kab_Latn", mms: "kab", mmsTts: "kab" }),
  L({ code: "kam", name: "Kamba", native: "Kikamba", nllb: "kam_Latn", seamless: "kam", mms: "kam" }),
  L({ code: "ki", name: "Kikuyu", native: "Gĩkũyũ", nllb: "kik_Latn", mms: "kik", mmsTts: "kik" }),
  L({ code: "rw", name: "Kinyarwanda", native: "Ikinyarwanda", nllb: "kin_Latn", madlad: "rw", mms: "kin", mmsTts: "kin" }),
  L({ code: "ln", name: "Lingala", native: "Lingála", nllb: "lin_Latn", m2m: "ln", madlad: "ln", whisper: "ln", mms: "lin" }),
  L({ code: "lua", name: "Luba-Kasai", native: "Tshiluba", nllb: "lua_Latn" }),
  L({ code: "lg", name: "Luganda", native: "Luganda", nllb: "lug_Latn", m2m: "lg", madlad: "lg", seamless: "lug", mms: "lug", mmsTts: "lug" }),
  L({ code: "luo", name: "Luo", native: "Dholuo", nllb: "luo_Latn", seamless: "luo", mms: "luo" }),
  L({ code: "mg", name: "Malagasy", native: "Malagasy", nllb: "plt_Latn", m2m: "mg", madlad: "mg", whisper: "mg", mms: "mlg", mmsTts: "mlg" }),
  L({ code: "nso", name: "Northern Sotho", native: "Sesotho sa Leboa", nllb: "nso_Latn", m2m: "ns", mms: "nso" }),
  L({ code: "nus", name: "Nuer", native: "Thok Naath", nllb: "nus_Latn", mms: "nus", mmsTts: "nus" }),
  L({ code: "ny", name: "Nyanja (Chichewa)", native: "Chichewa", nllb: "nya_Latn", madlad: "ny", seamless: "nya", mms: "nya", mmsTts: "nya" }),
  L({ code: "rn", name: "Rundi", native: "Ikirundi", nllb: "run_Latn", madlad: "rn", mms: "run", mmsTts: "run" }),
  L({ code: "sg", name: "Sango", native: "Sängö", nllb: "sag_Latn", madlad: "sg", mms: "sag", mmsTts: "sag" }),
  L({ code: "sn", name: "Shona", native: "chiShona", nllb: "sna_Latn", madlad: "sn", whisper: "sn", seamless: "sna", mms: "sna", mmsTts: "sna" }),
  L({ code: "so", name: "Somali", native: "Soomaali", nllb: "som_Latn", m2m: "so", madlad: "so", whisper: "so", seamless: "som", mms: "som", mmsTts: "som" }),
  L({ code: "st", name: "Southern Sotho", native: "Sesotho", nllb: "sot_Latn", madlad: "st" }),
  L({ code: "sw", name: "Swahili", native: "Kiswahili", nllb: "swh_Latn", m2m: "sw", madlad: "sw", whisper: "sw", seamless: "swh", seamlessTts: true, mms: "swh", mmsTts: "swh" }),
  L({ code: "tzm", name: "Tamazight (Tifinagh)", native: "ⵜⴰⵎⴰⵣⵉⵖⵜ", nllb: "tzm_Tfng" }),
  L({ code: "ti", name: "Tigrinya", native: "ትግርኛ", nllb: "tir_Ethi", madlad: "ti", mms: "tir", mmsTts: "tir" }),
  L({ code: "ts", name: "Tsonga", native: "Xitsonga", nllb: "tso_Latn", madlad: "ts", mms: "tso", mmsTts: "tso" }),
  L({ code: "tn", name: "Tswana", native: "Setswana", nllb: "tsn_Latn", m2m: "tn", madlad: "tn" }),
  L({ code: "tum", name: "Tumbuka", native: "chiTumbuka", nllb: "tum_Latn" }),
  L({ code: "tw", name: "Twi", native: "Twi", nllb: "twi_Latn", madlad: "ak", mms: "aka", mmsTts: "aka" }),
  L({ code: "umb", name: "Umbundu", native: "Umbundu", nllb: "umb_Latn", mms: "umb" }),
  L({ code: "wo", name: "Wolof", native: "Wolof", nllb: "wol_Latn", m2m: "wo", madlad: "wo", mms: "wol" }),
  L({ code: "xh", name: "Xhosa", native: "isiXhosa", nllb: "xho_Latn", m2m: "xh", madlad: "xh", seamless: "xho", mms: "xho" }),
  L({ code: "yo", name: "Yoruba", native: "Yorùbá", nllb: "yor_Latn", m2m: "yo", madlad: "yo", whisper: "yo", seamless: "yor", mms: "yor", mmsTts: "yor" }),
  L({ code: "zu", name: "Zulu", native: "isiZulu", nllb: "zul_Latn", m2m: "zu", madlad: "zu", seamless: "zul", mms: "zul" }),
  L({ code: "bem", name: "Bemba", native: "Ichibemba", nllb: "bem_Latn", mms: "bem", mmsTts: "bem" }),
  L({ code: "cjk", name: "Chokwe", native: "Chokwe", nllb: "cjk_Latn" }),
  L({ code: "dyu", name: "Dyula", native: "Julakan", nllb: "dyu_Latn", mms: "dyu", mmsTts: "dyu" }),
  L({ code: "kbp", name: "Kabiyè", native: "Kabɩyɛ", nllb: "kbp_Latn", mms: "kbp", mmsTts: "kbp" }),
  L({ code: "kea", name: "Kabuverdianu", native: "Kabuverdianu", nllb: "kea_Latn", mms: "kea" }),
  L({ code: "kr", name: "Kanuri", native: "Kanuri", nllb: "knc_Latn" }),
  L({ code: "kmb", name: "Kimbundu", native: "Kimbundu", nllb: "kmb_Latn" }),
  L({ code: "kg", name: "Kongo", native: "Kikongo", nllb: "kon_Latn" }),
  L({ code: "mos", name: "Mossi", native: "Mooré", nllb: "mos_Latn", mms: "mos", mmsTts: "mos" }),
  L({ code: "ss", name: "Swati", native: "siSwati", nllb: "ssw_Latn" }),
  L({ code: "taq", name: "Tamasheq", native: "Tamajaq", nllb: "taq_Latn", mms: "taq", mmsTts: "taq" }),
  L({ code: "aeb", name: "Arabic (Tunisian)", native: "تونسي", nllb: "aeb_Arab", rtl: true }),
].sort((a, b) => a.name.localeCompare(b.name));

export function getLanguage(code: string) {
  return LANGUAGES.find((l) => l.code === code);
}

export const AFRICAN_LANGUAGES = LANGUAGES.filter((l) => !l.bridge);
