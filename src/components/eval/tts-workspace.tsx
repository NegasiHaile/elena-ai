"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { Language } from "@/constants/languages";
import { countWords, MAX_WORDS } from "@/lib/limits";
import { ActionButton } from "./buttons";
import { EvalPanel } from "./eval-panel";
import { LanguageBar, TabSelect, useLanguageChoice } from "./language-bar";
import { DATA_OPTIONS, fetchSample, prefetchNextSample, usePromptSource } from "./sample-prompts";
import { STATIC } from "@/lib/static";
import { SourceText, WorkspaceGrid } from "./source-text";
import { useBattle } from "./use-battle";

export function TtsWorkspace({ languages }: { languages: Language[] }) {
  const codes = languages.map((l) => l.code);
  const language = useLanguageChoice(
    codes.includes("ar") ? "ar" : codes[0],
    ["ar", "yo", "sn"].filter((c) => codes.includes(c)),
  );
  // The static build's samples are the English prompts, so the first one is in the page from the start;
  // a server translates samples into the selected language, so it starts blank and loading.
  const prompt = usePromptSource({ blank: !STATIC });
  const [loading, setLoading] = useState(!STATIC);
  const request = useRef(0);
  const battle = useBattle();
  const running = battle.state.status === "running";

  const tooLong = countWords(prompt.text) > MAX_WORDS.tts;

  function run(text = prompt.text, lang = language.value) {
    if (!text.trim() || countWords(text) > MAX_WORDS.tts || running) return;
    battle.start({ task: "tts", text, language: lang });
  }

  /** Show sample i in `lang` (translated on the server); later requests win. */
  function fetchInto(i: number, lang: string, autorun = false) {
    prompt.fill("");
    setLoading(true);
    fetchOnly(i, lang, autorun);
  }

  function fetchOnly(i: number, lang: string, autorun = false) {
    const id = ++request.current;
    fetchSample(i, lang)
      .then((text) => {
        if (id !== request.current) return;
        prompt.fill(text);
        if (autorun) run(text, lang);
        prefetchNextSample(i, lang);
      })
      .catch((error: Error) => id === request.current && toast.error(error.message))
      .finally(() => id === request.current && setLoading(false));
  }

  function goTo(i: number) {
    prompt.load(i);
    fetchInto(i, language.value, true);
  }

  function selectLanguage(code: string) {
    language.select(code);
    if (prompt.source === "samples") fetchInto(prompt.index, code);
  }

  // Initial state is already blank and loading; just fetch the first sample.
  useEffect(() => {
    if (STATIC) prefetchNextSample(0, language.value);
    else fetchOnly(0, language.value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="space-y-3">
      <LanguageBar
        source={{ choice: language, languages, label: "Languages" }}
        onSelectSource={selectLanguage}
        extra={
          <TabSelect
            label="Data"
            value={prompt.source}
            options={DATA_OPTIONS}
            onChange={(v) => {
              request.current++;
              setLoading(false);
              prompt.choose(v);
              if (v === "samples") fetchInto(prompt.index, language.value);
            }}
          />
        }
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
