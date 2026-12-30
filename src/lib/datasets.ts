import type { Model } from "@/constants/models";
import { serviceForTask, type Evaluations, type Task } from "@/constants/services";
import { DATASETS, getDataset, type DatasetInfo, type DatasetOutput, type DatasetOutputs } from "@/data";
import type { BattleOutput, DatasetDetail, DatasetSummary } from "./api/types";
import { BATTLE_SIZE } from "./models";
import { asset } from "./static";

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
const details = (dataset: DatasetInfo) => {
  const { id, name, description, task, source, targets } = dataset;
  return { id, name, description, task, source, targets, evaluations: datasetEvaluations(dataset) };
};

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
    asrPrompts: dataset.asrPrompts,
  };
}

/** A dataset's `evaluations`: only `true` turns one on. */
function datasetEvaluations({ evaluations: { rate, rank, better } }: DatasetInfo): Evaluations {
  return { rate: rate === true, rank: rank === true, better: better === true };
}

/**
 * What a round asks for: the dataset's `evaluations` when its input came from
 * one, the service's real-time ones otherwise. One output has nothing to be
 * ordered against, "better" needs exactly two, and a round never asks for
 * nothing, so stars fill in. It is kept with the round, so editing the data never affects a round in progress.
 */
export function roundEvaluations(task: Task, datasetId: string | undefined, outputs: number): Evaluations {
  const dataset = datasetId ? getDataset(datasetId) : undefined;
  const wanted = dataset ? datasetEvaluations(dataset) : serviceForTask(task).realtime.evaluations;
  const rank = wanted.rank && outputs > 1;
  const better = wanted.better && outputs === BATTLE_SIZE;
  return { rate: wanted.rate || !(rank || better), rank, better };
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
export async function datasetOutputs(datasetId: string, promptId: string, source: string, target: string): Promise<DatasetOutput[] | null> {
  const dataset = getDataset(datasetId);
  if (!dataset || dataset.source !== source) return null;
  const outputs = (await outputsFile(datasetId, target))?.samples[promptId];
  return outputs?.length ? outputs : null;
}

/**
 * What the speech pages show for a dataset prompt when no real models are
 * connected: the dataset's recordings (text to speech) or transcripts (speech
 * recognition) for the first `count` slots, or null if it has too few.
 */
export async function demoOutputs(task: "tts" | "asr", datasetId: string, promptId: string, language: string, count: number): Promise<BattleOutput[] | null> {
  const file = await outputsFile(datasetId, language);
  const outputs: BattleOutput[] =
    task === "tts"
      ? (file?.audio?.[promptId] ?? []).map((path) => ({ kind: "audio", audio: asset(path) }))
      : (file?.transcripts?.[promptId]?.outputs ?? []).map(({ text }) => ({ kind: "text", text }));
  return outputs.length < count ? null : outputs.slice(0, count);
}

/** The dataset's own recording of a prompt for speech recognition (a file in public/), or null. */
export async function datasetClip(datasetId: string, promptId: string, language: string): Promise<string | null> {
  const clip = (await outputsFile(datasetId, language))?.transcripts?.[promptId]?.audio;
  return clip ? asset(clip) : null;
}

/**
 * The model behind each output, as an id or a name: the one the dataset gives
 * (`model`), else a random one from `pool` that isn't already in the round,
 * else "Sample model N" when the outputs outnumber the models.
 */
export function datasetModels(outputs: DatasetOutput[], pool: Model[]): string[] {
  const named = new Set(outputs.map((o) => o.model));
  const spare = pool.map((m) => m.id).filter((id) => !named.has(id));
  return outputs.map((o, i) => o.model ?? spare.shift() ?? `Sample model ${i + 1}`);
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

/** What an eval page starts with: the Data dropdown's names and the first dataset's prompts. */
export type SampleDatasets = {
  /** Just what the dropdown shows; a dataset's details come with it when chosen. */
  list: { id: string; name: string }[];
  first: DatasetDetail;
  /** The first prompt in the page's language, when the dataset has that translation (speech pages). */
  text?: string;
};

/**
 * The sample datasets for an eval page, read on the server while it renders,
 * so the dropdown and the first sample are in the HTML. Null when there are
 * none. With `lang`, also the first prompt in that language if the dataset
 * has its translation; otherwise the page fetches it.
 */
export async function sampleDatasets(lang?: string): Promise<SampleDatasets | null> {
  if (!DATASETS.length) return null;
  const list = DATASETS.map(({ id, name }) => ({ id, name }));
  const first = datasetDetail(list[0].id)!;
  const prompt = first.prompts[0];
  const text = !lang ? null : lang === first.source ? prompt.text : await datasetTranslation(first.id, prompt.id, lang);
  return { list, first, ...(text ? { text } : {}) };
}

/** Why a dataset round can't run, for the API's error message. */
export function noDatasetOutputs(datasetId: string, promptId: string, source: { name: string }, target: { name: string }) {
  const dataset = getDataset(datasetId);
  if (!dataset) return "No such dataset.";
  if (!getPrompt(datasetId, promptId)) return "No such prompt in this dataset.";
  return `${dataset.name} has no outputs for ${source.name} → ${target.name}. Switch to custom text to translate it.`;
}
