"use client";

import { useSearchParams } from "next/navigation";
import { leaderboard } from "@/lib/leaderboard";
import { parseLeaderboardQuery } from "@/lib/leaderboard-query";
import { LeaderboardView } from "./leaderboard-view";

/**
 * The leaderboard page: filters from the URL, rankings from the leaderboard
 * constant (src/constants/leaderboard), so every view shows at once.
 */
export function LeaderboardScreen() {
  const query = parseLeaderboardQuery(useSearchParams());
  return <LeaderboardView query={query} data={leaderboard(query)} />;
}
