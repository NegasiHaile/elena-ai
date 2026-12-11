import { NextResponse } from "next/server";
import { z } from "zod";
import { BattleError, startBattle } from "@/lib/battle";
import type { InferenceRequest } from "@/lib/inference";
import { getLanguage } from "@/constants/languages";
import { countWords, MAX_TEXT, MAX_WORDS } from "@/lib/limits";

export const runtime = "nodejs";
export const maxDuration = 120;

const MAX_AUDIO_BYTES = 10 * 1024 * 1024;

const text = (maxWords: number) =>
  z
    .string()
    .trim()
    .min(1, "Enter some text.")
    .max(MAX_TEXT, `Keep it under ${MAX_TEXT} characters.`)
    .refine((t) => countWords(t) <= maxWords, `Keep it to ${maxWords} words or fewer.`);

const jsonBody = z.discriminatedUnion("task", [
  z.object({ task: z.literal("translation"), text: text(MAX_WORDS.translation), source: z.string(), target: z.string() }),
  z.object({ task: z.literal("tts"), text: text(MAX_WORDS.tts), language: z.string() }),
]);

function language(code: string) {
  const lang = getLanguage(code);
  if (!lang) throw new BattleError(`Unsupported language: ${code}`);
  return lang;
}

async function parse(request: Request): Promise<InferenceRequest> {
  const type = request.headers.get("content-type") ?? "";

  if (type.startsWith("multipart/form-data")) {
    const form = await request.formData();
    const audio = form.get("audio");
    if (form.get("task") !== "asr") throw new BattleError("Audio is only accepted for speech-to-text.");
    if (!(audio instanceof File) || audio.size === 0) throw new BattleError("Record or upload some audio.");
    if (audio.size > MAX_AUDIO_BYTES) throw new BattleError("Audio must be smaller than 10 MB.", 413);
    return {
      task: "asr",
      language: language(String(form.get("language"))),
      audio: { bytes: await audio.arrayBuffer(), type: audio.type },
    };
  }

  const parsed = jsonBody.safeParse(await request.json().catch(() => null));
  if (!parsed.success) throw new BattleError(parsed.error.issues[0]?.message ?? "Invalid request.");
  const body = parsed.data;

  if (body.task === "translation") {
    if (body.source === body.target) throw new BattleError("Choose two different languages.");
    return { task: "translation", text: body.text, source: language(body.source), target: language(body.target) };
  }
  return { task: "tts", text: body.text, language: language(body.language) };
}

export async function POST(request: Request) {
  try {
    return NextResponse.json(await startBattle(await parse(request)));
  } catch (err) {
    if (err instanceof BattleError) return NextResponse.json({ error: err.message }, { status: err.status });
    console.error("[api/battles]", err);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
