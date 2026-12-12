import type { Metadata } from "next";
import { SERVICES } from "@/constants/services";
import { MtWorkspace } from "@/components/eval/mt-workspace";

export const metadata: Metadata = { title: SERVICES.mt.short };

export default function Page() {
  return (
    <div className="space-y-5">
      <h1 className="sr-only">{SERVICES.mt.name} evaluation</h1>
      <MtWorkspace />
    </div>
  );
}
