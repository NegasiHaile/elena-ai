import "server-only";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { getDataset } from "@/data";
import { datasetTranslation, getPrompt } from "./datasets";
import { inferenceMode, runModel } from "./inference";
import { getLanguage } from "@/constants/languages";
import type { ModelSpec } from "./models";
import { eligibleModels } from "./support";
import { DATA_DIR } from "./store";

/**
 * Dataset prompts in any arena language, for the speech pages
 * (GET /api/datasets/:id/prompts/:prompt?lang=…).
 *
 * The prompts are written in English. For speech pages they use the dataset's
 * own translation into the selected language when it has one, otherwise a
 * translation by the strongest MT model; ASR input is that text spoken by a
 * TTS model. Every step is cached on disk per inference mode,
 * so a sample is generated once.
 */

export class SampleError extends Error {
  constructor(
    message: string,
    readonly status = 422,
  ) {
    super(message);
  }
}

export type SampleAudio = { bytes: Buffer; type: string };

/** Preference order, strongest first; anything else eligible comes after. */
const TRANSLATORS = ["nllb-200-3.3b", "nllb-200-distilled-1.3b", "madlad400-3b-mt", "nllb-200-distilled-600m", "m2m100-1.2b"];
const VOICES = ["mms-tts", "seamless-m4t-v2-tts"];

const jobs = new Map<string, Promise<string>>();

/** Run `make` once per cache file; concurrent callers share the same job. */
function cached(name: string, make: () => Promise<string>): Promise<string> {
  const file = path.join(DATA_DIR, "samples", inferenceMode(), name);
  const running = jobs.get(file);
  if (running) return running;
  const job = readFile(file, "utf8").catch(async () => {
    const value = await make();
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, value);
    return value;
  });
  jobs.set(file, job);
  job.catch(() => jobs.delete(file));
  return job;
}

const ordered = (models: ModelSpec[], preference: string[]) =>
  models.sort((a, b) => rank(preference, a.id) - rank(preference, b.id));

function rank(preference: string[], id: string) {
  const i = preference.indexOf(id);
  return i === -1 ? preference.length : i;
}

/** Try models in order until one answers. */
async function firstOk<T>(models: ModelSpec[], call: (model: ModelSpec) => Promise<T | undefined>): Promise<T> {
  let lastError: unknown;
  for (const model of models) {
    try {
      const out = await call(model);
      if (out !== undefined) return out;
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError ?? new SampleError("No model can prepare this sample.");
}

function resolve(datasetId: string, promptId: string, code: string) {
  const prompt = getPrompt(datasetId, promptId);
  if (!prompt) throw new SampleError("No such prompt.", 404);
  const language = getLanguage(code);
  if (!language) throw new SampleError(`Unsupported language: ${code}`);
  const source = getLanguage(getDataset(datasetId)!.source)!; // the language the prompts are written in
  return { prompt, language, source };
}

/** Cache name for a prompt: includes a fingerprint of its text, so editing a prompt never serves a stale translation. */
const cacheName = (datasetId: string, prompt: { id: string; text: string }, code: string, ext: string) =>
  `${datasetId}-${prompt.id}-${code}-${createHash("sha1").update(prompt.text).digest("hex").slice(0, 8)}.${ext}`;

export async function sampleText(datasetId: string, promptId: string, code: string): Promise<string> {
  const { prompt, language, source } = resolve(datasetId, promptId, code);
  if (language.code === source.code) return prompt.text;
  const own = await datasetTranslation(datasetId, promptId, language.code);
  if (own) return own;

  const models = ordered(eligibleModels("translation", { source, target: language }), TRANSLATORS);
  if (!models.length) throw new SampleError(`No translation model covers ${language.name}.`);

  return cached(cacheName(datasetId, prompt, language.code, "txt"), () =>
    firstOk(models, async (model) => {
      const out = await runModel(model, { task: "translation", text: prompt.text, source, target: language }, { latency: false });
      return out.kind === "text" && out.text.trim() ? out.text.trim() : undefined;
    }),
  );
}

export async function sampleAudio(datasetId: string, promptId: string, code: string): Promise<SampleAudio> {
  const { prompt, language } = resolve(datasetId, promptId, code);
  const models = ordered(
    eligibleModels("tts", { language }),
    VOICES,
  );
  if (!models.length) throw new SampleError(`No speech model can voice ${language.name} samples yet.`);

  const text = await sampleText(datasetId, promptId, code);
  // Keyed by the spoken text, so a changed translation is voiced again.
  const url = await cached(cacheName(datasetId, { id: prompt.id, text }, language.code, "dataurl"), () =>
    firstOk(models, async (model) => {
      const out = await runModel(model, { task: "tts", text, language }, { latency: false });
      return out.kind === "audio" ? out.audio : undefined;
    }),
  );
  const comma = url.indexOf(",");
  return {
    bytes: Buffer.from(url.slice(comma + 1), "base64"),
    type: url.slice(5, url.indexOf(";")) || "audio/wav",
  };
}
