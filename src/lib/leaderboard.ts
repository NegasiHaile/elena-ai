import type { LeaderboardQuery, LeaderboardResponse } from "./api/types";
import { computeLeaderboard, MIN_VOTES } from "./ratings";
import type { Vote } from "./store";

export { parseLeaderboardQuery } from "./leaderboard-query";

/** The leaderboard for a query, from the votes: what GET /api/leaderboard returns. */
export function leaderboard(query: LeaderboardQuery, allVotes: Vote[]): LeaderboardResponse {
  const { task, domain, from, to, lang } = query;
  const votes = allVotes.filter((v) =>
    task === "translation"
      ? (!from || v.meta.source === from) && (!to || v.meta.target === to)
      : !lang || v.meta.language === lang,
  );
  return {
    query,
    rows: computeLeaderboard(task, domain, votes),
    total: votes.filter((v) => v.task === task && (domain === "all" || v.domain === domain)).length,
    minVotes: MIN_VOTES,
  };
}
