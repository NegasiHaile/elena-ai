import { NextResponse } from "next/server";
import { leaderboard, parseLeaderboardQuery } from "@/lib/leaderboard";

export const runtime = "nodejs";

/**
 * GET /api/leaderboard?task=translation&domain=health&from=en&to=sw
 * (speech: &lang=sw). Unknown values fall back to the defaults.
 * Served from src/constants/leaderboard; `status` says whether
 * the numbers are illustrative or measured.
 */
export async function GET(request: Request) {
  const query = parseLeaderboardQuery(new URL(request.url).searchParams);
  return NextResponse.json(leaderboard(query), { headers: { "Cache-Control": "no-store" } });
}
