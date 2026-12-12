import type { ModelSpec } from "../models";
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

/** Deterministically perturb a sentence so each model's placeholder differs. */
function perturb(text: string, seed: number) {
  const rand = rng(seed);
  const words = text.split(/\s+/).filter(Boolean);
  for (let i = 0; i < words.length - 1; i++) {
    if (rand() < 0.12) [words[i], words[i + 1]] = [words[i + 1], words[i]];
  }
  return words.filter(() => rand() > 0.08).join(" ") || text;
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
export async function runDemo(model: ModelSpec, req: InferenceRequest, { latency = true } = {}): Promise<BattleOutput> {
  const seed = hash(model.id);
  if (latency) await new Promise((r) => setTimeout(r, 300 + (seed % 700)));
  switch (req.task) {
    case "translation":
      return { kind: "text", text: perturb(req.text, seed) };
    case "asr":
      return {
        kind: "text",
        text: perturb(
          `Placeholder transcript for a ${Math.max(1, Math.round(req.audio.bytes.byteLength / 16000))} second clip in ${req.language.name}.`,
          seed,
        ),
      };
    case "tts":
      return { kind: "audio", audio: toneWav(req.text, seed) };
  }
}

/**
 * Three ways to garble a text, one per placeholder version, so the versions in
 * a round clearly differ: reordered words, dropped words, and a cut-off text.
 * They are scrambled copies of the input, not translations, and each starts
 * with "[Placeholder]" so the text itself says so.
 */
const VERSIONS: ((text: string, rand: () => number) => string)[] = [
  // Version 1: neighbouring words swapped now and then.
  (text, rand) => {
    const words = text.split(/\s+/).filter(Boolean);
    for (let i = 0; i < words.length - 1; i++) if (rand() < 0.18) [words[i], words[i + 1]] = [words[i + 1], words[i]];
    return words.join(" ");
  },
  // Version 2: about a fifth of the words left out.
  (text, rand) => {
    const words = text.split(/\s+/).filter(Boolean);
    const kept = words.filter((_, i) => i === 0 || rand() > 0.2);
    return kept.join(" ");
  },
  // Version 3: stops about two thirds of the way through.
  (text) => {
    const words = text.split(/\s+/).filter(Boolean);
    return words.length > 3 ? `${words.slice(0, Math.ceil(words.length * 0.65)).join(" ")} …` : `${words.join(" ")} …`;
  },
];

/**
 * Placeholder outputs for a whole round when no models are connected: up to
 * three versions, each made differently (see VERSIONS), so the round has
 * something to rank. `latency` pauses like real models would. The page shows
 * them like any other output; the text itself marks them as placeholders.
 */
export async function placeholderOutputs(req: InferenceRequest, count: number, { latency = true } = {}): Promise<BattleOutput[]> {
  const seed = hash(req.task === "asr" ? String(req.audio.bytes.byteLength) : req.text);
  if (latency) await new Promise((r) => setTimeout(r, 500 + (seed % 600)));
  return Array.from({ length: count }, (_, i): BattleOutput => {
    const rand = rng(seed + i * 7919);
    const version = VERSIONS[i % VERSIONS.length];
    switch (req.task) {
      case "translation":
        // The output says itself that it is a placeholder; the page shows it like any other output.
        return { kind: "text", text: `[Placeholder] ${version(req.text, rand) || req.text}` };
      case "asr":
        return {
          kind: "text",
          text: version(
            `Placeholder transcript of a ${Math.max(1, Math.round(req.audio.bytes.byteLength / 16000))} second clip in ${req.language.name}.`,
            rand,
          ),
        };
      case "tts":
        return { kind: "audio", audio: toneWav(req.text, seed + i * 7919) };
    }
  });
}
