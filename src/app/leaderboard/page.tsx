import type { Metadata } from "next";
import { Suspense } from "react";
import { LeaderboardScreen } from "@/components/leaderboard-screen";
import { LeaderboardView } from "@/components/leaderboard-view";
import { leaderboard } from "@/lib/leaderboard";
import { parseLeaderboardQuery } from "@/lib/leaderboard-query";

export const metadata: Metadata = { title: "Leaderboard" };

/** Rankings from the leaderboard constant, for the filters in the URL. */
export default function LeaderboardPage() {
  return (
    <Suspense fallback={<OverallView />}>
      <LeaderboardScreen />
    </Suspense>
  );
}

/**
 * In the page's HTML, before its JavaScript reads the URL: the overall view,
 * complete. A link with filters (?task=…) would briefly show the wrong view,
 * so there it stays hidden until the app takes over.
 */
function OverallView() {
  const query = parseLeaderboardQuery({});
  return (
    <div id="lb-overall">
      <LeaderboardView query={query} data={leaderboard(query)} />
      <script
        dangerouslySetInnerHTML={{
          __html: `if (location.search.length > 1) document.getElementById("lb-overall").style.visibility = "hidden";`,
        }}
      />
    </div>
  );
}
