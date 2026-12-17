"use client";

import type { DomainId } from "@/constants/domains";
import { getLanguage, type Language } from "@/constants/languages";
import type { Task } from "@/constants/services";
import type {
  BattleOutput,
  DatasetsResponse,
  LeaderboardResponse,
  Reveal,
  SampleTextResponse,
  StartedBattle,
  VoteRequest,
} from "./api/types";
import { datasetDetail, datasetOutputs, datasetTranslation, getPrompt, listDatasets, noDatasetOutputs, preloadOutputs } from "./datasets";
import { placeholderOutputs, runDemo } from "./inference/demo";
import type { InferenceRequest } from "./inference/types";
import { leaderboard, parseLeaderboardQuery, revealRatings } from "./leaderboard";
import { MAX_AUDIO_BYTES, MAX_AUDIO_SIZE, MAX_WORDS } from "@/constants/limits";
import { countWords } from "./limits";
import { getModel, toModelInfo } from "./models";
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
 * to translate the prompt here, so the text stays as written; the audio is a
 * placeholder clip of it.
 */
async function samplePrompt(datasetId: string, promptId: string, params: URLSearchParams) {
  const prompt = getPrompt(datasetId, promptId) ?? fail("No such prompt.", 404);
  const lang = language(params.get("lang"));
  // The dataset's own translation when it has one; the English prompt otherwise.
  const text = (await datasetTranslation(datasetId, promptId, lang.code)) ?? prompt.text;
  if (params.get("as") !== "audio") return json({ text } satisfies SampleTextResponse);
  const voice = getModel("mms-tts")!;
  const out = await runDemo(voice, { task: "tts", text, language: lang }, { latency: false });
  if (out.kind !== "audio") fail("Could not load the sample.", 502);
  return new Response(await (await fetch(out.audio)).blob());
}

// ── Rounds ──────────────────────────────────────────────────────────────────

/** Pause before showing dataset outputs, like a real model would take. */
const DATASET_DELAY_MS = 700;

type Round = { task: Task; models: string[]; meta: Record<string, string>; input?: string };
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
  const from =
    !(body instanceof FormData) && typeof body.dataset === "string" && typeof body.prompt === "string"
      ? { dataset: body.dataset, prompt: body.prompt }
      : undefined;
  const ctx = req.task === "translation" ? { source: req.source, target: req.target } : { language: req.language };
  if (!inScope(req.task, ctx)) fail(outOfScope(req), 422);
  const pool = shuffle(eligibleModels(req.task, ctx));
  if (!pool.length) fail("No model supports this language selection yet.", 422);

  // A dataset prompt always shows the dataset's outputs, as Model A, B, C in order;
  // custom input gets two or three placeholder versions, at random like a real round (there are no models here).
  let dataset: string[] | null = null;
  if (from) {
    if (req.task !== "translation") fail("Sample datasets are only available for translation.");
    dataset = await datasetOutputs(from.dataset, from.prompt, req.source.code, req.target.code);
    if (!dataset) fail(noDatasetOutputs(from.dataset, from.prompt, req.source, req.target), 422);
    req.text = getPrompt(from.dataset, from.prompt)!.text;
  }
  const picked = pool.slice(0, dataset ? dataset.length : roundSize(pool.length).size);
  const outputs: BattleOutput[] = dataset
    ? await new Promise((r) => setTimeout(() => r(dataset.slice(0, picked.length).map((text) => ({ kind: "text", text }))), DATASET_DELAY_MS))
    : await placeholderOutputs(req, picked.length);
  const token = crypto.randomUUID();
  rounds.set(token, {
    task: req.task,
    models: picked.map((m) => m.id),
    meta: req.task === "translation" ? { source: req.source.code, target: req.target.code } : { language: req.language.code },
    input: req.task === "asr" ? undefined : req.text,
  });
  return { token, outputs, origin: dataset ? "dataset" : "placeholder" };
}

/** POST /api/votes */
async function submitVote({ token, ranking, scores, domain }: VoteRequest): Promise<Reveal> {
  const round = rounds.get(token) ?? fail("This round has expired. Start a new one.", 410);
  const n = round.models.length;
  if (ranking?.length !== n || scores?.length !== n || new Set(ranking).size !== n) fail("Rank every output exactly once.");
  rounds.delete(token); // one vote per round

  saveVotes([
    ...readVotes(),
    {
      id: token,
      task: round.task,
      domain: domain as DomainId,
      ranking: ranking.map((i) => round.models[i]),
      scores: Object.fromEntries(round.models.map((id, slot) => [id, scores[slot]])),
      meta: round.meta,
      input: round.input,
      createdAt: new Date().toISOString(),
    },
  ]);

  const ratingOf = revealRatings(round.task, domain, round.meta);
  return {
    slots: round.models.map((id, slot) => ({
      model: toModelInfo(getModel(id)!),
      rank: ranking.indexOf(slot) + 1,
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
