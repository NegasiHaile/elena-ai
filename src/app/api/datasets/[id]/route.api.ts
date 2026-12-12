import { NextResponse } from "next/server";
import { datasetDetail } from "@/lib/datasets";

/** GET /api/datasets/<id>: one sample dataset with its prompts. */
export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const dataset = datasetDetail((await ctx.params).id);
  if (!dataset) return NextResponse.json({ error: "No such dataset." }, { status: 404 });
  return NextResponse.json(dataset, { headers: { "Cache-Control": "public, max-age=300" } });
}
