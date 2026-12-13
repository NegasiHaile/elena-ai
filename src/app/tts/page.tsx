import type { Metadata } from "next";
import { SERVICES } from "@/constants/services";
import { TtsWorkspace } from "@/components/eval/tts-workspace";
import { languagesFor } from "@/constants/languages";
import { sampleDatasets } from "@/lib/datasets";

export const metadata: Metadata = { title: SERVICES.tts.short };

export default async function Page() {
  const languages = languagesFor("tts");
  // Arabic first when it is on; the first sample is prepared in it.
  const language = languages.some((l) => l.code === "ar") ? "ar" : languages[0].code;
  return (
    <div className="space-y-5">
      <h1 className="sr-only">{SERVICES.tts.name} evaluation</h1>
      <TtsWorkspace languages={languages} language={language} samples={await sampleDatasets(language)} />
    </div>
  );
}
