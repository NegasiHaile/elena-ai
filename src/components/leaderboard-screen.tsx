"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api/client";
import type { LeaderboardResponse } from "@/lib/api/types";
import { parseLeaderboardQuery } from "@/lib/leaderboard-query";
import { LeaderboardView } from "./leaderboard-view";

/** The leaderboard page: filters from the URL, rankings from GET /api/leaderboard. */
export function LeaderboardScreen() {
  const search = useSearchParams();
  const query = parseLeaderboardQuery(search);
  const key = JSON.stringify(query);
  const [result, setResult] = useState<{ key: string; data: LeaderboardResponse } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    api.leaderboard(JSON.parse(key)).then(
      (data) => live && setResult({ key, data }),
      (err: Error) => live && setError(err.message),
    );
    return () => {
      live = false;
    };
  }, [key]);

  if (error && result?.key !== key) {
    return <p className="text-muted-foreground mx-auto max-w-6xl py-16 text-center">Couldn’t load the leaderboard: {error}</p>;
  }
  // The previous filters' rows stay hidden until this query's arrive.
  return <LeaderboardView query={query} data={result?.key === key ? result.data : null} />;
}
