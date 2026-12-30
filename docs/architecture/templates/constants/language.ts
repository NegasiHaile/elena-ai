/**
 * Language: a CONSTANT in the code, not in the database.
 * The database only stores the `code`, for example source_code: "am".
 * src/constants/languages.ts still has shorter field names (name, iso2, iso3).
 */
export const TEMPLATE_LANGUAGES = [
  {
    code: "am", // our id: iso_639_1, or iso_639_3 when there is no 2-letter code. Never change it
    iso_name: "Amharic",
    native_name: "አማርኛ",
    iso_639_1: "am",
    iso_639_3: "amh",
    is_bridge: false,
    is_rtl: false,
    disabled_for: [], // languages turn on from active models; list a task here to force one off
  },
  {
    code: "arz",
    iso_name: "Arabic (Egyptian)",
    native_name: "مصرى",
    iso_639_1: null, // no 2-letter code, so `code` is the iso_639_3 one
    iso_639_3: "arz",
    is_bridge: false,
    is_rtl: true, // written right to left
    disabled_for: ["asr"], // "translation" | "asr" | "tts"
  },
  {
    code: "en",
    iso_name: "English",
    native_name: "English",
    iso_639_1: "en",
    iso_639_3: "eng",
    is_bridge: true, // English, French, Chinese: only used opposite an African language
    is_rtl: false,
    disabled_for: [],
  },
];
