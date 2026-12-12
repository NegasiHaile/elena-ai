import type { Metadata } from "next";
import { Suspense } from "react";
import { LeaderboardView } from "@/components/leaderboard-view";
import { LocalLeaderboard } from "@/components/local-leaderboard";
import { inferenceMode } from "@/lib/inference";
import { STATIC } from "@/lib/static";
import { readVotes } from "@/lib/store";

export const metadata: Metadata = { title: "Leaderboard" };

export default async function LeaderboardPage({ searchParams }: PageProps<"/leaderboard">) {
  // GitHub Pages build: no server, so filters and votes are read in the browser. Until the
  // app's JavaScript has loaded, the page shows the overall view built into its HTML.
  if (STATIC) {
    return (
      <Suspense fallback={<PrerenderedView />}>
        <LocalLeaderboard />
      </Suspense>
    );
  }
  return <LeaderboardView params={await searchParams} votes={await readVotes(inferenceMode() === "demo")} />;
}

/**
 * The overall leaderboard (no filters, no votes yet), written into the static HTML so the page
 * shows at once. A link with filters (?task=…) would briefly show the wrong view, so there it
 * stays hidden until the app takes over.
 */
function PrerenderedView() {
  return (
    <div id="lb-prerendered">
      <LeaderboardView params={{}} votes={[]} />
      <script
        dangerouslySetInnerHTML={{
          __html: `if (location.search.length > 1) document.getElementById("lb-prerendered").style.visibility = "hidden";`,
        }}
      />
    </div>
  );
}
