import { NextResponse } from "next/server";
import { listDatasets } from "@/lib/datasets";

/**
 * GET /api/datasets: the sample datasets in src/data, without their prompts:
 *   { "datasets": [{ "id": "health", "name": "Health sample data", "source": "en", "targets": ["af", …], "size": 17, … }] }
 */
export const dynamic = "force-static";

export function GET() {
  return NextResponse.json({ datasets: listDatasets() });
}
