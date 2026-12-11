"use client";

import { useSearchParams } from "next/navigation";
import { useSyncExternalStore } from "react";
import { noLocalVotes, readLocalVotes, subscribeLocalVotes } from "@/lib/local-arena";
import { LeaderboardView } from "./leaderboard-view";

/** The leaderboard in the static GitHub Pages build: filters from the URL, votes from this browser. */
export function LocalLeaderboard() {
  const search = useSearchParams();
  const votes = useSyncExternalStore(subscribeLocalVotes, readLocalVotes, noLocalVotes);
  return <LeaderboardView params={Object.fromEntries(search)} votes={votes} />;
}
