import { NextResponse } from "next/server";
import { inferenceMode } from "@/lib/inference";
import { leaderboard, parseLeaderboardQuery } from "@/lib/leaderboard";
import { readVotes } from "@/lib/store";

export const runtime = "nodejs";

/**
 * GET /api/leaderboard?task=translation&domain=health&from=en&to=sw
 * (speech: &lang=sw). Unknown values fall back to the defaults.
 * With no models connected the demo votes are counted, apart from real ones.
 */
export async function GET(request: Request) {
  const query = parseLeaderboardQuery(new URL(request.url).searchParams);
  const votes = await readVotes(inferenceMode() === "demo");
  return NextResponse.json(leaderboard(query, votes), { headers: { "Cache-Control": "no-store" } });
}
