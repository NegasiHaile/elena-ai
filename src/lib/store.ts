import "server-only";
import { appendFile, mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import type { DomainId } from "./domains";
import type { Task } from "./models";

/**
 * Append-only vote ledger (JSON Lines). Simple and durable for a single
 * server; swap this module for Postgres/SQLite when you scale out.
 * Demo votes live in a separate file so they never pollute real rankings.
 */
export type Vote = {
  id: string; // battle id (one vote per battle)
  task: Task;
  domain: DomainId;
  ranking: string[]; // model ids, best → worst
  scores?: Record<string, number>; // model id → 1–5 stars
  meta: Record<string, string>;
  input?: string;
  reference?: string; // optional human reference output
  createdAt: string;
};

export const DATA_DIR = process.env.DATA_DIR ?? path.join(/*turbopackIgnore: true*/ process.cwd(), "data");
const fileFor = (demo: boolean) => path.join(DATA_DIR, demo ? "votes.demo.jsonl" : "votes.jsonl");

let queue: Promise<unknown> = Promise.resolve();
function serial<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.catch(() => undefined);
  return run;
}

export async function readVotes(demo: boolean): Promise<Vote[]> {
  let raw: string;
  try {
    raw = await readFile(fileFor(demo), "utf8");
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw err;
  }
  const votes: Vote[] = [];
  for (const line of raw.split("\n")) {
    if (!line.trim()) continue;
    try {
      votes.push(JSON.parse(line));
    } catch {
      // skip a torn line rather than failing the whole leaderboard
    }
  }
  return votes;
}

/** Returns false if this battle was already voted on. */
export function appendVote(vote: Vote, demo: boolean): Promise<boolean> {
  return serial(async () => {
    const existing = await readVotes(demo);
    if (existing.some((v) => v.id === vote.id)) return false;
    await mkdir(DATA_DIR, { recursive: true });
    await appendFile(fileFor(demo), JSON.stringify(vote) + "\n", "utf8");
    return true;
  });
}
