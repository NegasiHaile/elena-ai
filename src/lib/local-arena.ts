"use client";

import type { DomainId } from "@/constants/domains";
import { getLanguage, type Language } from "@/constants/languages";
import { SAMPLE_PROMPTS } from "@/constants/sample-prompts";
import type { Task } from "@/constants/services";
import type { Reveal } from "./battle";
import { runDemo } from "./inference/demo";
import type { BattleOutput, InferenceRequest } from "./inference/types";
import { countWords, MAX_WORDS } from "./limits";
import { getModel, toModelInfo } from "./models";
import { computeLeaderboard } from "./ratings";
import type { Vote } from "./store";
import { showcaseFor } from "./showcase";
import { eligibleModels, inScope, outOfScope, roundSize, shuffle } from "./support";

/**
 * The arena for the static GitHub Pages build (see src/lib/static.ts): the same
 * round and vote rules as src/lib/battle.ts, run in the browser with placeholder
 * outputs. Votes are saved in this browser's localStorage only.
 */

const VOTES_KEY = "elena-ai:votes";

type Round = { task: Task; models: string[]; meta: Record<string, string>; input?: string };
/** Open rounds by id. Kept in memory: a reload starts a new round anyway. */
const rounds = new Map<string, Round>();

function language(code: unknown): Language {
  const lang = getLanguage(String(code));
  if (!lang) throw new Error(`Unsupported language: ${String(code)}`);
  return lang;
}

function text(value: unknown, maxWords: number) {
  const t = String(value ?? "").trim();
  if (!t) throw new Error("Enter some text.");
  if (countWords(t) > maxWords) throw new Error(`Keep it to ${maxWords} words or fewer.`);
  return t;
}

/** The same request body the page would send to /api/battles, turned into an inference request. */
async function toRequest(body: FormData | Record<string, unknown>): Promise<InferenceRequest> {
  if (body instanceof FormData) {
    const audio = body.get("audio");
    if (!(audio instanceof Blob) || audio.size === 0) throw new Error("Record or upload some audio.");
    return { task: "asr", language: language(body.get("language")), audio: { bytes: await audio.arrayBuffer(), type: audio.type } };
  }
  if (body.task === "translation") {
    if (body.source === body.target) throw new Error("Choose two different languages.");
    return { task: "translation", text: text(body.text, MAX_WORDS.translation), source: language(body.source), target: language(body.target) };
  }
  if (body.task === "tts") return { task: "tts", text: text(body.text, MAX_WORDS.tts), language: language(body.language) };
  throw new Error("Invalid request.");
}

export async function startLocalBattle(body: FormData | Record<string, unknown>): Promise<{ token: string; outputs: BattleOutput[] }> {
  const req = await toRequest(body);
  const ctx = req.task === "translation" ? { source: req.source, target: req.target } : { language: req.language };
  if (!inScope(req.task, ctx)) throw new Error(outOfScope(req));
  const pool = shuffle(eligibleModels(req.task, ctx));
  if (!pool.length) throw new Error("No model supports this language selection yet.");

  // A built-in sample with hand-picked outputs shows those, as Model A, B, C in order.
  const showcase = showcaseFor(req);
  const picked = pool.slice(0, showcase ? showcase.length : roundSize(pool.length).size);
  const outputs: BattleOutput[] = showcase
    ? await new Promise((r) => setTimeout(() => r(showcase.slice(0, picked.length).map((text) => ({ kind: "text", text }))), 700))
    : await Promise.all(picked.map((m) => runDemo(m, req)));
  const id = crypto.randomUUID();
  rounds.set(id, {
    task: req.task,
    models: picked.map((m) => m.id),
    meta: req.task === "translation" ? { source: req.source.code, target: req.target.code } : { language: req.language.code },
    input: req.task === "asr" ? undefined : req.text,
  });
  return { token: id, outputs };
}

export async function submitLocalVote({
  token,
  ranking,
  scores,
  domain,
}: {
  token: string;
  ranking: number[];
  scores: number[];
  domain: DomainId;
}): Promise<Reveal> {
  const round = rounds.get(token);
  if (!round) throw new Error("This round has expired. Start a new one.");
  const n = round.models.length;
  if (ranking.length !== n || scores.length !== n || new Set(ranking).size !== n) throw new Error("Rank every output exactly once.");
  rounds.delete(token); // one vote per round

  saveVotes([
    ...readLocalVotes(),
    {
      id: token,
      task: round.task,
      domain,
      ranking: ranking.map((i) => round.models[i]),
      scores: Object.fromEntries(round.models.map((id, slot) => [id, scores[slot]])),
      meta: round.meta,
      input: round.input,
      createdAt: new Date().toISOString(),
    },
  ]);

  const board = computeLeaderboard(round.task, domain, readLocalVotes());
  return {
    slots: round.models.map((id, slot) => ({
      model: toModelInfo(getModel(id)!),
      rank: ranking.indexOf(slot) + 1,
      rating: board.find((r) => r.model.id === id)?.rating ?? 0,
    })),
  };
}

// ── Votes in localStorage, readable with useSyncExternalStore ───────────────

const NO_VOTES: Vote[] = [];
let cache: { raw: string | null; votes: Vote[] } = { raw: null, votes: NO_VOTES };
const listeners = new Set<() => void>();

export function readLocalVotes(): Vote[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(VOTES_KEY);
  } catch {
    return NO_VOTES; // storage blocked
  }
  if (raw !== cache.raw) {
    let votes = NO_VOTES;
    try {
      votes = raw ? (JSON.parse(raw) as Vote[]) : NO_VOTES;
    } catch {
      // a damaged entry starts the ledger over rather than breaking the page
    }
    cache = { raw, votes };
  }
  return cache.votes;
}

function saveVotes(votes: Vote[]) {
  try {
    localStorage.setItem(VOTES_KEY, JSON.stringify(votes));
  } catch {
    throw new Error("Could not save your vote in this browser.");
  }
  listeners.forEach((l) => l());
}

export function subscribeLocalVotes(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => e.key === VOTES_KEY && listener();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export const noLocalVotes = () => NO_VOTES;

// ── Samples ─────────────────────────────────────────────────────────────────

/**
 * A built-in sample in the static build. There is no model to translate it, so
 * the text stays in English; the audio is a placeholder clip of that text.
 */
export async function localSampleText(i: number): Promise<string> {
  const prompt = SAMPLE_PROMPTS[i];
  if (!prompt) throw new Error("No such sample.");
  return prompt.text;
}

export async function localSampleAudio(i: number, lang: string): Promise<Blob> {
  const voice = getModel("mms-tts")!;
  const out = await runDemo(voice, { task: "tts", text: await localSampleText(i), language: language(lang) }, { latency: false });
  if (out.kind !== "audio") throw new Error("Could not load the sample.");
  return (await fetch(out.audio)).blob();
}
