import "server-only";
import { randomUUID } from "node:crypto";
import { openBattle, sealBattle } from "./battle-token";
import type { DomainId } from "@/constants/domains";
import { inferenceMode, runModel, type BattleOutput, type InferenceRequest } from "./inference";
import { getModel, MAX_BATTLE_SIZE, MIN_BATTLE_SIZE, toModelInfo, type ModelInfo, type ModelSpec } from "./models";
import { computeLeaderboard } from "./ratings";
import { appendVote, readVotes } from "./store";
import { serviceForTask } from "@/constants/services";
import { eligibleModels, inScope } from "./support";

export class BattleError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}

function shuffle<T>(items: T[]) {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const COMPARE_SIZE = 2;

/** Why a request is outside the languages switched on in src/constants/languages.ts. */
function outOfScope(req: InferenceRequest) {
  if (req.task === "translation") {
    const off = [req.source, req.target].find((l) => !l.services.mt);
    if (off) return `${off.name} isn't offered for translation.`;
    return "Translation needs an African language on at least one side.";
  }
  return `${req.language.name} isn't offered for ${serviceForTask(req.task).name.toLowerCase()} yet.`;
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
  // A comparison needs two outputs; go solo only when one model is all there is.
  const floor = Math.min(pool.length, COMPARE_SIZE);
  // Random round size (2 or 3), capped by how many models support the request.
  const size = Math.min(pool.length, COMPARE_SIZE + Math.floor(Math.random() * (MAX_BATTLE_SIZE - COMPARE_SIZE + 1)));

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

  const slots = shuffle(done);
  const demo = inferenceMode() === "demo";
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
