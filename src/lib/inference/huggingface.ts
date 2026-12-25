import "server-only";
import type { Language } from "@/constants/languages";
import type { ModelSpec } from "../models";
import { InferenceError, type BattleOutput, type InferenceRequest } from "./types";

const DEFAULT_BASE = "https://router.huggingface.co/hf-inference/models";
const TIMEOUT_MS = Number(process.env.INFERENCE_TIMEOUT_MS ?? 60_000);

/**
 * Endpoint for a model. Override per model with HF_ENDPOINT_<MODEL_ID>
 * (e.g. HF_ENDPOINT_WHISPER_LARGE_V3=https://xyz.endpoints.huggingface.cloud)
 * to point at a dedicated Inference Endpoint or your own server.
 */
const overrideFor = (model: ModelSpec) => process.env[`HF_ENDPOINT_${model.id.toUpperCase().replace(/[^A-Z0-9]/g, "_")}`];

function endpointFor(model: ModelSpec, req: InferenceRequest) {
  const override = overrideFor(model);
  if (override) return override;
  const base = (process.env.HF_INFERENCE_BASE_URL ?? DEFAULT_BASE).replace(/\/$/, "");
  const ctx = "language" in req ? { language: req.language } : { source: req.source, target: req.target };
  return `${base}/${model.repo(ctx)}`;
}

async function post(model: ModelSpec, req: InferenceRequest, body: BodyInit, contentType: string) {
  let res: Response;
  try {
    res = await fetch(endpointFor(model, req), {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.HF_TOKEN}`,
        "Content-Type": contentType,
        "x-wait-for-model": "true",
      },
      body,
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
  } catch (err) {
    throw new InferenceError(`${model.id}: request failed (${(err as Error).name})`);
  }
  if (!res.ok) {
    const detail = (await res.text().catch(() => "")).slice(0, 200);
    throw new InferenceError(`${model.id}: HTTP ${res.status} ${detail}`, res.status);
  }
  return res;
}

function pickText(data: unknown, keys: string[]): string {
  const item = Array.isArray(data) ? data[0] : data;
  if (item && typeof item === "object") {
    for (const key of keys) {
      const value = (item as Record<string, unknown>)[key];
      if (typeof value === "string") return value.trim();
    }
  }
  throw new InferenceError("Unexpected response shape");
}

async function audioOutput(model: ModelSpec, res: Response): Promise<BattleOutput> {
  const type = res.headers.get("content-type")?.split(";")[0] || "audio/flac";
  if (!type.startsWith("audio/")) throw new InferenceError(`${model.id}: expected audio, got ${type}`);
  const base64 = Buffer.from(await res.arrayBuffer()).toString("base64");
  return { kind: "audio", audio: `data:${type};base64,${base64}` };
}

// ── ELENAU AI Space (hf-space/) ──────────────────────────────────────────────

/** The model-specific language code the Space needs, from src/constants/languages.ts. */
function spaceCode(model: ModelSpec, language: Language) {
  const m = language.models as Record<string, string | boolean | undefined>;
  const key = model.id.startsWith("nllb")
    ? "nllb"
    : model.id.startsWith("m2m")
      ? "m2m"
      : model.id.startsWith("madlad")
        ? "madlad"
        : model.id.startsWith("whisper")
          ? "whisper"
          : model.id === "mms-1b-all"
            ? "mms"
            : model.id === "mms-tts"
              ? "mmsTts"
              : "seamless";
  const code = m[key];
  if (typeof code !== "string") throw new InferenceError(`${model.id}: no ${key} code for this language`);
  return code;
}

async function spacePost(model: ModelSpec, path: string, body: BodyInit, contentType: string) {
  const base = process.env.HF_SPACE_URL?.replace(/\/$/, "");
  if (!base) throw new InferenceError(`${model.id}: not on Hugging Face's hosted inference; set HF_SPACE_URL`);
  let res: Response;
  try {
    res = await fetch(`${base}${path}`, {
      method: "POST",
      headers: { "Content-Type": contentType, ...(process.env.HF_SPACE_KEY ? { "X-Api-Key": process.env.HF_SPACE_KEY } : {}) },
      body,
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
  } catch (err) {
    throw new InferenceError(`${model.id}: Space request failed (${(err as Error).name})`);
  }
  if (!res.ok) {
    const detail = (await res.text().catch(() => "")).slice(0, 200);
    throw new InferenceError(`${model.id}: Space HTTP ${res.status} ${detail}`, res.status);
  }
  return res;
}

async function runSpace(model: ModelSpec, req: InferenceRequest): Promise<BattleOutput> {
  const json = (body: unknown) => JSON.stringify({ model: model.id, ...(body as object) });
  switch (req.task) {
    case "translation": {
      const src = model.id.startsWith("madlad") ? undefined : spaceCode(model, req.source);
      const body = json({ text: req.text, src, tgt: spaceCode(model, req.target) });
      const res = await spacePost(model, "/translate", body, "application/json");
      return { kind: "text", text: pickText(await res.json(), ["text"]) };
    }
    case "asr": {
      const query = new URLSearchParams({ model: model.id, lang: spaceCode(model, req.language) });
      const res = await spacePost(model, `/asr?${query}`, req.audio.bytes, req.audio.type || "application/octet-stream");
      return { kind: "text", text: pickText(await res.json(), ["text"]) };
    }
    case "tts": {
      const body = json({ text: req.text, lang: spaceCode(model, req.language) });
      return audioOutput(model, await spacePost(model, "/tts", body, "application/json"));
    }
  }
}

export async function runHuggingFace(model: ModelSpec, req: InferenceRequest): Promise<BattleOutput> {
  // Models Hugging Face doesn't host run on the Space, unless HF_ENDPOINT_<ID> points them elsewhere.
  if (!model.serverless && !overrideFor(model)) return runSpace(model, req);
  switch (model.adapter) {
    case "hf-translation": {
      if (req.task !== "translation") break;
      const isNllb = model.id.startsWith("nllb");
      const res = await post(
        model,
        req,
        JSON.stringify({
          inputs: req.text,
          parameters: {
            src_lang: isNllb ? req.source.models.nllb : req.source.models.m2m,
            tgt_lang: isNllb ? req.target.models.nllb : req.target.models.m2m,
          },
        }),
        "application/json",
      );
      return { kind: "text", text: pickText(await res.json(), ["translation_text", "generated_text"]) };
    }
    case "hf-madlad": {
      if (req.task !== "translation") break;
      const res = await post(
        model,
        req,
        JSON.stringify({ inputs: `<2${req.target.models.madlad}> ${req.text}`, parameters: { max_new_tokens: 512 } }),
        "application/json",
      );
      return { kind: "text", text: pickText(await res.json(), ["generated_text", "translation_text"]) };
    }
    case "hf-asr": {
      if (req.task !== "asr") break;
      const res = await post(model, req, req.audio.bytes, req.audio.type || "audio/webm");
      return { kind: "text", text: pickText(await res.json(), ["text"]) };
    }
    case "hf-tts": {
      if (req.task !== "tts") break;
      const res = await post(model, req, JSON.stringify({ inputs: req.text }), "application/json");
      return audioOutput(model, res);
    }
    case "hf-seamless": {
      // SeamlessM4T has no hosted pipeline, so it runs behind a dedicated
      // endpoint that takes the target language as a parameter.
      if (req.task === "asr") {
        const body = {
          inputs: Buffer.from(req.audio.bytes).toString("base64"),
          parameters: { task: "asr", tgt_lang: req.language.models.seamless },
        };
        const res = await post(model, req, JSON.stringify(body), "application/json");
        return { kind: "text", text: pickText(await res.json(), ["text", "generated_text"]) };
      }
      if (req.task === "tts") {
        const body = {
          inputs: req.text,
          parameters: { task: "tts", src_lang: req.language.models.seamless, tgt_lang: req.language.models.seamless },
        };
        return audioOutput(model, await post(model, req, JSON.stringify(body), "application/json"));
      }
      break;
    }
  }
  throw new InferenceError(`${model.id}: adapter ${model.adapter} cannot handle ${req.task}`);
}
