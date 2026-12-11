import { LANGUAGES, type Language } from "@/constants/languages";
import { serviceForTask, type Task } from "@/constants/services";
import { MAX_BATTLE_SIZE, MODELS } from "./models";
import type { InferenceRequest } from "./inference/types";

type Ctx = { source?: Language; target?: Language; language?: Language };

/**
 * Whether the arena offers this request, going by the `services` flags in
 * src/constants/languages.ts. A translation also needs an African language on
 * at least one side (bridge languages can't be paired with each other).
 */
export function inScope(task: Task, ctx: Ctx) {
  if (task === "translation") {
    const { source, target } = ctx;
    return !!source?.services.mt && !!target?.services.mt && !(source.bridge && target.bridge);
  }
  return !!ctx.language?.services[serviceForTask(task).id];
}

export function eligibleModels(task: Task, ctx: Ctx) {
  if (!inScope(task, ctx)) return [];
  return MODELS.filter((m) => m.task === task && m.supports(ctx));
}

/** Why a request is outside the languages switched on in src/constants/languages.ts. */
export function outOfScope(req: InferenceRequest) {
  if (req.task === "translation") {
    const off = [req.source, req.target].find((l) => !l.services.mt);
    if (off) return `${off.name} isn't offered for translation.`;
    return "Translation needs an African language on at least one side.";
  }
  return `${req.language.name} isn't offered for ${serviceForTask(req.task).name.toLowerCase()} yet.`;
}

export function shuffle<T>(items: T[]) {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** A comparison needs two outputs; a round goes solo only when one model is all there is. */
const COMPARE_SIZE = 2;

/** How many outputs a round with `available` eligible models shows (random 2 or 3), and the fewest it may end with. */
export function roundSize(available: number) {
  const floor = Math.min(available, COMPARE_SIZE);
  const size = Math.min(available, COMPARE_SIZE + Math.floor(Math.random() * (MAX_BATTLE_SIZE - COMPARE_SIZE + 1)));
  return { size, floor };
}

// In development, point out languages that have a service switched on but no model code to run it.
if (process.env.NODE_ENV === "development") {
  const partner = (language: Language) => LANGUAGES.find((l) => l.code !== language.code && l.services.mt && !l.bridge);
  const unrunnable = LANGUAGES.flatMap((language) => {
    const missing: string[] = [];
    const other = partner(language);
    if (
      language.services.mt &&
      other &&
      !eligibleModels("translation", { source: language, target: other }).length &&
      !eligibleModels("translation", { source: other, target: language }).length
    ) {
      missing.push("mt");
    }
    for (const task of ["asr", "tts"] as const) {
      if (language.services[task] && !eligibleModels(task, { language }).length) missing.push(task);
    }
    return missing.length ? [`${language.name} (${missing.join(", ")})`] : [];
  });
  if (unrunnable.length) {
    console.warn(`[languages] Service on but no model has a code for it: ${unrunnable.join("; ")}`);
  }
}
