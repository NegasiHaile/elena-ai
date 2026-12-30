import "server-only";
import { randomUUID } from "node:crypto";
import { openBattle, sealBattle } from "./battle-token";
import type { OutputOrigin, Reveal, StartedBattle, VoteRequest } from "./api/types";
import { inferenceMode, runModel, type BattleOutput, type InferenceRequest } from "./inference";
import type { Evaluations } from "@/constants/services";
import type { Model } from "@/constants/models";
import { readAnswers, slotModelInfo } from "./models";
import { revealRatings } from "./leaderboard";
import { appendVote } from "./store";
import { datasetModels, datasetOutputs, demoOutputs, getPrompt, roundEvaluations, noDatasetOutputs } from "./datasets";
import { placeholderOutputs } from "./inference/demo";
import { eligibleModels, inScope, outOfScope, roundSize, shuffle } from "./support";

export class BattleError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}

export type { OutputOrigin, Reveal, StartedBattle, VoteRequest as VoteInput } from "./api/types";

/**
 * A prompt from a sample dataset. Translation shows the dataset's outputs; the
 * speech services run models on it. Either way its `evaluations` apply.
 */
export type DatasetRef = { dataset: string; prompt: string };

/**
 * Pick two random eligible models and run them in parallel. If a model
 * fails (cold start, outage) another eligible model takes its slot, so the
 * person always gets a complete round when enough models are healthy.
 * What the round asks for (stars, an order) comes from roundEvaluations. A
 * language that only one model supports gets a one-output round.
 */
export async function startBattle(req: InferenceRequest, from?: DatasetRef): Promise<StartedBattle> {
  const ctx = req.task === "translation" ? { source: req.source, target: req.target } : { language: req.language };
  if (!inScope(req.task, ctx)) {
    throw new BattleError(outOfScope(req), 422);
  }
  const pool = shuffle(eligibleModels(req.task, ctx));
  if (!pool.length) {
    throw new BattleError("No model supports this language selection yet.", 422);
  }
  if (from && req.task === "translation") return startDatasetRound(req, from, pool);
  const size = roundSize(pool.length);
  const evaluations = roundEvaluations(req.task, from?.dataset, size);
  if (inferenceMode() === "demo") return startPlaceholderRound(req, pool.slice(0, size), evaluations, from);

  const done: { model: Model; output: BattleOutput }[] = [];
  const errors: string[] = [];
  let next = 0;

  while (done.length < size && next < pool.length) {
    const batch = pool.slice(next, next + (size - done.length));
    next += batch.length;
    const results = await Promise.allSettled(batch.map((m) => runModel(m, req)));
    results.forEach((r, i) => {
      if (r.status === "fulfilled") done.push({ model: batch[i], output: r.value });
      else errors.push(String((r.reason as Error)?.message ?? r.reason));
    });
  }

  // One output can't be compared, so a round that lost its opponent is not shown.
  if (done.length < size) {
    console.error("[battle] not enough models responded", errors);
    throw new BattleError("Not enough models responded. Please try again in a moment.", 502);
  }

  return seal(req, shuffle(done).map((d) => ({ model: d.model.id, output: d.output })), { demo: false, evaluations, origin: "models" });
}

/** Pause before showing dataset outputs, like a real model would take. */
const DATASET_DELAY_MS = 700;

/**
 * A round on a dataset prompt: the outputs always come from the dataset
 * (src/lib/datasets.ts), all of them, as Model A, B, C, … in order, whether
 * real models are connected or not. They were not produced live, and outputs
 * without a `model` get a random name, so the round is sealed as a demo round:
 * its vote goes to the demo leaderboard and never into real model ratings.
 */
async function startDatasetRound(req: Extract<InferenceRequest, { task: "translation" }>, from: DatasetRef, pool: Model[]): Promise<StartedBattle> {
  const outputs = await datasetOutputs(from.dataset, from.prompt, req.source.code, req.target.code);
  if (!outputs) throw new BattleError(noDatasetOutputs(from.dataset, from.prompt, req.source, req.target), 422);
  const prompt = getPrompt(from.dataset, from.prompt)!;
  await new Promise((r) => setTimeout(r, DATASET_DELAY_MS)); // feel like a real round
  const models = datasetModels(outputs, pool);
  return seal(
    { ...req, text: prompt.text },
    outputs.map(({ text }, i) => ({ model: models[i], output: { kind: "text", text } })),
    { demo: true, evaluations: roundEvaluations(req.task, from.dataset, outputs.length), origin: "dataset" },
  );
}

/**
 * No models connected (demo mode): two placeholder versions of the input, like
 * a real round (see roundSize), each made differently, so
 * the whole flow can be tried. Their text marks them as placeholders. On a
 * dataset prompt, the dataset's own recordings or transcripts are used when it has them.
 */
async function startPlaceholderRound(req: InferenceRequest, picked: Model[], evaluations: Evaluations, from?: DatasetRef): Promise<StartedBattle> {
  const stored = from && req.task !== "translation" ? await demoOutputs(req.task, from.dataset, from.prompt, req.language.code, picked.length) : null;
  if (stored) await new Promise((r) => setTimeout(r, DATASET_DELAY_MS));
  const outputs = stored ?? (await placeholderOutputs(req, picked.length));
  return seal(req, picked.map((model, i) => ({ model: model.id, output: outputs[i] })), { demo: true, evaluations, origin: stored ? "dataset" : "placeholder" });
}

/** Seal which model sits behind each slot into the round token. */
function seal(
  req: InferenceRequest,
  slots: { model: string; output: BattleOutput }[],
  { demo, evaluations, origin }: { demo: boolean; evaluations: Evaluations; origin: OutputOrigin },
): StartedBattle {
  const meta: Record<string, string> =
    req.task === "translation" ? { source: req.source.code, target: req.target.code } : { language: req.language.code };

  const token = sealBattle({
    id: randomUUID(),
    task: req.task,
    evaluations,
    models: slots.map((s) => s.model),
    meta,
    input: req.task === "asr" ? undefined : req.text,
    iat: Date.now(),
    demo,
  });

  return { token, outputs: slots.map((s) => s.output), evaluations, origin };
}

export async function submitVote({ token, domain, ...sent }: VoteRequest): Promise<Reveal> {
  const battle = openBattle(token);
  if (!battle) throw new BattleError("This round has expired. Start a new one.", 410);

  const answers = readAnswers(battle.evaluations, battle.models.length, sent);
  if (typeof answers === "string") throw new BattleError(answers);
  const { scores, order, winner } = answers;

  const accepted = await appendVote(
    {
      id: battle.id,
      task: battle.task,
      domain,
      ranking: order && order.map((i) => battle.models[i]),
      scores: scores ? Object.fromEntries(battle.models.map((id, slot) => [id, scores[slot]])) : undefined,
      winner,
      models: battle.models,
      meta: battle.meta,
      input: battle.input,
      createdAt: new Date().toISOString(),
    },
    battle.demo,
  );
  if (!accepted) throw new BattleError("You already voted on this round.", 409);

  const ratingOf = revealRatings(battle.task, domain, battle.meta);
  return {
    slots: battle.models.map((id, slot) => ({
      model: slotModelInfo(id),
      rank: order && order.indexOf(slot) + 1,
      rating: ratingOf(id),
    })),
  };
}
