import type { Dataset, DatasetInfo, DatasetOutputs } from "../types";
import info from "./dataset.json";

/**
 * Health sample data: clinical prompts in English with model outputs in the
 * languages listed in dataset.json. See README.md in this folder.
 */
export const HEALTH: Dataset = {
  ...(info as DatasetInfo),
  // One small chunk per language, loaded the first time it is needed.
  outputs: (target) => import(`./${target}.json`).then((m: { default: DatasetOutputs }) => m.default),
};
