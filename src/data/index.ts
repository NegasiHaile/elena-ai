import { AGRICULTURE } from "./agriculture-sample-data";
import { HEALTH } from "./health-smaple-data";
import type { Dataset } from "./types";

/**
 * Every sample dataset, in the order the Data dropdown lists them; the first
 * is the default. To add one, make a folder like health-smaple-data (a
 * dataset.json and one outputs file per target language), export it from the
 * folder's index.ts and add it here. `npm run check:sample-data` checks them.
 *
 * Only the API side reads this (src/lib/datasets.ts); pages get datasets
 * through it.
 */
export const DATASETS: Dataset[] = [HEALTH, AGRICULTURE];

export const DEFAULT_DATASET = DATASETS[0];

export function getDataset(id: string) {
  return DATASETS.find((d) => d.id === id);
}

export type { Dataset, DatasetInfo, DatasetOutput, DatasetOutputs, DatasetPrompt } from "./types";
