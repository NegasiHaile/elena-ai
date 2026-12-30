/**
 * The HTTP API's request and response shapes: the contract between the page
 * and the backend. The Next.js routes in src/app/api implement it, the static
 * build's in-browser stand-in (src/lib/local-arena.ts) returns the same
 * shapes, and the page calls it only through src/lib/api/client.ts.
 *
 *   GET  /api/datasets                                    → DatasetsResponse
 *   GET  /api/datasets/:id                                → DatasetDetail
 *   GET  /api/datasets/:id/prompts/:prompt?lang=          → SampleTextResponse
 *   GET  /api/datasets/:id/prompts/:prompt?lang=&as=audio → audio bytes
 *   POST /api/battles  (JSON BattleRequest, or multipart for speech recognition) → StartedBattle
 *   POST /api/votes    (VoteRequest)                      → Reveal
 *   GET  /api/leaderboard?task=&domain=&from=&to=&lang=   → LeaderboardResponse
 *
 * Errors: a non-2xx status with { "error": "message for people" }.
 */

import type { DomainId } from "@/constants/domains";
import type { Evaluations, Task } from "@/constants/services";
import type { BattleOutput } from "@/lib/inference/types";
import type { ModelInfo, Winner } from "@/lib/models";

export type { BattleOutput } from "@/lib/inference/types";
export type { ModelInfo } from "@/lib/models";

export type ApiError = { error: string };

// ── Datasets ────────────────────────────────────────────────────────────────

export type DatasetPrompt = { id: string; domain: DomainId; text: string };

/** A sample dataset as GET /api/datasets lists it. */
export type DatasetSummary = {
  id: string;
  /** Shown in the Data dropdown. */
  name: string;
  description: string;
  task: "translation";
  /** Language the prompts are written in. */
  source: string;
  /** Target languages the dataset has outputs for. */
  targets: string[];
  /** What rounds on it ask for. */
  evaluations: Evaluations;
  /** Number of prompts. */
  size: number;
};

export type DatasetsResponse = { datasets: DatasetSummary[] };

/** GET /api/datasets/:id: the dataset with its prompts. */
export type DatasetDetail = Omit<DatasetSummary, "size"> & {
  prompts: DatasetPrompt[];
  /** The only prompts speech recognition offers in a language (code → prompt ids). Languages not listed offer every prompt. */
  asrPrompts?: Record<string, string[]>;
};

/** GET /api/datasets/:id/prompts/:prompt?lang=: a prompt in another language (machine-translated for the speech pages). */
export type SampleTextResponse = { text: string };

// ── Rounds and votes ────────────────────────────────────────────────────────

/** POST /api/battles with JSON. Speech recognition sends multipart form data: task=asr, language, audio (and dataset, prompt). */
export type BattleRequest =
  | {
      task: "translation";
      text: string;
      source: string;
      target: string;
      /** A dataset prompt: the round shows the dataset's outputs instead of running models. */
      dataset?: string;
      prompt?: string;
    }
  | {
      task: "tts";
      text: string;
      language: string;
      /** The dataset prompt the text came from: models still run, and the dataset's `evaluations` apply. */
      dataset?: string;
      prompt?: string;
    };

/**
 * Where a round's outputs came from:
 * - models: real models translated, transcribed or spoke the input.
 * - dataset: a sample dataset's stored outputs.
 * - placeholder: no models are connected, so these are scrambled copies of the input.
 */
export type OutputOrigin = "models" | "dataset" | "placeholder";

export type StartedBattle = {
  /** Identifies the round when voting. */
  token: string;
  /** In slot order: Model A, B (and on for a sample dataset with more outputs). */
  outputs: BattleOutput[];
  /** What the vote must include. From the sample dataset, or the service (src/constants/services.ts) for people's own input. */
  evaluations: Evaluations;
  origin: OutputOrigin;
};

export type VoteRequest = {
  token: string;
  /** Slot indices from best to worst, e.g. [2, 0, 1]. Required if `evaluations.rank`, ignored otherwise. */
  ranking?: number[] | null;
  /** 1–5 stars per slot. Required if `evaluations.rate`, ignored otherwise. */
  scores?: number[] | null;
  /** The better output. Required if `evaluations.better`, ignored otherwise. */
  winner?: Winner | null;
  domain: DomainId;
};

/** POST /api/votes: the models behind the slots, revealed. */
export type Reveal = {
  /** `rank`: null when the round didn't ask for an order. `rating`: the model's leaderboard rating for this round's domain and languages. */
  slots: { model: ModelInfo; rank: number | null; rating: number }[];
};

// ── Leaderboard ─────────────────────────────────────────────────────────────

export type LeaderboardQuery = {
  task: Task;
  domain: DomainId | "all";
  /** Translation: source and target language codes ("" = any). */
  from: string;
  to: string;
  /** Speech: language code ("" = overall). */
  lang: string;
};

export type LeaderboardRow = {
  model: ModelInfo;
  rating: number;
  votes: number;
  /** Pairwise wins and comparisons. */
  wins: number;
  comparisons: number;
  firstPlace: number;
  /** Mean 1–5 star score, or null if never scored. */
  avgScore: number | null;
  /** Fewer than `minVotes` votes in this view: listed but unranked. */
  provisional: boolean;
};

export type LeaderboardResponse = {
  query: LeaderboardQuery;
  /** "illustrative": simulated numbers, to be marked as such; "measured": real votes. */
  status: "illustrative" | "measured";
  /** Where the numbers come from, in a sentence. */
  note: string;
  /** When the leaderboard was generated, UTC (YYYY-MM-DDTHH:MM:SSZ). */
  generated: string;
  /** Ranked models first, best first; then provisional ones. */
  rows: LeaderboardRow[];
  /** Votes counted in this view (0 if there is no board for it yet). */
  total: number;
  minVotes: number;
};
