import type { Metadata } from "next";
import { connection } from "next/server";
import { TtsWorkspace } from "@/components/eval/tts-workspace";
import { arenaLanguages } from "@/lib/support";

export const metadata: Metadata = { title: "TTS" };

export default async function Page() {
  await connection();
  return (
    <div className="space-y-5">
      <h1 className="sr-only">Text-to-speech evaluation</h1>
      <TtsWorkspace languages={arenaLanguages("tts")} />
    </div>
  );
}
