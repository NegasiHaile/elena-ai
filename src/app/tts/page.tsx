import type { Metadata } from "next";
import { SERVICES } from "@/constants/services";
import { connection } from "next/server";
import { TtsWorkspace } from "@/components/eval/tts-workspace";
import { languagesFor } from "@/constants/languages";

export const metadata: Metadata = { title: SERVICES.tts.short };

export default async function Page() {
  await connection();
  return (
    <div className="space-y-5">
      <h1 className="sr-only">{SERVICES.tts.name} evaluation</h1>
      <TtsWorkspace languages={languagesFor("tts")} />
    </div>
  );
}
