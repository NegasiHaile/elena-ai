import "server-only";
import type { ModelSpec } from "../models";
import type { BattleOutput, InferenceRequest } from "./types";

/**
 * Placeholder outputs used when no inference backend is configured.
 * They only exist so the full flow (battle → rank → reveal → leaderboard)
 * can be exercised locally. Demo votes are stored separately and never
 * mix with real results.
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

  const buffer = Buffer.alloc(44 + data.length * 2);
  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + data.length * 2, 4);
  buffer.write("WAVEfmt ", 8);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(data.length * 2, 40);
  Buffer.from(data.buffer).copy(buffer, 44);
  return `data:audio/wav;base64,${buffer.toString("base64")}`;
}

export async function runDemo(model: ModelSpec, req: InferenceRequest): Promise<BattleOutput> {
  const seed = hash(model.id);
  await new Promise((r) => setTimeout(r, 300 + (seed % 700)));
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
