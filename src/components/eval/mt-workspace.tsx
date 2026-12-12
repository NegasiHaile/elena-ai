"use client";

import { getLanguage, languagesFor } from "@/constants/languages";
import { countWords, MAX_WORDS } from "@/lib/limits";
import { ActionButton } from "./buttons";
import { EvalPanel } from "./eval-panel";
import { LanguageBar, TabSelect, useLanguageChoice } from "./language-bar";
import { DATA_OPTIONS, usePromptSource } from "./sample-prompts";
import { SourceText, WorkspaceGrid } from "./source-text";
import { useBattle } from "./use-battle";

const FALLBACK = "am";
/** Languages switched on for translation in src/constants/languages.ts. */
const MT_LANGUAGES = languagesFor("mt");
const isBridge = (code: string) => !!getLanguage(code)?.bridge;

export function MtWorkspace() {
  // Default tabs on each side; the first argument is the one selected.
  const source = useLanguageChoice("en", ["en", "sw", "ha"]);
  const target = useLanguageChoice("ti", ["ti", "ar", "zu"]);
  const prompt = usePromptSource();
  const battle = useBattle();
  const running = battle.state.status === "running";

  const tooLong = countWords(prompt.text) > MAX_WORDS.translation;

  function run(text = prompt.text, from = source.value, to = target.value) {
    if (!text.trim() || countWords(text) > MAX_WORDS.translation || from === to || running) return;
    battle.start({ task: "translation", text, source: from, target: to });
  }

  // Picking the language already on the other side swaps them, as in Google Translate.
  // Two high-resource languages are out of scope, so the other side falls back to an African one.
  function selectSource(code: string) {
    if (code === target.value) target.select(source.value);
    else if (isBridge(code) && isBridge(target.value)) target.select(FALLBACK);
    source.select(code);
  }
  function selectTarget(code: string) {
    if (code === source.value) source.select(target.value);
    else if (isBridge(code) && isBridge(source.value)) source.select(FALLBACK);
    target.select(code);
  }
  function swap() {
    const from = source.value;
    source.select(target.value);
    target.select(from);
  }

  /** Load a sample (always English) and translate it straight away. */
  function goTo(i: number) {
    const { text } = prompt.load(i);
    const to = isBridge(target.value) ? FALLBACK : target.value;
    source.select("en");
    target.select(to);
    run(text, "en", to);
  }

  return (
    <div className="space-y-3">
      <LanguageBar
        source={{ choice: source, languages: MT_LANGUAGES, label: "Source languages" }}
        target={{ choice: target, languages: MT_LANGUAGES, label: "Target languages" }}
        onSelectSource={selectSource}
        onSelectTarget={selectTarget}
        onSwap={swap}
        extra={
          <TabSelect
            label="Data"
            value={prompt.source}
            options={DATA_OPTIONS}
            onChange={(v) => {
              prompt.choose(v);
              if (v === "samples") selectSource("en");
            }}
          />
        }
      />
      <WorkspaceGrid
        left={
          <SourceText
            value={prompt.text}
            onChange={prompt.edit}
            onSubmit={() => run()}
            disabled={running}
            dir={getLanguage(source.value)?.rtl ? "rtl" : "ltr"}
            placeholder="Enter text"
            maxWords={MAX_WORDS.translation}
            action={
              <ActionButton onClick={() => run()} disabled={!prompt.text.trim() || tooLong || source.value === target.value || running}>
                {running ? "Translating…" : "Translate"}
              </ActionButton>
            }
          />
        }
        right={
          <EvalPanel
            task="translation"
            battle={battle}
            domain={prompt.domain}
            onDomainChange={prompt.setDomain}
            emptyText="Translation"
            outputDir={getLanguage(target.value)?.rtl ? "rtl" : "ltr"}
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
