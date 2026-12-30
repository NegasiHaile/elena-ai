import { modelsFor } from "@/constants/models";
import { serviceForTask, type Task } from "@/constants/services";
import { BATTLE_SIZE, supports, type LanguageContext } from "./models";
import type { InferenceRequest } from "./inference/types";

/**
 * Whether the arena offers these languages: each one needs an active model
 * (`services` in src/constants/languages.ts). A translation also needs an African language on
 * at least one side (bridge languages can't be paired with each other).
 */
export function inScope(task: Task, ctx: LanguageContext) {
  if (task === "translation") {
    const { source, target } = ctx;
    return !!source?.services.mt && !!target?.services.mt && !(source.bridge && target.bridge);
  }
  return !!ctx.language?.services[serviceForTask(task).id];
}

/** The active models that support exactly these languages. */
export function eligibleModels(task: Task, ctx: LanguageContext) {
  if (!inScope(task, ctx)) return [];
  return modelsFor(serviceForTask(task).id).filter((m) => supports(m, ctx));
}

/** Why a request is outside the languages the arena offers. */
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

/** How many models a live round with `available` eligible ones shows: two, or one when that is all there is. */
export function roundSize(available: number) {
  return Math.min(available, BATTLE_SIZE);
}
