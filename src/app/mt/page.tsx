import type { Metadata } from "next";
import { SERVICES } from "@/constants/services";
import { MtWorkspace } from "@/components/eval/mt-workspace";
import { sampleDatasets } from "@/lib/datasets";

export const metadata: Metadata = { title: SERVICES.mt.short };

export default async function Page() {
  return (
    <div className="space-y-5">
      <h1 className="sr-only">{SERVICES.mt.name} evaluation</h1>
      <MtWorkspace samples={await sampleDatasets()} />
    </div>
  );
}
