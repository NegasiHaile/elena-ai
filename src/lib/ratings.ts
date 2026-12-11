import type { DomainId } from "@/constants/domains";
import { modelsForTask, toModelInfo, type ModelInfo } from "./models";
import { type Task } from "@/constants/services";
import type { Vote } from "./store";

export const INITIAL_RATING = 1000;
const K = 16;
/** Models with fewer votes than this are listed but marked provisional. */
export const MIN_VOTES = 5;

export type LeaderboardRow = {
  model: ModelInfo;
  rating: number;
  votes: number;
  wins: number; // pairwise wins
  comparisons: number; // pairwise comparisons
  firstPlace: number;
  /** Mean 1–5 star score, or null if never scored. */
  avgScore: number | null;
  provisional: boolean;
};

/**
 * Elo over the pairwise outcomes implied by each ranking
 * (1st beats 2nd and 3rd, 2nd beats 3rd), replayed in vote order.
 */
export function computeLeaderboard(task: Task, domain: DomainId | "all", votes: Vote[]): LeaderboardRow[] {
  const rows = new Map<string, LeaderboardRow>(
    modelsForTask(task).map((m) => [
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
    const ranked = vote.ranking.map((id) => rows.get(id));
    if (ranked.some((r) => !r)) continue; // model removed from registry
    const players = ranked as LeaderboardRow[];
    const before = players.map((p) => p.rating);
    const delta = players.map(() => 0);

    for (let i = 0; i < players.length; i++) {
      for (let j = i + 1; j < players.length; j++) {
        const expected = 1 / (1 + 10 ** ((before[j] - before[i]) / 400));
        delta[i] += K * (1 - expected);
        delta[j] -= K * (1 - expected);
        players[i].wins += 1;
        players[i].comparisons += 1;
        players[j].comparisons += 1;
      }
    }
    players.forEach((p, i) => {
      p.rating += delta[i];
      p.votes += 1;
    });
    if (players.length > 1) players[0].firstPlace += 1; // a solo round has no ranking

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
