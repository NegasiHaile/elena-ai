import { NextResponse } from "next/server";
import { z } from "zod";
import { BattleError, submitVote } from "@/lib/battle";
import { DOMAIN_IDS, type DomainId } from "@/lib/domains";
import { MAX_REFERENCE } from "@/lib/limits";
import { MAX_BATTLE_SIZE, MIN_BATTLE_SIZE } from "@/lib/models";

export const runtime = "nodejs";

const body = z.object({
  token: z.string().min(1).max(4096),
  ranking: z.array(z.number().int()).min(MIN_BATTLE_SIZE).max(MAX_BATTLE_SIZE),
  scores: z.array(z.number().int().min(1).max(5)).min(MIN_BATTLE_SIZE).max(MAX_BATTLE_SIZE),
  domain: z.enum(DOMAIN_IDS as [DomainId, ...DomainId[]]),
  reference: z.string().trim().max(MAX_REFERENCE).optional(),
});

export async function POST(request: Request) {
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Rate every output and pick a domain." }, { status: 400 });
  try {
    return NextResponse.json(await submitVote(parsed.data));
  } catch (err) {
    if (err instanceof BattleError) return NextResponse.json({ error: err.message }, { status: err.status });
    console.error("[api/votes]", err);
    return NextResponse.json({ error: "Could not record your vote." }, { status: 500 });
  }
}
