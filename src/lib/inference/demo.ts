import type { Model } from "@/constants/models";
import type { BattleOutput, InferenceRequest } from "./types";

/**
 * Placeholder outputs used when no inference backend is configured.
 * They only exist so the full flow (battle → rank → reveal → leaderboard)
 * can be exercised locally. Demo votes are stored separately and never
 * mix with real results. Runs on the server and, in the static GitHub Pages
 * build, in the browser, so it uses no Node-only APIs.
 */

function hash(input: string) {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) h = Math.imul(h ^ input.charCodeAt(i), 16777619);
  return h >>> 0;
}

function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * What a placeholder stands in for, in one of three wordings (one per version
 * in a round, so they differ), e.g. "Placeholder translation of a 12 word text
 * from English into Amharic:" followed by the input text on its own paragraph,
 * or "Placeholder transcript of a 25 second clip in Amharic."
 */
function describe(req: Exclude<InferenceRequest, { task: "tts" }>, version: number) {
  if (req.task === "translation") {
    const words = req.text.split(/\s+/).filter(Boolean).length;
    const [from, into] = [req.source.name, req.target.name];
    const label = [
      `Placeholder translation of a ${words} word text from ${from} into ${into}:`,
      `Placeholder ${into} translation of a ${words} word ${from} text:`,
      `Placeholder output: ${words} ${words === 1 ? "word" : "words"} of ${from} translated into ${into}:`,
    ][version % 3];
    // The input next to the placeholder, so the output reads against what was sent.
    return `${label}\n\n${req.text.trim()}`;
  }
  const seconds = Math.max(1, Math.round(req.audio.bytes.byteLength / 16000));
  const language = req.language.name;
  return [
    `Placeholder transcript of a ${seconds} second clip in ${language}.`,
    `Placeholder ${language} transcript of a ${seconds} second clip.`,
    `Placeholder output: ${seconds} ${seconds === 1 ? "second" : "seconds"} of ${language} speech transcribed.`,
  ][version % 3];
}

function toneWav(text: string, seed: number) {
  // Speech-like placeholder: voiced syllable bursts of varying length and
  // loudness, a little breath noise, and short pauses between words.
  const sampleRate = 16000;
  const rand = rng(seed ^ hash(text));
  const words = text.split(/\s+/).filter(Boolean).slice(0, 40);
  const syllables = words.map((w) => Math.max(1, Math.round(w.replace(/[^a-z]/gi, "").length / 3)));
  const estimate = syllables.reduce((s, n) => s + n * 0.2 + 0.12, 0.4);
  const raw = new Int16Array(Math.ceil(estimate * sampleRate));
  const base = 110 + (seed % 90); // voice pitch per model
  let offset = Math.floor(0.1 * sampleRate);

  syllables.forEach((count) => {
    for (let s = 0; s < count; s++) {
      const len = Math.floor((0.09 + rand() * 0.1) * sampleRate);
      const loud = 0.25 + rand() * 0.6;
      const pitch = base * (0.85 + rand() * 0.3);
      for (let i = 0; i < len && offset + i < raw.length; i++) {
        const t = i / sampleRate;
        const env = Math.sin((Math.PI * i) / len) ** 1.5;
        const voiced =
          Math.sin(2 * Math.PI * pitch * t) + 0.5 * Math.sin(4 * Math.PI * pitch * t) + 0.25 * Math.sin(6 * Math.PI * pitch * t);
        const noise = (rand() * 2 - 1) * 0.15;
        raw[offset + i] = Math.round(32767 * 0.32 * loud * env * (voiced / 1.75 + noise));
      }
      offset += len + Math.floor(rand() * 0.02 * sampleRate);
    }
    offset += Math.floor((0.05 + rand() * 0.1) * sampleRate);
  });
  const data = raw.slice(0, Math.min(raw.length, offset + Math.floor(0.1 * sampleRate)));

  const bytes = new Uint8Array(44 + data.length * 2);
  const view = new DataView(bytes.buffer);
  const text4 = (at: number, value: string) => [...value].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  text4(0, "RIFF");
  view.setUint32(4, 36 + data.length * 2, true);
  text4(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text4(36, "data");
  view.setUint32(40, data.length * 2, true);
  data.forEach((v, i) => view.setInt16(44 + i * 2, v, true));
  return `data:audio/wav;base64,${base64(bytes)}`;
}

function base64(bytes: Uint8Array) {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

/**
 * `latency`: pause like a real model would (0.3–1 s) so rounds feel realistic.
 * Built-in samples pass false: preparing them should be instant.
 */
export async function runDemo(model: Model, req: InferenceRequest, { latency = true } = {}): Promise<BattleOutput> {
  const seed = hash(model.id);
  if (latency) await new Promise((r) => setTimeout(r, 300 + (seed % 700)));
  switch (req.task) {
    case "translation":
    case "asr":
      return { kind: "text", text: describe(req, seed) };
    case "tts":
      return { kind: "audio", audio: toneWav(req.text, seed) };
  }
}

/**
 * Placeholder outputs for a whole round when no models are connected: one
 * version per slot, each worded differently (see describe), so the round has
 * something to rank. `latency` pauses like real models would. The page shows
 * them like any other output; each text says it is a placeholder and what for
 * (see describe).
 */
export async function placeholderOutputs(req: InferenceRequest, count: number, { latency = true } = {}): Promise<BattleOutput[]> {
  const seed = hash(req.task === "asr" ? String(req.audio.bytes.byteLength) : req.text);
  if (latency) await new Promise((r) => setTimeout(r, 500 + (seed % 600)));
  return Array.from({ length: count }, (_, i): BattleOutput => {
    switch (req.task) {
      case "translation":
      case "asr":
        // The output says itself what it stands in for; the page shows it like any other output.
        return { kind: "text", text: describe(req, i) };
      case "tts":
        return { kind: "audio", audio: toneWav(req.text, seed + i * 7919) };
    }
  });
}
