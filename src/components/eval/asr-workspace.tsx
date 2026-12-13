"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import type { Language } from "@/constants/languages";
import type { DatasetDetail, DatasetPrompt } from "@/lib/api/types";
import { AudioInput } from "./audio-input";
import { ActionButton } from "./buttons";
import { useSampleDatasets } from "./datasets";
import { EvalPanel } from "./eval-panel";
import { LanguageBar, TabSelect, useLanguageChoice } from "./language-bar";
import { fetchPrompt, prefetchNext, usePromptSource, type DataSource } from "./sample-prompts";
import { WorkspaceGrid } from "./source-text";
import { useBattle } from "./use-battle";

/**
 * Speech recognition: your own recording or upload, or the first sample
 * dataset's prompts spoken in the selected language
 * (GET /api/datasets/:id/prompts/:prompt?lang=&as=audio). The page opens on
 * the loading wave and shows the first sample once it arrives (or the record /
 * upload choice when there are no samples).
 */
export function AsrWorkspace({ languages }: { languages: Language[] }) {
  const codes = languages.map((l) => l.code);
  const language = useLanguageChoice(
    codes.includes("am") ? "am" : codes[0],
    ["am", "sw", "ha"].filter((c) => codes.includes(c)),
  );
  const prompt = usePromptSource();
  const [audio, setAudio] = useState<File | null>(null);
  // Starts as loading: the first sample is on its way (no flash of the record / upload choice).
  const [loading, setLoading] = useState(true);
  const request = useRef(0);
  const battle = useBattle();
  const running = battle.state.status === "running";

  // When the samples arrive, load the first one, unless the person already has their own audio.
  const samples = useSampleDatasets(
    ({ first }) => {
      if (!audio && battle.state.status === "idle") fetchInto(first, prompt.load(0, first.prompts), language.value);
      else setLoading(false);
    },
    () => setLoading(false), // no samples: offer record / upload
  );
  const dataset = samples?.first ?? null;

  function run(file = audio, lang = language.value) {
    if (!file || running) return;
    const form = new FormData();
    form.set("task", "asr");
    form.set("language", lang);
    form.set("audio", file);
    battle.start(form);
  }

  /** Fetch prompt `shown` of `from`, spoken in `lang`; later requests win over earlier ones. */
  function fetchInto(from: DatasetDetail, shown: DatasetPrompt, lang: string, autorun = false) {
    setAudio(null);
    prompt.fill("");
    setLoading(true);
    const id = ++request.current;
    fetchPrompt(from.id, shown, lang, "audio")
      .then((file) => {
        if (id !== request.current) return;
        setAudio(file);
        if (autorun) run(file, lang);
        prefetchNext(from.id, from.prompts, shown, lang, "audio");
      })
      .catch((error: Error) => id === request.current && toast.error(error.message))
      .finally(() => id === request.current && setLoading(false));
  }

  function loadSample(i: number, autorun: boolean) {
    if (!dataset) return;
    fetchInto(dataset, prompt.load(i, dataset.prompts), language.value, autorun);
  }

  function selectLanguage(code: string) {
    language.select(code);
    if (dataset && prompt.prompt) fetchInto(dataset, prompt.prompt, code);
  }

  /** Recording, upload or clear: leave the samples. */
  function takeAudio(file: File | null) {
    request.current++;
    setLoading(false);
    if (prompt.source === "samples") prompt.choose("custom");
    setAudio(file);
  }

  function chooseData(v: DataSource) {
    if (v === prompt.source) return;
    battle.reset();
    if (v === "samples") loadSample(prompt.hasPrompts ? prompt.index : 0, false);
    else takeAudio(null);
  }

  const samplesOn = prompt.source === "samples";
  const options: { value: DataSource; label: string }[] = [
    ...(dataset ? [{ value: "samples" as const, label: "Sample audio" }] : []),
    { value: "custom", label: "Your audio" },
  ];

  return (
    <div className="space-y-3">
      <LanguageBar
        source={{ choice: language, languages, label: "Spoken languages" }}
        onSelectSource={selectLanguage}
        extra={<TabSelect label="Data" value={prompt.source} options={options} onChange={chooseData} />}
      />
      <WorkspaceGrid
        left={
          <AudioInput
            value={audio}
            onChange={takeAudio}
            disabled={running}
            loading={loading}
            action={
              <ActionButton onClick={() => run()} disabled={!audio || loading || running}>
                {running ? "Transcribing…" : "Transcribe"}
              </ActionButton>
            }
          />
        }
        right={
          <EvalPanel
            task="asr"
            battle={battle}
            domain={prompt.domain}
            onDomainChange={prompt.setDomain}
            emptyText="Transcript"
            pager={
              samplesOn
                ? {
                    index: prompt.index,
                    total: prompt.total,
                    onPrev: () => loadSample(prompt.index - 1, true),
                    onNext: () => loadSample(prompt.index + 1, true),
                  }
                : undefined
            }
          />
        }
      />
    </div>
  );
}
