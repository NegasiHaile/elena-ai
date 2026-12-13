"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { getLanguage, languagesFor } from "@/constants/languages";
import { api, prefetchDatasetOutputs } from "@/lib/api/client";
import type { DatasetDetail } from "@/lib/api/types";
import { MAX_WORDS } from "@/constants/limits";
import { countWords } from "@/lib/limits";
import { ActionButton } from "./buttons";
import { useSampleDatasets } from "./datasets";
import { EvalPanel } from "./eval-panel";
import { LanguageBar, TabSelect, useLanguageChoice } from "./language-bar";
import { usePromptSource } from "./sample-prompts";
import { SourceText, WorkspaceGrid } from "./source-text";
import { useBattle } from "./use-battle";

const FALLBACK = "am";
/** Preferred target when switching to a dataset from a direction it has no outputs for. */
const DATASET_TARGET = "ti";
const CUSTOM = "custom";
/** Languages switched on for translation in src/constants/languages.ts. */
const MT_LANGUAGES = languagesFor("mt");
const isBridge = (code: string) => !!getLanguage(code)?.bridge;

/** A target the dataset has outputs for, keeping `current` when it can. */
function datasetTarget(dataset: { targets: string[] }, current: string) {
  if (dataset.targets.includes(current)) return current;
  return dataset.targets.includes(DATASET_TARGET) ? DATASET_TARGET : dataset.targets[0];
}

/**
 * Translation: custom text, or prompts from a sample dataset. The page opens
 * on custom text; the datasets come from the API (GET /api/datasets), are
 * listed by name in the Data dropdown, and the first one's first prompt is
 * shown as soon as it arrives, unless the person has already started typing.
 */
export function MtWorkspace() {
  const [dataset, setDataset] = useState<DatasetDetail | null>(null);
  // Default tabs on each side; the first argument is the one selected.
  const source = useLanguageChoice("en", ["en", "sw", "ha"]);
  const target = useLanguageChoice("ti", ["ti", "ar", "zu"]);
  const prompt = usePromptSource();
  const battle = useBattle();
  const running = battle.state.status === "running";
  const usingDataset = prompt.source === "samples" && !!dataset;

  // When the samples arrive, show the first prompt, unless the person is already on their own text.
  const samples = useSampleDatasets(({ first }) => {
    setDataset(first);
    if (!prompt.text && battle.state.status === "idle") open(first, 0);
  });

  // Load the outputs for the direction in use only (dataset + target), so the round starts without a download.
  const preload = usingDataset && dataset.source === source.value && dataset.targets.includes(target.value) ? `${dataset.id}:${target.value}` : "";
  useEffect(() => {
    if (!preload) return;
    const [id, to] = preload.split(":");
    prefetchDatasetOutputs(id, [to]);
  }, [preload]);

  /** Show prompt i of a dataset, with the dataset's source language and a target it covers. */
  function open(next: DatasetDetail, i: number) {
    const shown = prompt.load(i, next.prompts);
    const to = datasetTarget(next, target.value);
    source.select(next.source);
    target.select(to);
    return { shown, to };
  }

  /** Whether the dataset in use has outputs in this direction. */
  const covered = (from: string, to: string) => !!dataset && dataset.source === from && dataset.targets.includes(to);

  const tooLong = countWords(prompt.text) > MAX_WORDS.translation;

  /**
   * Start a round. On a dataset prompt the API answers with the dataset's
   * outputs; custom text goes to the models (or placeholders when none are connected).
   */
  function run(text = prompt.text, from = source.value, to = target.value, { fresh = false, promptId = prompt.prompt?.id } = {}) {
    if (!text.trim() || countWords(text) > MAX_WORDS.translation || from === to || running) return;
    const ref = usingDataset && promptId ? { dataset: dataset.id, prompt: promptId } : {};
    battle.start({ task: "translation", text, source: from, target: to, ...ref }, { fresh });
  }

  /**
   * Switch languages, on either side. If the dataset has no outputs in the
   * new direction, switch to custom text. A round on screen starts over: a
   * dataset prompt is translated again straight away; custom text waits for
   * Translate, so a slip of the tab doesn't call the models.
   */
  function setLanguages(from: string, to: string) {
    source.select(from);
    target.select(to);
    if (usingDataset && !covered(from, to)) {
      prompt.choose("custom");
      battle.reset();
      return;
    }
    if (battle.state.status === "idle" || running) return;
    if (usingDataset) run(prompt.text, from, to, { fresh: true });
    else battle.reset();
  }

  // Picking the language already on the other side swaps them, as in Google Translate.
  // Two high-resource languages are out of scope, so the other side falls back to an African one.
  function selectSource(code: string) {
    if (code === source.value) return;
    if (code === target.value) setLanguages(code, source.value);
    else setLanguages(code, isBridge(code) && isBridge(target.value) ? FALLBACK : target.value);
  }
  function selectTarget(code: string) {
    if (code === target.value) return;
    if (code === source.value) setLanguages(target.value, code);
    else setLanguages(isBridge(code) && isBridge(source.value) ? FALLBACK : source.value, code);
  }
  function swap() {
    setLanguages(target.value, source.value);
  }

  /** Show prompt i of the dataset and translate it straight away. */
  function goTo(i: number) {
    if (!dataset) return;
    const { shown, to } = open(dataset, i);
    run(shown.text, dataset.source, to, { promptId: shown.id });
  }

  /** The Data dropdown: a dataset (fetched from the API if it isn't the one in use) or custom text. */
  async function chooseData(value: string) {
    if (value === (usingDataset ? dataset.id : CUSTOM)) return;
    battle.reset();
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
    open(next!, next === dataset && prompt.hasPrompts ? prompt.index : 0);
  }

  const options = [...(samples?.list ?? []).map((d) => ({ value: d.id, label: d.name })), { value: CUSTOM, label: "Custom text" }];

  return (
    <div className="space-y-3">
      <LanguageBar
        source={{ choice: source, languages: MT_LANGUAGES, label: "Source languages" }}
        target={{ choice: target, languages: MT_LANGUAGES, label: "Target languages" }}
        onSelectSource={selectSource}
        onSelectTarget={selectTarget}
        onSwap={swap}
        extra={<TabSelect label="Data" value={usingDataset ? dataset.id : CUSTOM} options={options} onChange={chooseData} />}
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
              usingDataset
                ? { index: prompt.index, total: prompt.total, onPrev: () => goTo(prompt.index - 1), onNext: () => goTo(prompt.index + 1) }
                : undefined
            }
          />
        }
      />
    </div>
  );
}
