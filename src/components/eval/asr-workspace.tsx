"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api/client";
import type { Language } from "@/constants/languages";
import { SERVICES } from "@/constants/services";
import type { DatasetDetail, DatasetPrompt } from "@/lib/api/types";
import type { SampleDatasets } from "@/lib/datasets";
import { AudioInput } from "./audio-input";
import { ActionButton } from "./buttons";
import { EvalPanel } from "./eval-panel";
import { LanguageBar, TabSelect, useLanguageChoice } from "./language-bar";
import { fetchPrompt, prefetchNext, usePromptSource } from "./sample-prompts";
import { WORKSPACE, WorkspaceGrid } from "./source-text";
import { useBattle } from "./use-battle";

const CUSTOM = "custom";

/** The prompts a dataset offers for speech recognition in `lang`: its `asrPrompts`, or all of them. */
function promptsIn({ prompts, asrPrompts }: DatasetDetail, lang: string) {
  const ids = asrPrompts?.[lang];
  return ids ? prompts.filter((p) => ids.includes(p.id)) : prompts;
}

/**
 * Speech recognition: your own recording or upload, or a sample dataset's
 * prompts spoken in the selected language
 * (GET /api/datasets/:id/prompts/:prompt?lang=&as=audio). The datasets come
 * from the server with the page (`samples`); it opens on the loading wave
 * while the first prompt's clip is fetched (or on the record / upload choice
 * when there are no samples).
 */
export function AsrWorkspace({ languages, samples }: { languages: Language[]; samples: SampleDatasets | null }) {
  const codes = languages.map((l) => l.code);
  const language = useLanguageChoice(
    codes.includes("ar") ? "ar" : codes[0],
    ["ar", "am", "sw"].filter((c) => codes.includes(c)),
  );
  const prompt = usePromptSource(samples ? { prompts: promptsIn(samples.first, language.value), text: "" } : undefined);
  const [audio, setAudio] = useState<File | null>(null);
  // Starts as loading when there are samples: the first clip is on its way (no flash of the record / upload choice).
  const [loading, setLoading] = useState(!!samples);
  const [dataset, setDataset] = useState<DatasetDetail | null>(samples?.first ?? null);
  const request = useRef(0);
  const battle = useBattle();
  const running = battle.state.status === "running";

  /** `sample`: the dataset prompt being played, whose `evaluations` the round uses. */
  function run(file = audio, lang = language.value, sample = currentSample()) {
    if (!file || running) return;
    const form = new FormData();
    form.set("task", "asr");
    form.set("language", lang);
    form.set("audio", file);
    if (sample) {
      form.set("dataset", sample.dataset);
      form.set("prompt", sample.prompt);
    }
    battle.start(form);
  }

  function currentSample() {
    return dataset && prompt.prompt ? { dataset: dataset.id, prompt: prompt.prompt.id } : null;
  }

  /** Fetch prompt `shown` of `from`, spoken in `lang`; later requests win over earlier ones. */
  function fetchInto(from: DatasetDetail, shown: DatasetPrompt, lang: string, autorun = false) {
    setAudio(null);
    prompt.fill("");
    setLoading(true);
    requestClip(from, shown, lang, autorun);
  }

  function requestClip(from: DatasetDetail, shown: DatasetPrompt, lang: string, autorun = false) {
    const id = ++request.current;
    fetchPrompt(from.id, shown, lang, "audio")
      .then((file) => {
        if (id !== request.current) return;
        setAudio(file);
        if (autorun) run(file, lang, { dataset: from.id, prompt: shown.id });
        prefetchNext(from.id, promptsIn(from, lang), shown, lang, "audio");
      })
      .catch((error: Error) => id === request.current && toast.error(error.message))
      .finally(() => id === request.current && setLoading(false));
  }

  // On load: fetch the first prompt's clip.
  useEffect(() => {
    if (samples) requestClip(samples.first, promptsIn(samples.first, language.value)[0], language.value);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, for the sample the page opened on
  }, []);

  function loadSample(i: number, autorun: boolean) {
    if (!dataset) return;
    fetchInto(dataset, prompt.load(i, promptsIn(dataset, language.value)), language.value, autorun);
  }

  function selectLanguage(code: string) {
    language.select(code);
    if (!dataset || !prompt.prompt) return;
    // Stay on the same prompt, or start over when this language doesn't have it.
    const prompts = promptsIn(dataset, code);
    fetchInto(dataset, prompt.load(Math.max(prompts.indexOf(prompt.prompt), 0), prompts), code);
  }

  /** Recording, upload or clear: leave the samples. */
  function takeAudio(file: File | null) {
    request.current++;
    setLoading(false);
    if (prompt.source === "samples") prompt.choose("custom");
    setAudio(file);
  }

  /** The Data dropdown: a dataset (fetched from the API if it isn't the one in use) or your own audio. */
  async function chooseData(value: string) {
    if (value === (prompt.source === "samples" && dataset ? dataset.id : CUSTOM)) return;
    battle.reset();
    if (value === CUSTOM) return takeAudio(null);
    let next = dataset;
    if (value !== dataset?.id) {
      try {
        next = await api.dataset(value);
      } catch (err) {
        return toast.error((err as Error).message);
      }
      setDataset(next);
    }
    const prompts = promptsIn(next!, language.value);
    fetchInto(next!, prompt.load(next === dataset && prompt.index < prompts.length ? prompt.index : 0, prompts), language.value);
  }

  const dataValue = prompt.source === "samples" && dataset ? dataset.id : CUSTOM;
  const options = [...(samples?.list ?? []).map((d) => ({ value: d.id, label: d.name })), { value: CUSTOM, label: "Your audio" }];
  const samplesOn = prompt.source === "samples";

  return (
    <div className={WORKSPACE}>
      <LanguageBar
        source={{ choice: language, languages, label: "Spoken languages" }}
        onSelectSource={selectLanguage}
        extra={<TabSelect label="Data" value={dataValue} options={options} onChange={chooseData} />}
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
            evaluations={(samplesOn && dataset ? dataset : SERVICES.asr.realtime).evaluations}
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
