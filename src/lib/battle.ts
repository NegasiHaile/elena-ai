import "server-only";
import { randomUUID } from "node:crypto";
import { openBattle, sealBattle } from "./battle-token";
import type { OutputOrigin, Reveal, StartedBattle, VoteRequest } from "./api/types";
import { inferenceMode, runModel, type BattleOutput, type InferenceRequest } from "./inference";
import { getModel, MAX_BATTLE_SIZE, MIN_BATTLE_SIZE, toModelInfo, type ModelSpec } from "./models";
import { computeLeaderboard } from "./ratings";
import { appendVote, readVotes } from "./store";
import { datasetOutputs, getPrompt, noDatasetOutputs } from "./datasets";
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

/** A prompt from a sample dataset: the round shows the dataset's outputs. */
export type DatasetRef = { dataset: string; prompt: string };

/**
 * Pick 2–3 random eligible models and run them in parallel. If a model
 * fails (cold start, outage) another eligible model takes its slot, so the
 * person always gets a complete round when enough models are healthy.
 * A language that only one model supports gets a one-output round: it is
 * rated with stars but not ranked.
 */
export async function startBattle(req: InferenceRequest, from?: DatasetRef): Promise<StartedBattle> {
  const ctx = req.task === "translation" ? { source: req.source, target: req.target } : { language: req.language };
  if (!inScope(req.task, ctx)) {
    throw new BattleError(outOfScope(req), 422);
  }
  const pool = shuffle(eligibleModels(req.task, ctx));
  if (pool.length < MIN_BATTLE_SIZE) {
    throw new BattleError("No model supports this language selection yet.", 422);
  }
  if (from) return startDatasetRound(req, from, pool);
  if (inferenceMode() === "demo") return startPlaceholderRound(req, pool);
  const { size, floor } = roundSize(pool.length);

  const done: { model: ModelSpec; output: BattleOutput }[] = [];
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

  // If failures leave fewer than planned, a smaller round is still valid.
  if (done.length < floor) {
    console.error("[battle] not enough models responded", errors);
    throw new BattleError("Not enough models responded. Please try again in a moment.", 502);
  }

  return seal(req, shuffle(done), { demo: false, origin: "models" });
}

/** Pause before showing dataset outputs, like a real model would take. */
const DATASET_DELAY_MS = 700;

/**
 * A round on a dataset prompt: the outputs always come from the dataset
 * (src/lib/datasets.ts), as Model A, B, C in order, whether real models are
 * connected or not. The models behind the slots are random and didn't write
 * these outputs, so the round is sealed as a demo round: its vote goes to the
 * demo leaderboard and never into real model ratings.
 */
async function startDatasetRound(req: InferenceRequest, from: DatasetRef, pool: ModelSpec[]): Promise<StartedBattle> {
  if (req.task !== "translation") throw new BattleError("Sample datasets are only available for translation.");
  const outputs = await datasetOutputs(from.dataset, from.prompt, req.source.code, req.target.code);
  if (!outputs) throw new BattleError(noDatasetOutputs(from.dataset, from.prompt, req.source, req.target), 422);
  const prompt = getPrompt(from.dataset, from.prompt)!;
  await new Promise((r) => setTimeout(r, DATASET_DELAY_MS)); // feel like a real round
  return seal(
    { ...req, text: prompt.text },
    pool.slice(0, outputs.length).map((model, i) => ({ model, output: { kind: "text", text: outputs[i] } })),
    { demo: true, origin: "dataset" },
  );
}

/**
 * No models connected (demo mode): three placeholder versions of the input,
 * each made differently, so the whole flow can be tried. Their text marks them
 * as placeholders.
 */
async function startPlaceholderRound(req: InferenceRequest, pool: ModelSpec[]): Promise<StartedBattle> {
  const picked = pool.slice(0, MAX_BATTLE_SIZE);
  const outputs = await placeholderOutputs(req, picked.length);
  return seal(req, picked.map((model, i) => ({ model, output: outputs[i] })), { demo: true, origin: "placeholder" });
}

/** Seal which model sits behind each slot into the round token. */
function seal(
  req: InferenceRequest,
  slots: { model: ModelSpec; output: BattleOutput }[],
  { demo, origin }: { demo: boolean; origin: OutputOrigin },
): StartedBattle {
  const meta: Record<string, string> =
    req.task === "translation" ? { source: req.source.code, target: req.target.code } : { language: req.language.code };

  const token = sealBattle({
    id: randomUUID(),
    task: req.task,
    models: slots.map((s) => s.model.id),
    meta,
    input: req.task === "asr" ? undefined : req.text,
    iat: Date.now(),
    demo,
  });

  return { token, outputs: slots.map((s) => s.output), origin };
}

export async function submitVote({ token, ranking, scores, domain }: VoteRequest): Promise<Reveal> {
  const battle = openBattle(token);
  if (!battle) throw new BattleError("This round has expired. Start a new one.", 410);

  const valid =
    ranking.length === battle.models.length &&
    scores.length === battle.models.length &&
    new Set(ranking).size === ranking.length &&
    ranking.every((i) => Number.isInteger(i) && i >= 0 && i < battle.models.length);
  if (!valid) throw new BattleError("Rank every output exactly once.");

  const accepted = await appendVote(
    {
      id: battle.id,
      task: battle.task,
      domain,
      ranking: ranking.map((i) => battle.models[i]),
      scores: Object.fromEntries(battle.models.map((id, slot) => [id, scores[slot]])),
      meta: battle.meta,
      input: battle.input,
      createdAt: new Date().toISOString(),
    },
    battle.demo,
  );
  if (!accepted) throw new BattleError("You already voted on this round.", 409);

  const board = computeLeaderboard(battle.task, domain, await readVotes(battle.demo));
  return {
    slots: battle.models.map((id, slot) => {
      const model = getModel(id);
      if (!model) throw new BattleError("Unknown model", 500);
      return {
        model: toModelInfo(model),
        rank: ranking.indexOf(slot) + 1,
        rating: board.find((r) => r.model.id === id)?.rating ?? 0,
      };
    }),
  };
}
