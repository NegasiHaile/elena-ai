"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api/client";
import type { Language } from "@/constants/languages";
import { SERVICES } from "@/constants/services";
import type { DatasetDetail, DatasetPrompt } from "@/lib/api/types";
import type { SampleDatasets } from "@/lib/datasets";
import { MAX_WORDS } from "@/constants/limits";
import { countWords } from "@/lib/limits";
import { ActionButton } from "./buttons";
import { EvalPanel } from "./eval-panel";
import { LanguageBar, TabSelect, useLanguageChoice } from "./language-bar";
import { fetchPrompt, prefetchNext, usePromptSource } from "./sample-prompts";
import { SourceText, WORKSPACE, WorkspaceGrid } from "./source-text";
import { useBattle } from "./use-battle";

const CUSTOM = "custom";

/**
 * Text-to-speech: custom text, or a sample dataset's prompts in the selected
 * language (GET /api/datasets/:id/prompts/:prompt?lang=). The datasets come
 * from the server with the page (`samples`), which opens on the first prompt
 * in `language`: its text is in the HTML when the dataset has that
 * translation, and fetched on load otherwise.
 */
export function TtsWorkspace({
  languages,
  language: initialLanguage,
  samples,
}: {
  languages: Language[];
  /** The language selected at first (the server prepared the first sample in it). */
  language: string;
  samples: SampleDatasets | null;
}) {
  const codes = languages.map((l) => l.code);
  const language = useLanguageChoice(
    initialLanguage,
    ["ar", "yo", "sn"].filter((c) => codes.includes(c)),
  );
  const prompt = usePromptSource(samples ? { prompts: samples.first.prompts, text: samples.text ?? "" } : undefined);
  // Loading when the first sample's text still has to be fetched.
  const [loading, setLoading] = useState(!!samples && !samples.text);
  const [dataset, setDataset] = useState<DatasetDetail | null>(samples?.first ?? null);
  const request = useRef(0);
  const battle = useBattle();
  const running = battle.state.status === "running";

  const tooLong = countWords(prompt.text) > MAX_WORDS.tts;

  /** `sample`: the dataset prompt on screen, whose `evaluations` the round uses. */
  function run(text = prompt.text, lang = language.value, sample = currentSample()) {
    if (!text.trim() || countWords(text) > MAX_WORDS.tts || running) return;
    battle.start({ task: "tts", text, language: lang, ...sample });
  }

  function currentSample() {
    return dataset && prompt.prompt ? { dataset: dataset.id, prompt: prompt.prompt.id } : null;
  }

  /** Show prompt `shown` of `from` in `lang` (translated by the API); later requests win. */
  function fetchInto(from: DatasetDetail, shown: DatasetPrompt, lang: string, autorun = false) {
    prompt.fill("");
    setLoading(true);
    requestPrompt(from, shown, lang, autorun);
  }

  function requestPrompt(from: DatasetDetail, shown: DatasetPrompt, lang: string, autorun = false) {
    const id = ++request.current;
    fetchPrompt(from.id, shown, lang)
      .then((text) => {
        if (id !== request.current) return;
        prompt.fill(text);
        if (autorun) run(text, lang, { dataset: from.id, prompt: shown.id });
        prefetchNext(from.id, from.prompts, shown, lang);
      })
      .catch((error: Error) => id === request.current && toast.error(error.message))
      .finally(() => id === request.current && setLoading(false));
  }

  // On load: fetch the first sample's text if the server couldn't include it, else get the next one ready.
  useEffect(() => {
    if (!samples) return;
    const shown = samples.first.prompts[0];
    if (samples.text) prefetchNext(samples.first.id, samples.first.prompts, shown, language.value);
    else requestPrompt(samples.first, shown, language.value);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, for the sample the page opened on
  }, []);

  function goTo(i: number) {
    if (!dataset) return;
    fetchInto(dataset, prompt.load(i, dataset.prompts), language.value, true);
  }

  function selectLanguage(code: string) {
    language.select(code);
    if (dataset && prompt.prompt) fetchInto(dataset, prompt.prompt, code);
  }

  /** The Data dropdown: a dataset (fetched from the API if it isn't the one in use) or custom text. */
  async function chooseData(value: string) {
    if (value === (prompt.source === "samples" && dataset ? dataset.id : CUSTOM)) return;
    battle.reset();
    request.current++;
    setLoading(false);
    if (value === CUSTOM) return prompt.choose("custom");
    let next = dataset;
    if (value !== dataset?.id) {
      try {
        next = await api.dataset(value);
      } catch (err) {
        return toast.error((err as Error).message);
      }
      setDataset(next);
    }
    fetchInto(next!, prompt.load(next === dataset && prompt.hasPrompts ? prompt.index : 0, next!.prompts), language.value);
  }

  const dataValue = prompt.source === "samples" && dataset ? dataset.id : CUSTOM;
  const options = [...(samples?.list ?? []).map((d) => ({ value: d.id, label: d.name })), { value: CUSTOM, label: "Custom text" }];

  return (
    <div className={WORKSPACE}>
      <LanguageBar
        source={{ choice: language, languages, label: "Languages" }}
        onSelectSource={selectLanguage}
        extra={<TabSelect label="Data" value={dataValue} options={options} onChange={chooseData} />}
      />
      <WorkspaceGrid
        left={
          <SourceText
            value={prompt.text}
            onChange={(v) => {
              request.current++;
              setLoading(false);
              prompt.edit(v);
            }}
            onSubmit={() => run()}
            disabled={running}
            placeholder={loading ? "Loading sample…" : "Enter text to speak"}
            maxWords={MAX_WORDS.tts}
            action={
              <ActionButton onClick={() => run()} disabled={!prompt.text.trim() || tooLong || loading || running}>
                {running ? "Synthesising…" : "Speak"}
              </ActionButton>
            }
          />
        }
        right={
          <EvalPanel
            task="tts"
            battle={battle}
            domain={prompt.domain}
            onDomainChange={prompt.setDomain}
            emptyText="Audio"
            evaluations={(prompt.source === "samples" && dataset ? dataset : SERVICES.tts.realtime).evaluations}
            pager={
              prompt.source === "samples"
                ? { index: prompt.index, total: prompt.total, onPrev: () => goTo(prompt.index - 1), onNext: () => goTo(prompt.index + 1) }
                : undefined
            }
          />
        }
      />
    </div>
  );
}
