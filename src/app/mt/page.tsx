import type { Metadata } from "next";
import { SERVICES } from "@/constants/services";
import { connection } from "next/server";
import { STATIC } from "@/lib/static";
import { MtWorkspace } from "@/components/eval/mt-workspace";

export const metadata: Metadata = { title: SERVICES.mt.short };

export default async function Page() {
  if (!STATIC) await connection(); // the static GitHub Pages build is prerendered
  return (
    <div className="space-y-5">
      <h1 className="sr-only">{SERVICES.mt.name} evaluation</h1>
      <MtWorkspace />
    </div>
  );
}
