import type { Metadata } from "next";
import { Suspense } from "react";
import { LeaderboardView } from "@/components/leaderboard-view";
import { LocalLeaderboard } from "@/components/local-leaderboard";
import { inferenceMode } from "@/lib/inference";
import { STATIC } from "@/lib/static";
import { readVotes } from "@/lib/store";

export const metadata: Metadata = { title: "Leaderboard" };

export default async function LeaderboardPage({ searchParams }: PageProps<"/leaderboard">) {
  // GitHub Pages build: no server, so filters and votes are read in the browser.
  if (STATIC) {
    return (
      <Suspense>
        <LocalLeaderboard />
      </Suspense>
    );
  }
  return <LeaderboardView params={await searchParams} votes={await readVotes(inferenceMode() === "demo")} />;
}
