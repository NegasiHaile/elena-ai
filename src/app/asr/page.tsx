import type { Metadata } from "next";
import { SERVICES } from "@/constants/services";
import { AsrWorkspace } from "@/components/eval/asr-workspace";
import { languagesFor } from "@/constants/languages";
import { sampleDatasets } from "@/lib/datasets";

export const metadata: Metadata = { title: SERVICES.asr.short };

export default async function Page() {
  return (
    <div className="space-y-5">
      <h1 className="sr-only">{SERVICES.asr.name} evaluation</h1>
      <AsrWorkspace languages={languagesFor("asr")} samples={await sampleDatasets()} />
    </div>
  );
}
