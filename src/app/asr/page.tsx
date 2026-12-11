import type { Metadata } from "next";
import { connection } from "next/server";
import { AsrWorkspace } from "@/components/eval/asr-workspace";
import { arenaLanguages } from "@/lib/support";

export const metadata: Metadata = { title: "ASR" };

export default async function Page() {
  await connection();
  return (
    <div className="space-y-5">
      <h1 className="sr-only">Speech recognition evaluation</h1>
      <AsrWorkspace languages={arenaLanguages("asr")} />
    </div>
  );
}
