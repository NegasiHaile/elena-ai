"use client";

import { useState } from "react";
import { DEFAULT_DOMAIN, type DomainId } from "@/constants/domains";
import { SAMPLE_PROMPTS } from "@/constants/sample-prompts";
import { localSampleAudio, localSampleText } from "@/lib/local-arena";
import { STATIC } from "@/lib/static";

export type DataSource = "samples" | "custom";

export const DATA_OPTIONS: { value: DataSource; label: string }[] = [
  { value: "samples", label: "Sample prompts" },
  { value: "custom", label: "Custom text" },
];

/** Fetch sample i in a language: its text, or (as="audio") the spoken clip as a File plus its script. */
export async function fetchSample(i: number, lang: string): Promise<string>;
export async function fetchSample(i: number, lang: string, as: "audio"): Promise<File>;
export async function fetchSample(i: number, lang: string, as?: "audio") {
  if (STATIC) {
    if (!as) return localSampleText(i);
    return new File([await localSampleAudio(i, lang)], `sample-${String(i + 1).padStart(2, "0")}-${lang}.wav`, { type: "audio/wav" });
  }
  const res = await fetch(`/api/samples/${i}?lang=${encodeURIComponent(lang)}${as ? "&as=audio" : ""}`);
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? "Could not load the sample.");
  }
  if (!as) return ((await res.json()) as { text: string }).text;

  const blob = await res.blob();
  const type = blob.type || "audio/wav";
  const ext = type.split("/")[1]?.replace("x-", "") || "wav";
  return new File([blob], `sample-${String(i + 1).padStart(2, "0")}-${lang}.${ext}`, { type });
}

export const AUDIO_DATA_OPTIONS: { value: DataSource; label: string }[] = [
  { value: "samples", label: "Sample audio" },
  { value: "custom", label: "Your audio" },
];

/** Text input that can browse the built-in prompt set or hold free text. */
export function usePromptSource({ blank = false }: { blank?: boolean } = {}) {
  const [source, setSource] = useState<DataSource>("samples");
  const [index, setIndex] = useState(0);
  // `blank`: the page fills the sample text itself (e.g. translated), so start empty.
  const [text, setText] = useState(blank ? "" : SAMPLE_PROMPTS[0].text);
  const [domain, setDomain] = useState<DomainId | null>(SAMPLE_PROMPTS[0].domain);

  function load(i: number) {
    const prompt = SAMPLE_PROMPTS[i];
    setSource("samples");
    setIndex(i);
    setText(prompt.text);
    setDomain(prompt.domain);
    return prompt;
  }

  function choose(next: DataSource) {
    if (next === "samples") return load(index);
    setSource("custom");
    setText("");
    setDomain(DEFAULT_DOMAIN);
  }

  function edit(value: string) {
    setText(value);
    if (source === "samples") setSource("custom");
  }

  /** Replace the text of the current sample (e.g. with its translation) without leaving sample mode. */
  function fill(value: string) {
    setText(value);
  }

  return { source, index, total: SAMPLE_PROMPTS.length, text, domain, setDomain, load, choose, edit, fill };
}
