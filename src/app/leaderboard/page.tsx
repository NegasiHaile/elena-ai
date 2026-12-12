import type { Metadata } from "next";
import { Suspense } from "react";
import { LeaderboardScreen } from "@/components/leaderboard-screen";
import { LeaderboardView } from "@/components/leaderboard-view";
import { parseLeaderboardQuery } from "@/lib/leaderboard-query";

export const metadata: Metadata = { title: "Leaderboard" };

/** Rankings come from the API (GET /api/leaderboard), fetched in the browser for the filters in the URL. */
export default function LeaderboardPage() {
  return (
    <Suspense fallback={<LoadingView />}>
      <LeaderboardScreen />
    </Suspense>
  );
}

/**
 * Until the page's JavaScript runs: the overall view, loading. A link with
 * filters (?task=…) would briefly show the wrong heading, so there it stays
 * hidden until the app takes over.
 */
function LoadingView() {
  return (
    <div id="lb-loading">
      <LeaderboardView query={parseLeaderboardQuery({})} data={null} />
      <script
        dangerouslySetInnerHTML={{
          __html: `if (location.search.length > 1) document.getElementById("lb-loading").style.visibility = "hidden";`,
        }}
      />
    </div>
  );
}
