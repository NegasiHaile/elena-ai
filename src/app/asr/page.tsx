import type { Metadata } from "next";
import { SERVICES } from "@/constants/services";
import { connection } from "next/server";
import { STATIC } from "@/lib/static";
import { AsrWorkspace } from "@/components/eval/asr-workspace";
import { languagesFor } from "@/constants/languages";

export const metadata: Metadata = { title: SERVICES.asr.short };

export default async function Page() {
  if (!STATIC) await connection(); // the static GitHub Pages build is prerendered
  return (
    <div className="space-y-5">
      <h1 className="sr-only">{SERVICES.asr.name} evaluation</h1>
      <AsrWorkspace languages={languagesFor("asr")} />
    </div>
  );
}
