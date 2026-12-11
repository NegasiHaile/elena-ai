import { AFRICAN_LANGUAGES, type Language } from "./languages";
import { MIN_BATTLE_SIZE, MODELS, type Task } from "./models";

type Ctx = { source?: Language; target?: Language; language?: Language };

/**
 * Whether the arena covers this request at all: speech tasks are African-only,
 * and a translation needs an African language on at least one side.
 */
export function inScope(task: Task, ctx: Ctx) {
  if (task === "translation") return !ctx.source?.bridge || !ctx.target?.bridge;
  return !!ctx.language && !ctx.language.bridge;
}

export function eligibleModels(task: Task, ctx: Ctx) {
  if (!inScope(task, ctx)) return [];
  return MODELS.filter((m) => m.task === task && m.supports(ctx));
}

/** Languages at least one model supports (single-language tasks). One model means a rate-only round. */
export function arenaLanguages(task: Exclude<Task, "translation">) {
  return AFRICAN_LANGUAGES.filter((language) => eligibleModels(task, { language }).length >= MIN_BATTLE_SIZE);
}
