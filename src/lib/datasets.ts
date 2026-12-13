import { DATASETS, getDataset, type DatasetInfo, type DatasetOutputs } from "@/data";
import type { DatasetDetail, DatasetSummary } from "./api/types";

export type { DatasetDetail, DatasetSummary } from "./api/types";

/**
 * The API side of the sample datasets in src/data, used by the API routes
 * and, in the static build, by src/lib/local-arena.ts. The page never reads
 * src/data: it calls the API (src/lib/api/client.ts).
 *
 * A round on a dataset prompt always shows the dataset's outputs, whether
 * real models are connected or not.
 */

/** Just the dataset's details (the JSON file also has a "$schema" line, which isn't for the page). */
const details = ({ id, name, description, task, source, targets }: DatasetInfo) => ({ id, name, description, task, source, targets });

const summary = (dataset: DatasetInfo): DatasetSummary => ({ ...details(dataset), size: dataset.prompts.length });

export function listDatasets(): DatasetSummary[] {
  return DATASETS.map(summary);
}

export function datasetDetail(id: string): DatasetDetail | null {
  const dataset = getDataset(id);
  if (!dataset) return null;
  return {
    ...details(dataset),
    prompts: dataset.prompts.map(({ id, domain, text }) => ({ id, domain, text })),
  };
}

/** A prompt of a dataset, if both exist. */
export function getPrompt(datasetId: string, promptId: string) {
  return getDataset(datasetId)?.prompts.find((p) => p.id === promptId);
}

const loaded = new Map<string, Promise<DatasetOutputs | null>>();

/** A dataset's outputs file for one target language, or null. Cached. */
function outputsFile(datasetId: string, target: string): Promise<DatasetOutputs | null> {
  const key = `${datasetId}:${target}`;
  let file = loaded.get(key);
  if (!file) {
    const dataset = getDataset(datasetId);
    file = dataset?.targets.includes(target)
      ? dataset.outputs(target).catch(() => null) // listed but missing: npm run check:sample-data reports it
      : Promise.resolve(null);
    loaded.set(key, file);
  }
  return file;
}

/** Start loading these target languages' outputs in the background. */
export function preloadOutputs(datasetId: string, targets: string[]) {
  for (const target of targets) void outputsFile(datasetId, target);
}

/** The dataset's outputs for a prompt in this direction, in slot order, or null if it has none. */
export async function datasetOutputs(datasetId: string, promptId: string, source: string, target: string): Promise<string[] | null> {
  const dataset = getDataset(datasetId);
  if (!dataset || dataset.source !== source) return null;
  const outputs = (await outputsFile(datasetId, target))?.samples[promptId];
  return outputs?.length ? outputs.map((o) => o.text) : null;
}

/**
 * The dataset's own translation of a prompt into `target` (its first output
 * marked good), or null. The speech pages use it as the sample text, so it
 * matches what the translation page shows.
 */
export async function datasetTranslation(datasetId: string, promptId: string, target: string): Promise<string | null> {
  const outputs = (await outputsFile(datasetId, target))?.samples[promptId];
  return outputs?.find((o) => o.quality === "good")?.text ?? null;
}

/** Why a dataset round can't run, for the API's error message. */
export function noDatasetOutputs(datasetId: string, promptId: string, source: { name: string }, target: { name: string }) {
  const dataset = getDataset(datasetId);
  if (!dataset) return "No such dataset.";
  if (!getPrompt(datasetId, promptId)) return "No such prompt in this dataset.";
  return `${dataset.name} has no outputs for ${source.name} → ${target.name}. Switch to custom text to translate it.`;
}
