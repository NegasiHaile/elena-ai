import { STATIC } from "@/lib/static";
import type {
  BattleRequest,
  DatasetDetail,
  DatasetsResponse,
  DatasetSummary,
  LeaderboardQuery,
  LeaderboardResponse,
  Reveal,
  SampleTextResponse,
  StartedBattle,
  VoteRequest,
} from "./types";

/**
 * The page's only way to its data: every call goes through here, to the HTTP
 * API described in ./types.ts.
 *
 * - By default the API is this app's own routes (src/app/api).
 * - Set NEXT_PUBLIC_API_URL (e.g. https://api.example.org) to use a separate
 *   backend that implements the same API.
 * - The static GitHub Pages build has no server: requests are answered in the
 *   browser by src/lib/local-arena.ts, with the same JSON. That code is only
 *   loaded in that build.
 */

const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/+$/, "");

/** An API error: `message` is written for people, `status` is the HTTP status. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function send(path: string, init?: RequestInit): Promise<Response> {
  if (STATIC) {
    const { localFetch } = await import("@/lib/local-arena");
    return localFetch(path, init);
  }
  return fetch(API_URL + path, init);
}

async function ok(res: Response): Promise<Response> {
  if (res.ok) return res;
  const body = (await res.json().catch(() => null)) as { error?: string } | null;
  throw new ApiError(body?.error ?? "Something went wrong. Please try again.", res.status);
}

async function getJson<T>(path: string): Promise<T> {
  return (await ok(await send(path))).json() as Promise<T>;
}

async function postJson<T>(path: string, body: unknown): Promise<T> {
  const init: RequestInit =
    body instanceof FormData
      ? { method: "POST", body }
      : { method: "POST", body: JSON.stringify(body), headers: { "Content-Type": "application/json" } };
  return (await ok(await send(path, init))).json() as Promise<T>;
}

/** GET results that don't change while the page is open, shared and kept per tab. */
const memo = new Map<string, Promise<unknown>>();
function once<T>(key: string, load: () => Promise<T>): Promise<T> {
  let job = memo.get(key) as Promise<T> | undefined;
  if (!job) {
    job = load();
    memo.set(key, job);
    job.catch(() => memo.delete(key)); // a failure can be retried
  }
  return job;
}

const enc = encodeURIComponent;

export const api = {
  /** GET /api/datasets */
  datasets: (): Promise<DatasetSummary[]> =>
    once("datasets", () => getJson<DatasetsResponse>("/api/datasets").then((r) => r.datasets)),

  /** GET /api/datasets/:id */
  dataset: (id: string): Promise<DatasetDetail> => once(`dataset:${id}`, () => getJson<DatasetDetail>(`/api/datasets/${enc(id)}`)),

  /** GET /api/datasets/:id/prompts/:prompt?lang= : a prompt in a language (speech pages). */
  promptText: (dataset: string, prompt: string, lang: string): Promise<string> =>
    once(`text:${dataset}:${prompt}:${lang}`, () =>
      getJson<SampleTextResponse>(`/api/datasets/${enc(dataset)}/prompts/${enc(prompt)}?lang=${enc(lang)}`).then((r) => r.text),
    ),

  /** GET /api/datasets/:id/prompts/:prompt?lang=&as=audio : a prompt spoken in a language (speech recognition input). */
  promptAudio: (dataset: string, prompt: string, lang: string): Promise<Blob> =>
    once(`audio:${dataset}:${prompt}:${lang}`, async () =>
      (await ok(await send(`/api/datasets/${enc(dataset)}/prompts/${enc(prompt)}?lang=${enc(lang)}&as=audio`))).blob(),
    ),

  /** POST /api/battles: JSON, or form data for speech recognition (task=asr, language, audio). */
  startBattle: (body: BattleRequest | FormData): Promise<StartedBattle> => postJson<StartedBattle>("/api/battles", body),

  /** POST /api/votes */
  vote: (body: VoteRequest): Promise<Reveal> => postJson<Reveal>("/api/votes", body),

  /** GET /api/leaderboard */
  leaderboard: (query: LeaderboardQuery): Promise<LeaderboardResponse> => {
    const params = new URLSearchParams(Object.entries(query).filter(([key, v]) => v && !(key === "domain" && v === "all")));
    return getJson<LeaderboardResponse>(`/api/leaderboard?${params}`);
  },
};

/**
 * A hint that rounds in these target languages are coming. Only the static
 * build acts on it, by loading the dataset's outputs into the tab; a real API
 * keeps the data on the server, so there is nothing to do.
 */
export function prefetchDatasetOutputs(datasetId: string, targets: string[]) {
  if (STATIC) void import("@/lib/local-arena").then((m) => m.preloadLocalOutputs(datasetId, targets));
}
