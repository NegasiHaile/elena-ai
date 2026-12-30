import type { DomainId } from "@/constants/domains";
import type { LeaderboardRow } from "./api/types";
import { ratedModels, toModelInfo } from "./models";
import { type Task } from "@/constants/services";
import type { Vote } from "./store";

export const INITIAL_RATING = 1000;
export const K_FACTOR = 16;
/** Models with fewer votes than this are listed but marked provisional. */
export const MIN_VOTES = 5;

export type { LeaderboardRow } from "./api/types";

/**
 * Elo over the pairwise outcomes of each vote, replayed in vote order. The
 * clearest answer decides: the output chosen as better, else the order (1st
 * beats 2nd and 3rd, 2nd beats 3rd), else the stars (more win, equal is a tie). A tie is half a win each for the
 * rating, and no win in the win rate.
 */
function outcome({ winner, models, ranking, scores = {} }: Vote): { ids: string[]; tied: (i: number, j: number) => boolean } {
  const order = winner && models ? (winner === "model_b" ? [...models].reverse() : models) : ranking;
  if (order) return { ids: order, tied: () => false };
  const ids = Object.keys(scores).sort((a, b) => scores[b] - scores[a]);
  return { ids, tied: (i, j) => scores[ids[i]] === scores[ids[j]] };
}

/** A task's models with their ratings from these votes, best first (see outcome). */
export function computeLeaderboard(task: Task, domain: DomainId | "all", votes: Vote[]): LeaderboardRow[] {
  const rows = new Map<string, LeaderboardRow>(
    ratedModels(task).map((m) => [
      m.id,
      {
        model: toModelInfo(m),
        rating: INITIAL_RATING,
        votes: 0,
        wins: 0,
        comparisons: 0,
        firstPlace: 0,
        avgScore: null,
        provisional: true,
      },
    ]),
  );
  const scoreSum = new Map<string, { total: number; count: number }>();

  const relevant = votes
    .filter((v) => v.task === task && (domain === "all" || v.domain === domain))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  for (const vote of relevant) {
    // Best first; `tied`: whether i, listed before j, tied with it instead of beating it.
    const { ids, tied } = outcome(vote);
    const ranked = ids.map((id) => rows.get(id));
    if (ranked.some((r) => !r)) continue; // model removed from src/constants/models.ts
    const players = ranked as LeaderboardRow[];
    const before = players.map((p) => p.rating);
    const delta = players.map(() => 0);

    for (let i = 0; i < players.length; i++) {
      for (let j = i + 1; j < players.length; j++) {
        const expected = 1 / (1 + 10 ** ((before[j] - before[i]) / 400));
        const tie = tied(i, j);
        const change = K_FACTOR * ((tie ? 0.5 : 1) - expected);
        delta[i] += change;
        delta[j] -= change;
        if (!tie) players[i].wins += 1;
        players[i].comparisons += 1;
        players[j].comparisons += 1;
      }
    }
    players.forEach((p, i) => {
      p.rating += delta[i];
      p.votes += 1;
    });
    // A solo round has no winner, and neither has a tie at the top.
    if (players.length > 1 && !tied(0, 1)) players[0].firstPlace += 1;

    for (const [id, score] of Object.entries(vote.scores ?? {})) {
      const s = scoreSum.get(id) ?? { total: 0, count: 0 };
      scoreSum.set(id, { total: s.total + score, count: s.count + 1 });
    }
  }

  return [...rows.values()]
    .map((r) => {
      const s = scoreSum.get(r.model.id);
      return {
        ...r,
        rating: Math.round(r.rating),
        avgScore: s ? Math.round((s.total / s.count) * 10) / 10 : null,
        provisional: r.votes < MIN_VOTES,
      };
    })
    .sort((a, b) => Number(a.provisional) - Number(b.provisional) || b.rating - a.rating || b.votes - a.votes);
}
