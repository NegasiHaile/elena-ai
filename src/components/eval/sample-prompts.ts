"use client";

import { useState } from "react";
import { DEFAULT_DOMAIN, type DomainId } from "@/constants/domains";
import { api } from "@/lib/api/client";
import type { DatasetPrompt } from "@/lib/api/types";

export type DataSource = "samples" | "custom";

/** A dataset prompt in a language, as text (`as` omitted) or as a spoken clip for speech recognition. */
export function fetchPrompt(dataset: string, prompt: DatasetPrompt, lang: string): Promise<string>;
export function fetchPrompt(dataset: string, prompt: DatasetPrompt, lang: string, as: "audio"): Promise<File>;
export async function fetchPrompt(dataset: string, prompt: DatasetPrompt, lang: string, as?: "audio"): Promise<string | File> {
  if (!as) return api.promptText(dataset, prompt.id, lang);
  const blob = await api.promptAudio(dataset, prompt.id, lang);
  const type = blob.type || "audio/wav";
  const ext = type.split("/")[1]?.replace("x-", "") || "wav";
  return new File([blob], `${prompt.id}-${lang}.${ext}`, { type });
}

/** Start loading the prompt after `prompt` in the background, so Next is instant. */
export function prefetchNext(dataset: string, prompts: readonly DatasetPrompt[], prompt: DatasetPrompt, lang: string, as?: "audio") {
  const next = prompts[(prompts.indexOf(prompt) + 1) % prompts.length];
  if (next) (as ? fetchPrompt(dataset, next, lang, as) : fetchPrompt(dataset, next, lang)).catch(() => {});
}

/**
 * The input of an eval page: free text (custom) or a prompt from a sample
 * dataset, browsed with Prev / Next. Given `initial` prompts (from the
 * server), it starts on the first one, showing `text` (default: the prompt's
 * own); otherwise on custom input.
 */
export function usePromptSource(initial?: { prompts: readonly DatasetPrompt[]; text?: string }) {
  const first = initial?.prompts[0];
  const [prompts, setPrompts] = useState<readonly DatasetPrompt[]>(initial?.prompts ?? []);
  const [source, setSource] = useState<DataSource>(first ? "samples" : "custom");
  const [index, setIndex] = useState(0);
  const [text, setText] = useState(first ? (initial.text ?? first.text) : "");
  const [domain, setDomain] = useState<DomainId | null>(first?.domain ?? DEFAULT_DOMAIN);

  /** Show prompt i, of the current prompts or of `list` (which become the current ones). */
  function load(i: number, list: readonly DatasetPrompt[] = prompts) {
    const prompt = list[i];
    if (list !== prompts) setPrompts(list);
    setSource("samples");
    setIndex(i);
    setText(prompt.text);
    setDomain(prompt.domain);
    return prompt;
  }

  /** Switch to custom input (cleared), or back to the current prompt. */
  function choose(next: DataSource) {
    if (next === "samples") return load(index);
    setSource("custom");
    setText("");
    setDomain(DEFAULT_DOMAIN);
  }

  /** Typing switches to custom input, keeping the text. */
  function edit(value: string) {
    setText(value);
    if (source === "samples") setSource("custom");
  }

  /** Replace the text of the current prompt (e.g. with its translation) without leaving the samples. */
  function fill(value: string) {
    setText(value);
  }

  return {
    source,
    index,
    total: prompts.length,
    prompts,
    /** The prompt on screen, or undefined on custom input. */
    prompt: source === "samples" ? prompts[index] : undefined,
    /** Whether the samples have been loaded at all. */
    hasPrompts: prompts.length > 0,
    text,
    domain,
    setDomain,
    load,
    choose,
    edit,
    fill,
  };
}
