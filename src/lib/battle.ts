import "server-only";
import { randomUUID } from "node:crypto";
import { openBattle, sealBattle } from "./battle-token";
import type { DomainId } from "@/constants/domains";
import { inferenceMode, runModel, type BattleOutput, type InferenceRequest } from "./inference";
import { getModel, MIN_BATTLE_SIZE, toModelInfo, type ModelInfo, type ModelSpec } from "./models";
import { computeLeaderboard } from "./ratings";
import { appendVote, readVotes } from "./store";
import { showcaseFor } from "./showcase";
import { eligibleModels, inScope, outOfScope, roundSize, shuffle } from "./support";

export class BattleError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}

export type StartedBattle = { token: string; outputs: BattleOutput[]; demo: boolean };

/**
 * Pick 2–3 random eligible models and run them in parallel. If a model
 * fails (cold start, outage) another eligible model takes its slot, so the
 * person always gets a complete round when enough models are healthy.
 * A language that only one model supports gets a one-output round: it is
 * rated with stars but not ranked.
 */
export async function startBattle(req: InferenceRequest): Promise<StartedBattle> {
  const ctx = req.task === "translation" ? { source: req.source, target: req.target } : { language: req.language };
  if (!inScope(req.task, ctx)) {
    throw new BattleError(outOfScope(req), 422);
  }
  const pool = shuffle(eligibleModels(req.task, ctx));
  if (pool.length < MIN_BATTLE_SIZE) {
    throw new BattleError("No model supports this language selection yet.", 422);
  }
  const demo = inferenceMode() === "demo";
  // Demo mode: a built-in sample with hand-picked outputs shows those, as Model A, B, C in order.
  const showcase = demo ? showcaseFor(req) : null;
  if (showcase) {
    await new Promise((r) => setTimeout(r, SHOWCASE_DELAY_MS)); // feel like a real round
    return seal(req, pool.slice(0, showcase.length).map((model, i) => ({ model, output: { kind: "text", text: showcase[i] } })), demo);
  }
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

  return seal(req, shuffle(done), demo);
}

/** Pause before showing hand-picked demo outputs, like a real model would take. */
const SHOWCASE_DELAY_MS = 700;

/** Seal which model sits behind each slot into the round token. */
function seal(req: InferenceRequest, slots: { model: ModelSpec; output: BattleOutput }[], demo: boolean): StartedBattle {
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

  return { token, outputs: slots.map((s) => s.output), demo };
}

export type Reveal = {
  slots: { model: ModelInfo; rank: number; rating: number }[];
};

export type VoteInput = {
  token: string;
  /** Slot indices from best to worst, e.g. [2, 0, 1]. */
  ranking: number[];
  /** 1–5 stars per slot (A, B, C). */
  scores: number[];
  domain: DomainId;
};

export async function submitVote({ token, ranking, scores, domain }: VoteInput): Promise<Reveal> {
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
