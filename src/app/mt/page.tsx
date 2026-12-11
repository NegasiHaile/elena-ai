import type { Metadata } from "next";
import { connection } from "next/server";
import { MtWorkspace } from "@/components/eval/mt-workspace";

export const metadata: Metadata = { title: "MT" };

export default async function Page() {
  await connection();
  return (
    <div className="space-y-5">
      <h1 className="sr-only">Machine translation evaluation</h1>
      <MtWorkspace />
    </div>
  );
}
