import { Languages, Mic, Volume2, type LucideIcon } from "lucide-react";

/**
 * The services the arena evaluates. Labels, links, icons and descriptions used
 * across the app (header, leaderboard, About page, page titles, messages) all
 * come from here.
 *
 * - `id` is the service key used in src/constants/models.ts (`service: "mt"`).
 * - `task` is the id stored with every vote and used in leaderboard URLs
 *   (`?task=translation`); don't change it for an existing service.
 */

export const TASKS = ["translation", "asr", "tts"] as const;
export type Task = (typeof TASKS)[number];

export type Service = "mt" | "asr" | "tts";

/** The evaluation actions, and whether each is on. The page shows only these controls, and the API requires them. */
export type Evaluations = {
  /** Give each output 1–5 stars. */
  rate: boolean;
  /** Put the outputs in order, best to worst. */
  rank: boolean;
  /**
   * Choose the better of two outputs, with a button on each: "Translation A is
   * better". Only in rounds with two outputs.
   */
  better: boolean;
};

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
  /** What a model's output is called, as in "Translation A is better". */
  output: string;
  /** The evaluation page. */
  href: string;
  icon: LucideIcon;
  /**
   * Real-time rounds: models run on people's own text or audio. Sample
   * datasets have the same `evaluations` in their dataset.json. At least one
   * action must be on: TypeScript rejects all off.
   */
  realtime: { evaluations: Evaluations & ({ rate: true } | { rank: true } | { better: true }) };
};

/** In display order. */
export const SERVICE_LIST: ServiceInfo[] = [
  {
    id: "mt",
    task: "translation",
    short: "MT",
    name: "Translation",
    hint: "Compare translations blind",
    description:
      "Machine translation (MT): turning written text in one language into another.",
    output: "Translation",
    href: "/mt",
    icon: Languages,
    realtime: { evaluations: { rate: false, rank: false, better: true } },
  },
  {
    id: "asr",
    task: "asr",
    short: "ASR",
    name: "Speech to Text",
    hint: "Compare transcripts of speech",
    description:
      "Automatic speech recognition (ASR): writing down what is said in a recording.",
    output: "Transcription",
    href: "/asr",
    icon: Mic,
    realtime: { evaluations: { rate: false, rank: false, better: true } },
  },
  {
    id: "tts",
    task: "tts",
    short: "TTS",
    name: "Text to Speech",
    hint: "Compare synthetic voices",
    description:
      "Text-to-speech (TTS): reading written text aloud in a synthetic voice.",
    output: "Audio",
    href: "/tts",
    icon: Volume2,
    realtime: { evaluations: { rate: false, rank: false, better: true } },
  },
];

export const SERVICES = Object.fromEntries(
  SERVICE_LIST.map((s) => [s.id, s]),
) as Record<Service, ServiceInfo>;

/** The service shown by default (leaderboard, logo link). */
export const DEFAULT_SERVICE: Service = "mt";

export function serviceForTask(task: Task): ServiceInfo {
  return SERVICE_LIST.find((s) => s.task === task)!;
}

export function isTask(value: unknown): value is Task {
  return (
    typeof value === "string" && (TASKS as readonly string[]).includes(value)
  );
}
