import { getModel, MODELS, type Model } from "@/constants/models";
import type { Language } from "@/constants/languages";
import { serviceForTask, type Evaluations, type Task } from "@/constants/services";

/** Working with the models listed in src/constants/models.ts. */

export type LanguageContext = { source?: Language; target?: Language; language?: Language };

/** Whether a model can handle these languages: both sides of a translation, or the one language of a speech request. */
export function supports(model: Model, { source, target, language }: LanguageContext) {
  const has = (l?: Language) => !!l && l.code in model.languages;
  if (model.service !== "mt") return has(language);
  if (!has(source) || !has(target)) return false;
  return !model.pairs || model.pairs.some(([from, to]) => from === source!.code && to === target!.code);
}

/** The code a model uses for a language. */
export function codeFor(model: Model, language: Language) {
  const code = model.languages[language.code];
  if (!code) throw new Error(`${model.id}: no code for ${language.name}`);
  return code;
}

/** The provider's name for the model. Some have one per language (e.g. MMS-TTS). */
export function repoFor(model: Model, { language }: LanguageContext) {
  return language ? model.repo.replace("{code}", codeFor(model, language)) : model.repo;
}

/** Models whose votes count for a task: all but drafts, so paused and retired ones keep their results. */
export function ratedModels(task: Task) {
  const service = serviceForTask(task).id;
  return MODELS.filter((m) => m.service === service && m.status !== "draft");
}

/**
 * A live round (text or audio sent to the models) compares exactly two models,
 * like LMArena. A language with a single model gets a one-output round.
 * Translation rounds on a sample dataset are not limited: they show every
 * output the dataset has for the prompt.
 */
export const BATTLE_SIZE = 2;

/** The output chosen as better, in slot order and with LMArena's names: `model_a` is slot A, `model_b` slot B. */
export const WINNERS = ["model_a", "model_b"] as const;
export type Winner = (typeof WINNERS)[number];

/** What a person sends about a round's outputs. */
export type SentAnswers = { scores?: number[] | null; ranking?: number[] | null; winner?: Winner | null };

/** Whether `order` lists every slot of a round exactly once. */
function isFullRanking(order: number[], size: number) {
  return order.length === size && new Set(order).size === size && order.every((i) => Number.isInteger(i) && i >= 0 && i < size);
}

/**
 * Check a vote against what its round asked for. Returns the answers, null for
 * anything not asked for (even if it was sent), or the problem as a message.
 */
export function readAnswers({ rate, rank, better }: Evaluations, outputs: number, { scores, ranking, winner }: SentAnswers) {
  if (rate && scores?.length !== outputs) return "Rate every output.";
  if (rank && !isFullRanking(ranking ?? [], outputs)) return "Rank every output exactly once.";
  if (better && !winner) return "Choose the better output.";
  return { scores: rate ? scores! : null, order: rank ? ranking! : null, winner: better ? winner! : null };
}

/** A slot's label: A, B, … Z, then AA, AB, … */
export function slotLabel(slot: number): string {
  return (slot >= 26 ? slotLabel(Math.floor(slot / 26) - 1) : "") + String.fromCharCode(65 + (slot % 26));
}

/** What the API says about a model. */
export type ModelInfo = Pick<Model, "id" | "name" | "license" | "params" | "url"> & { org: string };

export function toModelInfo(m: Model): ModelInfo {
  return { id: m.id, name: m.name, org: m.organization, license: m.license, params: m.params, url: m.url };
}

/** The model behind a slot, by the id stored with the round. A sample dataset can name models that aren't in src/constants/models.ts. */
export function slotModelInfo(id: string): ModelInfo {
  const model = getModel(id);
  return model ? toModelInfo(model) : { id, name: id, org: "Sample dataset", license: "", url: "" };
}
