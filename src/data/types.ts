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
  prompts: DatasetPrompt[];
};

export type DatasetOutput = {
  text: string;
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
  /** Outputs per prompt id, in slot order A, B, C. */
  samples: Record<string, DatasetOutput[]>;
};

export type Dataset = DatasetInfo & {
  /** Load the outputs file for one of `targets`. */
  outputs: (target: string) => Promise<DatasetOutputs>;
};
