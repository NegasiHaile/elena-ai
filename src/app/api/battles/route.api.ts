import { NextResponse } from "next/server";
import { z } from "zod";
import { BattleError, startBattle, type DatasetRef } from "@/lib/battle";
import { MissingSecretError } from "@/lib/battle-token";
import type { InferenceRequest } from "@/lib/inference";
import { getLanguage } from "@/constants/languages";
import { MAX_AUDIO_BYTES, MAX_AUDIO_SIZE, MAX_TEXT, MAX_WORDS } from "@/constants/limits";
import { countWords } from "@/lib/limits";

export const runtime = "nodejs";
export const maxDuration = 120;

const text = (maxWords: number) =>
  z
    .string()
    .trim()
    .min(1, "Enter some text.")
    .max(MAX_TEXT, `Keep it under ${MAX_TEXT} characters.`)
    .refine((t) => countWords(t) <= maxWords, `Keep it to ${maxWords} words or fewer.`);

const jsonBody = z.discriminatedUnion("task", [
  z.object({
    task: z.literal("translation"),
    text: text(MAX_WORDS.translation),
    source: z.string(),
    target: z.string(),
    /** A sample dataset's id and one of its prompt ids: the round shows the dataset's outputs instead of running models. */
    dataset: z.string().optional(),
    prompt: z.string().optional(),
  }),
  z.object({
    task: z.literal("tts"),
    text: text(MAX_WORDS.tts),
    language: z.string(),
    /** The dataset prompt the text came from: models still run, and the dataset's `evaluations` apply. */
    dataset: z.string().optional(),
    prompt: z.string().optional(),
  }),
]);

function datasetRef(dataset: unknown, prompt: unknown): DatasetRef | undefined {
  return typeof dataset === "string" && typeof prompt === "string" && dataset && prompt ? { dataset, prompt } : undefined;
}

function language(code: string) {
  const lang = getLanguage(code);
  if (!lang) throw new BattleError(`Unsupported language: ${code}`);
  return lang;
}

async function parse(request: Request): Promise<{ req: InferenceRequest; from?: DatasetRef }> {
  const type = request.headers.get("content-type") ?? "";

  if (type.startsWith("multipart/form-data")) {
    const form = await request.formData();
    const audio = form.get("audio");
    if (form.get("task") !== "asr") throw new BattleError("Audio is only accepted for speech-to-text.");
    if (!(audio instanceof File) || audio.size === 0) throw new BattleError("Record or upload some audio.");
    if (audio.size > MAX_AUDIO_BYTES) throw new BattleError(`Audio must be smaller than ${MAX_AUDIO_SIZE}.`, 413);
    return {
      req: {
        task: "asr",
        language: language(String(form.get("language"))),
        audio: { bytes: await audio.arrayBuffer(), type: audio.type },
      },
      from: datasetRef(form.get("dataset"), form.get("prompt")),
    };
  }

  const parsed = jsonBody.safeParse(await request.json().catch(() => null));
  if (!parsed.success) throw new BattleError(parsed.error.issues[0]?.message ?? "Invalid request.");
  const body = parsed.data;

  if (body.task === "translation") {
    if (body.source === body.target) throw new BattleError("Choose two different languages.");
    return {
      req: { task: "translation", text: body.text, source: language(body.source), target: language(body.target) },
      from: datasetRef(body.dataset, body.prompt),
    };
  }
  return { req: { task: "tts", text: body.text, language: language(body.language) }, from: datasetRef(body.dataset, body.prompt) };
}

export async function POST(request: Request) {
  try {
    const { req, from } = await parse(request);
    return NextResponse.json(await startBattle(req, from));
  } catch (err) {
    if (err instanceof BattleError) return NextResponse.json({ error: err.message }, { status: err.status });
    console.error("[api/battles]", err);
    if (err instanceof MissingSecretError) return NextResponse.json({ error: err.message }, { status: 503 });
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
