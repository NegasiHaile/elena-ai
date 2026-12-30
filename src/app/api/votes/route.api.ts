import { NextResponse } from "next/server";
import { z } from "zod";
import { BattleError, submitVote } from "@/lib/battle";
import { WINNERS } from "@/lib/models";
import { DOMAIN_IDS, type DomainId } from "@/constants/domains";

export const runtime = "nodejs";

const body = z.object({
  // Holds the input text (up to MAX_TEXT characters, 3 bytes each in Ethiopic) and the round's models.
  token: z.string().min(1).max(32_768),
  // One entry per output shown; submitVote checks them against the round's `evaluations`.
  ranking: z.array(z.number().int()).nullish(),
  scores: z.array(z.number().int().min(1).max(5)).nullish(),
  winner: z.enum(WINNERS).nullish(),
  domain: z.enum(DOMAIN_IDS as [DomainId, ...DomainId[]]),
});

export async function POST(request: Request) {
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Evaluate every output and pick a domain." }, { status: 400 });
  try {
    return NextResponse.json(await submitVote(parsed.data));
  } catch (err) {
    if (err instanceof BattleError) return NextResponse.json({ error: err.message }, { status: err.status });
    console.error("[api/votes]", err);
    return NextResponse.json({ error: "Could not record your vote." }, { status: 500 });
  }
}
