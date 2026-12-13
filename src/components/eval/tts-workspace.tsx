"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import type { Language } from "@/constants/languages";
import type { DatasetDetail, DatasetPrompt } from "@/lib/api/types";
import { MAX_WORDS } from "@/constants/limits";
import { countWords } from "@/lib/limits";
import { ActionButton } from "./buttons";
import { useSampleDatasets } from "./datasets";
import { EvalPanel } from "./eval-panel";
import { LanguageBar, TabSelect, useLanguageChoice } from "./language-bar";
import { fetchPrompt, prefetchNext, usePromptSource, type DataSource } from "./sample-prompts";
import { SourceText, WorkspaceGrid } from "./source-text";
import { useBattle } from "./use-battle";

/**
 * Text-to-speech: custom text, or the first sample dataset's prompts in the
 * selected language (GET /api/datasets/:id/prompts/:prompt?lang=). The page
 * opens on custom text and moves to the first prompt once the samples arrive,
 * unless the person has already started typing.
 */
export function TtsWorkspace({ languages }: { languages: Language[] }) {
  const codes = languages.map((l) => l.code);
  const language = useLanguageChoice(
    codes.includes("ar") ? "ar" : codes[0],
    ["ar", "yo", "sn"].filter((c) => codes.includes(c)),
  );
  const prompt = usePromptSource();
  const [loading, setLoading] = useState(false);
  const request = useRef(0);
  const battle = useBattle();
  const running = battle.state.status === "running";

  const tooLong = countWords(prompt.text) > MAX_WORDS.tts;

  function run(text = prompt.text, lang = language.value) {
    if (!text.trim() || countWords(text) > MAX_WORDS.tts || running) return;
    battle.start({ task: "tts", text, language: lang });
  }

  // When the samples arrive, show the first prompt, unless the person is already on their own text.
  const samples = useSampleDatasets(({ first }) => {
    if (!prompt.text && battle.state.status === "idle") fetchInto(first, prompt.load(0, first.prompts), language.value);
  });
  const dataset = samples?.first ?? null;

  /** Show prompt `shown` of `from` in `lang` (translated by the API); later requests win. */
  function fetchInto(from: DatasetDetail, shown: DatasetPrompt, lang: string, autorun = false) {
    prompt.fill("");
    setLoading(true);
    const id = ++request.current;
    fetchPrompt(from.id, shown, lang)
      .then((text) => {
        if (id !== request.current) return;
        prompt.fill(text);
        if (autorun) run(text, lang);
        prefetchNext(from.id, from.prompts, shown, lang);
      })
      .catch((error: Error) => id === request.current && toast.error(error.message))
      .finally(() => id === request.current && setLoading(false));
  }

  function goTo(i: number) {
    if (!dataset) return;
    fetchInto(dataset, prompt.load(i, dataset.prompts), language.value, true);
  }

  function selectLanguage(code: string) {
    language.select(code);
    if (dataset && prompt.prompt) fetchInto(dataset, prompt.prompt, code);
  }

  function chooseData(v: DataSource) {
    if (v === prompt.source) return;
    request.current++;
    setLoading(false);
    battle.reset();
    if (v === "custom" || !dataset) return prompt.choose("custom");
    fetchInto(dataset, prompt.load(prompt.hasPrompts ? prompt.index : 0, dataset.prompts), language.value);
  }

  const options: { value: DataSource; label: string }[] = [
    ...(dataset ? [{ value: "samples" as const, label: "Sample prompts" }] : []),
    { value: "custom", label: "Custom text" },
  ];

  return (
    <div className="space-y-3">
      <LanguageBar
        source={{ choice: language, languages, label: "Languages" }}
        onSelectSource={selectLanguage}
        extra={<TabSelect label="Data" value={prompt.source} options={options} onChange={chooseData} />}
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
