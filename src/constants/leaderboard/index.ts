import type { DomainId } from "@/constants/domains";
import type { Service } from "@/constants/services";
import data from "./leaderboard-2026-12-13.json";

/**
 * The leaderboard: one board per service × domain × language scope, from
 * leaderboard-<date>.json (described by schema.json). The file is named with
 * the date it was generated; `npm run build:leaderboard` writes a new one and
 * points the import above at it. It is part of the app, so it shows with no
 * loading; src/lib/leaderboard.ts turns it into views.
 */
export const LEADERBOARD = data as unknown as LeaderboardData;

export type LeaderboardStatus = "illustrative" | "measured";

export type BoardRow = {
  /** Model id (src/constants/models.ts). */
  model: string;
  rating: number;
  votes: number;
  wins: number;
  comparisons: number;
  firstPlace: number;
  avgScore: number | null;
};

export type Board = {
  /** Votes counted in this board. */
  votes: number;
  /** Models with at least one vote, best first. */
  rows: BoardRow[];
};

/**
 * Scope → board. Translation: "source:target" with "*" for any ("*:*" overall,
 * "en:*", "*:sw", "en:sw"). Speech: a language code, or "*" overall.
 */
export type Scopes = Record<string, Board>;

export type LeaderboardData = {
  status: LeaderboardStatus;
  /** Where the numbers come from, in a sentence for the page. */
  note: string;
  /** When it was generated, UTC (YYYY-MM-DDTHH:MM:SSZ). */
  generated: string;
  method: { rating: "elo"; initial: number; k: number; minVotes: number };
  services: Partial<Record<Service, { domains: Partial<Record<DomainId | "all", Scopes>> }>>;
};
