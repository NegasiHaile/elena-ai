import type { DomainId } from "@/constants/domains";
import { serviceForTask, type Task } from "@/constants/services";
import { LEADERBOARD as data, type BoardRow } from "@/constants/leaderboard";
import type { LeaderboardQuery, LeaderboardResponse, LeaderboardRow } from "./api/types";
import { getModel, modelsFor } from "@/constants/models";
import { toModelInfo } from "./models";

export { parseLeaderboardQuery } from "./leaderboard-query";

/**
 * The leaderboard comes from src/constants/leaderboard (built by
 * scripts/build-leaderboard.mjs), bundled with the app: no loading. Votes are
 * recorded separately and don't change it until it is rebuilt.
 */

/** A query's board key: translation "source:target", speech a language; "*" for any. */
export function scopeKey(task: Task, languages: { from?: string; to?: string; lang?: string }) {
  return task === "translation" ? `${languages.from || "*"}:${languages.to || "*"}` : languages.lang || "*";
}

function board(task: Task, domain: DomainId | "all", scope: string) {
  return data.services[serviceForTask(task).id]?.domains[domain]?.[scope];
}

/** A leaderboard view: what the page shows and GET /api/leaderboard returns. */
export function leaderboard(query: LeaderboardQuery): LeaderboardResponse {
  const { task, domain } = query;
  const found = board(task, domain, scopeKey(task, query));
  const { initial, minVotes } = data.method;

  const rated = (found?.rows ?? []).flatMap((row: BoardRow): LeaderboardRow[] => {
    const model = getModel(row.model);
    if (model?.service !== serviceForTask(task).id) return []; // model since removed from src/constants/models.ts
    return [{ ...row, model: toModelInfo(model), provisional: row.votes < minVotes }];
  });
  // Every active model of the service is listed; those without votes here come last, unranked.
  const unrated = modelsFor(serviceForTask(task).id)
    .filter((m) => !rated.some((r) => r.model.id === m.id))
    .map((m): LeaderboardRow => ({
      model: toModelInfo(m),
      rating: initial,
      votes: 0,
      wins: 0,
      comparisons: 0,
      firstPlace: 0,
      avgScore: null,
      provisional: true,
    }));

  return {
    query,
    status: data.status,
    note: data.note,
    generated: data.generated,
    rows: [...rated, ...unrated].sort(
      (a, b) => Number(a.provisional) - Number(b.provisional) || b.rating - a.rating || b.votes - a.votes,
    ),
    total: found?.votes ?? 0,
    minVotes,
  };
}

/**
 * Ratings to reveal after a vote: each model's rating for the round's domain
 * and languages, else the domain overall, else overall, else the initial rating.
 */
export function revealRatings(task: Task, domain: DomainId | "all", meta: Record<string, string>) {
  const scope = scopeKey(task, { from: meta.source, to: meta.target, lang: meta.language });
  const overall = scopeKey(task, {});
  const boards = [board(task, domain, scope), board(task, domain, overall), board(task, "all", overall)];
  return (model: string) =>
    boards.map((b) => b?.rows.find((r) => r.model === model)?.rating).find((r) => r !== undefined) ?? data.method.initial;
}
