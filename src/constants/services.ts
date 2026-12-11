import { Languages, Mic, Volume2, type LucideIcon } from "lucide-react";

/**
 * The services the arena evaluates. Labels, links, icons and descriptions used
 * across the app (header, leaderboard, About page, page titles, messages) all
 * come from here.
 *
 * - `id` is the service key used in src/constants/languages.ts (`services: { mt, asr, tts }`).
 * - `task` is the id stored with every vote and used in leaderboard URLs
 *   (`?task=translation`); don't change it for an existing service.
 */

export const TASKS = ["translation", "asr", "tts"] as const;
export type Task = (typeof TASKS)[number];

export type Service = "mt" | "asr" | "tts";

export type ServiceInfo = {
  id: Service;
  task: Task;
  /** Short label: nav links, tabs on small screens, page titles. */
  short: string;
  /** Full name: headings, tabs on larger screens. */
  name: string;
  /** One line under the name in the mobile menu. */
  hint: string;
  /** What the service is, in a sentence (for hover text and help). */
  description: string;
  /** The evaluation page. */
  href: string;
  icon: LucideIcon;
};

/** In display order. */
export const SERVICE_LIST: ServiceInfo[] = [
  {
    id: "mt",
    task: "translation",
    short: "MT",
    name: "Translation",
    hint: "Compare translations blind",
    description: "Machine translation (MT): turning written text in one language into another.",
    href: "/mt",
    icon: Languages,
  },
  {
    id: "asr",
    task: "asr",
    short: "ASR",
    name: "Speech to Text",
    hint: "Compare transcripts of speech",
    description: "Automatic speech recognition (ASR): writing down what is said in a recording.",
    href: "/asr",
    icon: Mic,
  },
  {
    id: "tts",
    task: "tts",
    short: "TTS",
    name: "Text to Speech",
    hint: "Compare synthetic voices",
    description: "Text-to-speech (TTS): reading written text aloud in a synthetic voice.",
    href: "/tts",
    icon: Volume2,
  },
];

export const SERVICES = Object.fromEntries(SERVICE_LIST.map((s) => [s.id, s])) as Record<Service, ServiceInfo>;

/** The service shown by default (leaderboard, logo link). */
export const DEFAULT_SERVICE: Service = "mt";

export function serviceForTask(task: Task): ServiceInfo {
  return SERVICE_LIST.find((s) => s.task === task)!;
}

export function isTask(value: unknown): value is Task {
  return typeof value === "string" && (TASKS as readonly string[]).includes(value);
}
