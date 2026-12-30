"use client";

import type { DomainId } from "@/constants/domains";
import type { DatasetOutput } from "@/data";
import { getLanguage, type Language } from "@/constants/languages";
import type { Evaluations, Task } from "@/constants/services";
import type {
  BattleOutput,
  DatasetsResponse,
  LeaderboardResponse,
  Reveal,
  SampleTextResponse,
  StartedBattle,
  VoteRequest,
} from "./api/types";
import { datasetDetail, datasetClip, datasetModels, datasetOutputs, demoOutputs, datasetTranslation, getPrompt, roundEvaluations, listDatasets, noDatasetOutputs, preloadOutputs } from "./datasets";
import { placeholderOutputs, runDemo } from "./inference/demo";
import type { InferenceRequest } from "./inference/types";
import { leaderboard, parseLeaderboardQuery, revealRatings } from "./leaderboard";
import { MAX_AUDIO_BYTES, MAX_AUDIO_SIZE, MAX_WORDS } from "@/constants/limits";
import { countWords } from "./limits";
import { getModel } from "@/constants/models";
import { readAnswers, slotModelInfo } from "./models";
import type { Vote } from "./store";
import { eligibleModels, inScope, outOfScope, roundSize, shuffle } from "./support";

/**
 * The API for the static GitHub Pages build, which has no server
 * (see src/lib/static.ts). `localFetch` answers the same requests as the
 * routes in src/app/api, with the same JSON (src/lib/api/types.ts), so the
 * page's API client works unchanged: only the transport differs.
 *
 * There are no models here: dataset prompts show the dataset's outputs and
 * anything else gets placeholder outputs. Votes are kept in this browser's
 * localStorage only.
 */

/** Answer an API request in the browser, like `fetch` would from the server. */
export async function localFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const { pathname, searchParams } = new URL(url, "http://local");
  const method = (init.method ?? "GET").toUpperCase();
  const parts = pathname.replace(/^\/api\//, "").split("/").map(decodeURIComponent);
  try {
    if (method === "GET" && parts[0] === "datasets") {
      if (parts.length === 1) return json({ datasets: listDatasets() } satisfies DatasetsResponse);
      if (parts.length === 2) return json(datasetDetail(parts[1]) ?? fail("No such dataset.", 404));
      if (parts.length === 4 && parts[2] === "prompts") return samplePrompt(parts[1], parts[3], searchParams);
    }
    if (method === "POST" && pathname === "/api/battles") return json(await startBattle(await body(init)));
    if (method === "POST" && pathname === "/api/votes") return json(await submitVote((await body(init)) as unknown as VoteRequest));
    if (method === "GET" && pathname === "/api/leaderboard") {
      return json(leaderboard(parseLeaderboardQuery(searchParams)) satisfies LeaderboardResponse);
    }
    return fail("Not found.", 404);
  } catch (err) {
    if (err instanceof Response) return err;
    return json({ error: (err as Error).message || "Something went wrong." }, 400);
  }
}

/**
 * Load a dataset's outputs for these target languages now, so a round in them
 * starts without a download. (A real API keeps the data on the server, so
 * there is nothing to load ahead.)
 */
export function preloadLocalOutputs(datasetId: string, targets: string[]) {
  preloadOutputs(datasetId, targets);
}

// ── Plumbing ────────────────────────────────────────────────────────────────

function json(data: unknown, status = 200) {
  return Response.json(data, { status });
}

/** Stop handling with an error response. */
function fail(message: string, status = 400): never {
  throw json({ error: message }, status);
}

async function body(init: RequestInit): Promise<FormData | Record<string, unknown>> {
  if (init.body instanceof FormData) return init.body;
  try {
    return JSON.parse(String(init.body ?? "null")) ?? {};
  } catch {
    fail("Invalid request.");
  }
}

function language(code: unknown): Language {
  return getLanguage(String(code)) ?? fail(`Unsupported language: ${String(code)}`);
}

function text(value: unknown, maxWords: number) {
  const t = String(value ?? "").trim();
  if (!t) fail("Enter some text.");
  if (countWords(t) > maxWords) fail(`Keep it to ${maxWords} words or fewer.`);
  return t;
}

// ── Datasets ────────────────────────────────────────────────────────────────

/**
 * GET /api/datasets/:id/prompts/:prompt?lang=…[&as=audio]. There is no model
 * to translate the prompt here, so the text stays as written; the audio is the
 * dataset's own recording, or a placeholder clip.
 */
async function samplePrompt(datasetId: string, promptId: string, params: URLSearchParams) {
  const prompt = getPrompt(datasetId, promptId) ?? fail("No such prompt.", 404);
  const lang = language(params.get("lang"));
  // The dataset's own translation when it has one; the English prompt otherwise.
  const text = (await datasetTranslation(datasetId, promptId, lang.code)) ?? prompt.text;
  if (params.get("as") !== "audio") return json({ text } satisfies SampleTextResponse);
  const clip = await datasetClip(datasetId, promptId, lang.code);
  if (clip) return fetch(clip);
  const voice = getModel("mms-tts")!;
  const out = await runDemo(voice, { task: "tts", text, language: lang }, { latency: false });
  if (out.kind !== "audio") fail("Could not load the sample.", 502);
  return new Response(await (await fetch(out.audio)).blob());
}

// ── Rounds ──────────────────────────────────────────────────────────────────

/** Pause before showing dataset outputs, like a real model would take. */
const DATASET_DELAY_MS = 700;

type Round = { task: Task; evaluations: Evaluations; models: string[]; meta: Record<string, string>; input?: string };
/** Open rounds by token. Kept in memory: a reload starts a new round anyway. */
const rounds = new Map<string, Round>();

/** The request body turned into an inference request, as the battles route does. */
async function toRequest(body: FormData | Record<string, unknown>): Promise<InferenceRequest> {
  if (body instanceof FormData) {
    const audio = body.get("audio");
    if (!(audio instanceof Blob) || audio.size === 0) fail("Record or upload some audio.");
    if (audio.size > MAX_AUDIO_BYTES) fail(`Audio must be smaller than ${MAX_AUDIO_SIZE}.`, 413);
    return { task: "asr", language: language(body.get("language")), audio: { bytes: await audio.arrayBuffer(), type: audio.type } };
  }
  if (body.task === "translation") {
    if (body.source === body.target) fail("Choose two different languages.");
    return { task: "translation", text: text(body.text, MAX_WORDS.translation), source: language(body.source), target: language(body.target) };
  }
  if (body.task === "tts") return { task: "tts", text: text(body.text, MAX_WORDS.tts), language: language(body.language) };
  fail("Invalid request.");
}

/** POST /api/battles, with a BattleRequest (JSON) or form data for speech recognition. */
async function startBattle(body: FormData | Record<string, unknown>): Promise<StartedBattle> {
  const req = await toRequest(body);
  const [datasetId, promptId] = body instanceof FormData ? [body.get("dataset"), body.get("prompt")] : [body.dataset, body.prompt];
  const from = typeof datasetId === "string" && typeof promptId === "string" ? { dataset: datasetId, prompt: promptId } : undefined;
  const ctx = req.task === "translation" ? { source: req.source, target: req.target } : { language: req.language };
  if (!inScope(req.task, ctx)) fail(outOfScope(req), 422);
  const pool = shuffle(eligibleModels(req.task, ctx));
  if (!pool.length) fail("No model supports this language selection yet.", 422);

  // A translation of a dataset prompt always shows all of the dataset's outputs, as Model A, B, C, … in order;
  // speech and custom input get two placeholder versions, like a real round (there are no models here).
  // On a dataset prompt, the dataset's own recordings or transcripts are used when it has them.
  let dataset: DatasetOutput[] | null = null;
  if (from && req.task === "translation") {
    dataset = await datasetOutputs(from.dataset, from.prompt, req.source.code, req.target.code);
    if (!dataset) fail(noDatasetOutputs(from.dataset, from.prompt, req.source, req.target), 422);
    req.text = getPrompt(from.dataset, from.prompt)!.text;
  }
  const models = dataset ? datasetModels(dataset, pool) : pool.slice(0, roundSize(pool.length)).map((m) => m.id);
  const stored: BattleOutput[] | null = dataset
    ? dataset.map(({ text }) => ({ kind: "text", text }))
    : from && req.task !== "translation"
      ? await demoOutputs(req.task, from.dataset, from.prompt, req.language.code, models.length)
      : null;
  if (stored) await new Promise((r) => setTimeout(r, DATASET_DELAY_MS));
  const outputs = stored ?? (await placeholderOutputs(req, models.length));
  const evaluations = roundEvaluations(req.task, from?.dataset, models.length);
  const token = crypto.randomUUID();
  rounds.set(token, {
    task: req.task,
    evaluations,
    models,
    meta: req.task === "translation" ? { source: req.source.code, target: req.target.code } : { language: req.language.code },
    input: req.task === "asr" ? undefined : req.text,
  });
  return { token, outputs, evaluations, origin: stored ? "dataset" : "placeholder" };
}

/** POST /api/votes */
async function submitVote({ token, domain, ...sent }: VoteRequest): Promise<Reveal> {
  const round = rounds.get(token) ?? fail("This round has expired. Start a new one.", 410);
  const answers = readAnswers(round.evaluations, round.models.length, sent);
  if (typeof answers === "string") fail(answers);
  const { scores, order, winner } = answers;
  rounds.delete(token); // one vote per round

  saveVotes([
    ...readVotes(),
    {
      id: token,
      task: round.task,
      domain: domain as DomainId,
      ranking: order && order.map((i) => round.models[i]),
      scores: scores ? Object.fromEntries(round.models.map((id, slot) => [id, scores[slot]])) : undefined,
      winner,
      models: round.models,
      meta: round.meta,
      input: round.input,
      createdAt: new Date().toISOString(),
    },
  ]);

  const ratingOf = revealRatings(round.task, domain, round.meta);
  return {
    slots: round.models.map((id, slot) => ({
      model: slotModelInfo(id),
      rank: order && order.indexOf(slot) + 1,
      rating: ratingOf(id),
    })),
  };
}

// ── Votes in localStorage ───────────────────────────────────────────────────

const VOTES_KEY = "elena-ai:votes";

function readVotes(): Vote[] {
  try {
    const raw = localStorage.getItem(VOTES_KEY);
    return raw ? (JSON.parse(raw) as Vote[]) : [];
  } catch {
    return []; // storage blocked, or a damaged entry: start the ledger over rather than break the page
  }
}

function saveVotes(votes: Vote[]) {
  try {
    localStorage.setItem(VOTES_KEY, JSON.stringify(votes));
  } catch {
    fail("Could not save your vote in this browser.", 500);
  }
}
