/**
 * Every language the app knows, in one place. Edit a language here and the
 * change shows up everywhere: language pickers, leaderboard filters, the About
 * page counts and API validation. Which models run for it, and the code each
 * one uses, are in src/constants/models.ts.
 *
 * - `iso2` / `iso3`: ISO 639-1 and ISO 639-3 codes. The app identifies a
 *   language by `iso2`, or by `iso3` when there is no 2-letter code (see
 *   `code` below); stored votes and URLs use that id, so don't change it for
 *   an existing language.
 * - `disabledFor`: services to keep this language out of, even though a model
 *   supports it. Rarely needed: a language is offered for a service as soon as
 *   an active model in src/constants/models.ts lists it, and not before.
 * - `bridge`: a high-resource language (English, French, Chinese) offered only
 *   as the other side of a translation; at least one side must be African.
 * - `rtl`: written right to left.
 */

import { modelsForLanguage } from "./models";
import type { Service } from "./services";

export type LanguageEntry = {
  name: string;
  native: string;
  iso2?: string;
  iso3: string;
  disabledFor?: Service[];
  bridge?: boolean;
  rtl?: boolean;
};

export type Language = LanguageEntry & {
  /** The app's id for the language: `iso2`, or `iso3` when there is no 2-letter code. */
  code: string;
  /** The services it is offered for, worked out from the active models. */
  services: Record<Service, boolean>;
};

/** Kept in alphabetical order by name. */
const ENTRIES: LanguageEntry[] = [
  {
    name: "Oromo",
    native: "Afaan Oromoo",
    iso2: "om",
    iso3: "orm",
  },
  {
    name: "Afrikaans",
    native: "Afrikaans",
    iso2: "af",
    iso3: "afr",
  },
  {
    name: "Amharic",
    native: "አማርኛ",
    iso2: "am",
    iso3: "amh",
  },
  {
    name: "Arabic",
    native: "العربية",
    iso2: "ar",
    iso3: "ara",
    rtl: true,
  },
  {
    name: "Arabic (Egyptian)",
    native: "مصرى",
    iso3: "arz",
    rtl: true,
  },
  {
    name: "Arabic (Moroccan)",
    native: "الدارجة",
    iso3: "ary",
    rtl: true,
  },
  {
    name: "Arabic (Tunisian)",
    native: "تونسي",
    iso3: "aeb",
    rtl: true,
  },
  {
    name: "Bambara",
    native: "Bamanankan",
    iso2: "bm",
    iso3: "bam",
  },
  {
    name: "Bemba",
    native: "Ichibemba",
    iso3: "bem",
  },
  {
    name: "Chinese (Simplified)",
    native: "中文",
    iso2: "zh",
    iso3: "zho",
    bridge: true,
  },
  {
    name: "Chokwe",
    native: "Chokwe",
    iso3: "cjk",
  },
  {
    name: "Dinka",
    native: "Thuɔŋjäŋ",
    iso3: "din",
  },
  {
    name: "Dyula",
    native: "Julakan",
    iso3: "dyu",
  },
  {
    name: "English",
    native: "English",
    iso2: "en",
    iso3: "eng",
    bridge: true,
  },
  {
    name: "Ewe",
    native: "Eʋegbe",
    iso2: "ee",
    iso3: "ewe",
  },
  {
    name: "Fon",
    native: "Fɔ̀ngbè",
    iso3: "fon",
  },
  {
    name: "French",
    native: "Français",
    iso2: "fr",
    iso3: "fra",
    bridge: true,
  },
  {
    name: "Fulfulde",
    native: "Fulfulde",
    iso2: "ff",
    iso3: "ful",
  },
  {
    name: "Hausa",
    native: "Hausa",
    iso2: "ha",
    iso3: "hau",
  },
  {
    name: "Igbo",
    native: "Igbo",
    iso2: "ig",
    iso3: "ibo",
  },
  {
    name: "Kabiyè",
    native: "Kabɩyɛ",
    iso3: "kbp",
  },
  {
    name: "Kabuverdianu",
    native: "Kabuverdianu",
    iso3: "kea",
  },
  {
    name: "Kabyle",
    native: "Taqbaylit",
    iso3: "kab",
  },
  {
    name: "Kamba",
    native: "Kikamba",
    iso3: "kam",
  },
  {
    name: "Kanuri",
    native: "Kanuri",
    iso2: "kr",
    iso3: "kau",
  },
  {
    name: "Kikuyu",
    native: "Gĩkũyũ",
    iso2: "ki",
    iso3: "kik",
  },
  {
    name: "Kimbundu",
    native: "Kimbundu",
    iso3: "kmb",
  },
  {
    name: "Kinyarwanda",
    native: "Ikinyarwanda",
    iso2: "rw",
    iso3: "kin",
  },
  {
    name: "Kongo",
    native: "Kikongo",
    iso2: "kg",
    iso3: "kon",
  },
  {
    name: "Lingala",
    native: "Lingála",
    iso2: "ln",
    iso3: "lin",
  },
  {
    name: "Luba-Kasai",
    native: "Tshiluba",
    iso3: "lua",
  },
  {
    name: "Luganda",
    native: "Luganda",
    iso2: "lg",
    iso3: "lug",
  },
  {
    name: "Luo",
    native: "Dholuo",
    iso3: "luo",
  },
  {
    name: "Malagasy",
    native: "Malagasy",
    iso2: "mg",
    iso3: "mlg",
  },
  {
    name: "Mossi",
    native: "Mooré",
    iso3: "mos",
  },
  {
    name: "Northern Sotho",
    native: "Sesotho sa Leboa",
    iso3: "nso",
  },
  {
    name: "Nuer",
    native: "Thok Naath",
    iso3: "nus",
  },
  {
    name: "Nyanja (Chichewa)",
    native: "Chichewa",
    iso2: "ny",
    iso3: "nya",
  },
  {
    name: "Rundi",
    native: "Ikirundi",
    iso2: "rn",
    iso3: "run",
  },
  {
    name: "Sango",
    native: "Sängö",
    iso2: "sg",
    iso3: "sag",
  },
  {
    name: "Shona",
    native: "chiShona",
    iso2: "sn",
    iso3: "sna",
  },
  {
    name: "Somali",
    native: "Soomaali",
    iso2: "so",
    iso3: "som",
  },
  {
    name: "Southern Sotho",
    native: "Sesotho",
    iso2: "st",
    iso3: "sot",
  },
  {
    name: "Swahili",
    native: "Kiswahili",
    iso2: "sw",
    iso3: "swa",
  },
  {
    name: "Swati",
    native: "siSwati",
    iso2: "ss",
    iso3: "ssw",
  },
  {
    name: "Tamasheq",
    native: "Tamajaq",
    iso3: "taq",
  },
  {
    name: "Tamazight (Tifinagh)",
    native: "ⵜⴰⵎⴰⵣⵉⵖⵜ",
    iso3: "tzm",
  },
  {
    name: "Tigrinya",
    native: "ትግርኛ",
    iso2: "ti",
    iso3: "tir",
  },
  {
    name: "Tsonga",
    native: "Xitsonga",
    iso2: "ts",
    iso3: "tso",
  },
  {
    name: "Tswana",
    native: "Setswana",
    iso2: "tn",
    iso3: "tsn",
  },
  {
    name: "Tumbuka",
    native: "chiTumbuka",
    iso3: "tum",
  },
  {
    name: "Twi",
    native: "Twi",
    iso2: "tw",
    iso3: "twi",
  },
  {
    name: "Umbundu",
    native: "Umbundu",
    iso3: "umb",
  },
  {
    name: "Wolof",
    native: "Wolof",
    iso2: "wo",
    iso3: "wol",
  },
  {
    name: "Xhosa",
    native: "isiXhosa",
    iso2: "xh",
    iso3: "xho",
  },
  {
    name: "Yoruba",
    native: "Yorùbá",
    iso2: "yo",
    iso3: "yor",
  },
  {
    name: "Zulu",
    native: "isiZulu",
    iso2: "zu",
    iso3: "zul",
  },
];

export const LANGUAGES: Language[] = ENTRIES.map((l) => {
  const code = l.iso2 ?? l.iso3;
  // Bridge languages are only offered for translation.
  const offered = (service: Service) =>
    !(l.bridge && service !== "mt") &&
    !l.disabledFor?.includes(service) &&
    modelsForLanguage(service, code).length > 0;
  return {
    ...l,
    code,
    services: { mt: offered("mt"), asr: offered("asr"), tts: offered("tts") },
  };
}).sort((a, b) => a.name.localeCompare(b.name));

export function getLanguage(code: string) {
  return LANGUAGES.find((l) => l.code === code);
}

/** Languages offered for a service. */
export function languagesFor(service: Service) {
  return LANGUAGES.filter((l) => l.services[service]);
}

/** African languages (everything except the translation-only bridge languages). */
export const AFRICAN_LANGUAGES = LANGUAGES.filter((l) => !l.bridge);
