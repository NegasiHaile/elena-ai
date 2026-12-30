import type { Dataset, DatasetInfo, DatasetOutputs } from "../types";
import info from "./dataset.json";

/**
 * Agriculture sample data: farming advice for Ethiopia and the region in
 * English, with two or more model outputs per prompt in the languages listed in
 * dataset.json.
 */
export const AGRICULTURE: Dataset = {
  ...(info as DatasetInfo),
  // One small chunk per language, loaded the first time it is needed.
  outputs: (target) => import(`./${target}.json`).then((m: { default: DatasetOutputs }) => m.default),
};
