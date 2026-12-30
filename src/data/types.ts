import type { DomainId } from "@/constants/domains";

/**
 * A sample dataset: prompts in one language, plus model outputs for them in
 * some target languages. Each dataset is a folder in src/data with a
 * dataset.json (described by dataset.schema.json) and one outputs file per
 * target language (<code>.json, described by schema.json).
 */

export type DatasetPrompt = {
  /** Stable id: outputs are keyed by it, so prompts can be reordered. Never reuse one. */
  id: string;
  domain: DomainId;
  text: string;
  /** For whoever edits the data, e.g. where a dose comes from. Never shown. */
  note?: string;
};

/** What dataset.json holds. */
export type DatasetInfo = {
  /** Used in URLs and API requests. */
  id: string;
  /** Shown in the Data dropdown. */
  name: string;
  description: string;
  task: "translation";
  /** Language the prompts are written in. */
  source: string;
  /** Target languages with an outputs file. */
  targets: string[];
  /**
   * What people are asked for on this dataset, in every service that uses its
   * prompts: `rate` gives each output 1–5 stars, `rank` puts the outputs in
   * order, best to worst, `better` picks the better of two (only for prompts
   * with exactly two outputs). Only `true` turns one on, and at least one must be.
   */
  evaluations: { rate?: boolean | null; rank?: boolean | null; better?: boolean | null };
  /** The only prompts speech recognition offers in a language (code → prompt ids). Languages not listed offer every prompt. */
  asrPrompts?: Record<string, string[]>;
  prompts: DatasetPrompt[];
};

export type DatasetOutput = {
  text: string;
  /**
   * The model that wrote it, revealed after the vote: an id from
   * src/constants/models.ts, or any other name. Without it, a random model is named.
   */
  model?: string;
  /** Documents the data; never shown to people voting. */
  quality: "good" | "fair" | "poor";
  /** What is wrong with a fair or poor output. */
  note?: string;
};

/** What an outputs file (<code>.json) holds. */
export type DatasetOutputs = {
  language: string;
  source: string;
  review: { status: "unreviewed" | "reviewed"; by?: string; date?: string; note?: string };
  /** Outputs per prompt id, in slot order A, B, C, …: two or more, as many as you like. */
  samples: Record<string, DatasetOutput[]>;
  /** Demo recordings per prompt id, in slot order: files in public/, which text to speech plays when no real models are connected. */
  audio?: Record<string, string[]>;
  /**
   * Demo recordings to transcribe, per prompt id: speech recognition plays
   * `audio` (a file in public/) as the prompt's clip, and shows `outputs`, in
   * slot order, when no real models are connected.
   */
  transcripts?: Record<string, { audio: string; outputs: DatasetOutput[] }>;
};

export type Dataset = DatasetInfo & {
  /** Load the outputs file for one of `targets`. */
  outputs: (target: string) => Promise<DatasetOutputs>;
};
