"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { Language } from "@/lib/languages";
import { AudioInput } from "./audio-input";
import { ActionButton } from "./buttons";
import { EvalPanel } from "./eval-panel";
import { LanguageBar, TabSelect, useLanguageChoice } from "./language-bar";
import { AUDIO_DATA_OPTIONS, fetchSample, usePromptSource } from "./sample-prompts";
import { WorkspaceGrid } from "./source-text";
import { useBattle } from "./use-battle";

export function AsrWorkspace({ languages }: { languages: Language[] }) {
  const codes = languages.map((l) => l.code);
  const language = useLanguageChoice(
    codes.includes("am") ? "am" : codes[0],
    ["am", "sw", "ha"].filter((c) => codes.includes(c)),
  );
  const prompt = usePromptSource({ blank: true });
  const [audio, setAudio] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const request = useRef(0);
  const battle = useBattle();
  const running = battle.state.status === "running";

  function run(file = audio, lang = language.value) {
    if (!file || running) return;
    const form = new FormData();
    form.set("task", "asr");
    form.set("language", lang);
    form.set("audio", file);
    battle.start(form);
  }

  /** Fetch the spoken sample i in `lang`; later requests win over earlier ones. */
  function fetchInto(i: number, lang: string, autorun = false) {
    setAudio(null);
    prompt.fill("");
    setLoading(true);
    fetchOnly(i, lang, autorun);
  }

  function fetchOnly(i: number, lang: string, autorun = false) {
    const id = ++request.current;
    fetchSample(i, lang, "audio")
      .then(({ file, text }) => {
        if (id !== request.current) return;
        setAudio(file);
        prompt.fill(text);
        if (autorun) run(file, lang);
      })
      .catch((error: Error) => id === request.current && toast.error(error.message))
      .finally(() => id === request.current && setLoading(false));
  }

  function loadSample(i: number, autorun: boolean) {
    prompt.load(i);
    fetchInto(i, language.value, autorun);
  }

  function selectLanguage(code: string) {
    language.select(code);
    if (prompt.source === "samples") fetchInto(prompt.index, code);
  }

  // The first sample is ready on arrival, like the text pages; it runs on demand.
  useEffect(() => {
    fetchOnly(0, language.value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Recording, upload or clear: leave sample mode. */
  function takeAudio(file: File | null) {
    request.current++;
    setLoading(false);
    if (prompt.source === "samples") prompt.choose("custom");
    setAudio(file);
  }

  const samples = prompt.source === "samples";

  return (
    <div className="space-y-3">
      <LanguageBar
        source={{ choice: language, languages, label: "Spoken languages" }}
        onSelectSource={selectLanguage}
        extra={
          <TabSelect
            label="Data"
            value={prompt.source}
            options={AUDIO_DATA_OPTIONS}
            onChange={(v) => (v === "samples" ? loadSample(prompt.index, false) : takeAudio(null))}
          />
        }
      />
      <WorkspaceGrid
        left={
          <AudioInput
            value={audio}
            onChange={takeAudio}
            disabled={running}
            loading={loading}
            caption={samples && prompt.text ? `“${prompt.text}”` : undefined}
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
            allowReference
            emptyText="Transcript"
            pager={
              samples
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
