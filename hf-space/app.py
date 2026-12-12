"""
ELENA AI model server: a Hugging Face Space that runs the open models that
Hugging Face's hosted inference doesn't serve (NLLB, M2M100, MADLAD, Whisper
Small, MMS, SeamlessM4T v2). The ELENA AI app calls it from its server with
HF_SPACE_URL (and HF_SPACE_KEY, if API_KEY is set here).

  POST /translate  {"model", "text", "src", "tgt"}          -> {"text"}
  POST /asr?model=&lang=   body: audio bytes (any format)   -> {"text"}
  POST /tts        {"model", "text", "lang"}                -> audio/wav

Language codes are the model-specific codes from src/constants/languages.ts
(e.g. NLLB "amh_Ethi", MMS "amh"); the app sends them already resolved.

Models load on first use and the least recently used ones are unloaded when
more than MAX_LOADED are in memory, so the Space fits in the free CPU tier.
"""

import gc
import io
import os
import subprocess
import threading
import wave
from collections import OrderedDict

import numpy as np
import torch
from fastapi import Depends, FastAPI, Header, HTTPException, Query, Request
from fastapi.responses import Response
from pydantic import BaseModel, Field

API_KEY = os.environ.get("API_KEY", "")
MAX_LOADED = int(os.environ.get("MAX_LOADED", "2"))
DEVICE = "cuda" if torch.cuda.is_available() else "cpu"
torch.set_grad_enabled(False)

# App model id -> Hugging Face repo, and whether it's big enough to load in half precision on CPU.
REPOS = {
    "nllb-200-distilled-600m": ("facebook/nllb-200-distilled-600M", False),
    "nllb-200-distilled-1.3b": ("facebook/nllb-200-distilled-1.3B", False),
    "nllb-200-3.3b": ("facebook/nllb-200-3.3B", True),
    "m2m100-1.2b": ("facebook/m2m100_1.2B", False),
    "madlad400-3b-mt": ("google/madlad400-3b-mt", True),
    "whisper-small": ("openai/whisper-small", False),
    "mms-1b-all": ("facebook/mms-1b-all", False),
    "seamless-m4t-v2-asr": ("facebook/seamless-m4t-v2-large", True),
    "seamless-m4t-v2-tts": ("facebook/seamless-m4t-v2-large", True),
}


TRANSLATION = {"nllb-200-distilled-600m", "nllb-200-distilled-1.3b", "nllb-200-3.3b", "m2m100-1.2b", "madlad400-3b-mt"}


def dtype_for(big: bool):
    if DEVICE == "cuda":
        return torch.float16
    return torch.bfloat16 if big else torch.float32


# ── Model cache ──────────────────────────────────────────────────────────────

_cache: "OrderedDict[str, object]" = OrderedDict()
_lock = threading.Lock()  # one model call at a time: keeps memory and CPU use predictable


def cached(key: str, load):
    if key in _cache:
        _cache.move_to_end(key)
        return _cache[key]
    while len(_cache) >= MAX_LOADED:
        _cache.popitem(last=False)
        gc.collect()
        if DEVICE == "cuda":
            torch.cuda.empty_cache()
    value = load()
    _cache[key] = value
    return value


def seq2seq(model_id: str):
    from transformers import AutoModelForSeq2SeqLM, AutoTokenizer

    repo, big = REPOS[model_id]

    def load():
        tok = AutoTokenizer.from_pretrained(repo)
        model = AutoModelForSeq2SeqLM.from_pretrained(repo, torch_dtype=dtype_for(big)).to(DEVICE).eval()
        return tok, model

    return cached(model_id, load)


def seamless(kind: str):
    from transformers import AutoProcessor, SeamlessM4Tv2ForSpeechToText, SeamlessM4Tv2ForTextToSpeech

    repo = "facebook/seamless-m4t-v2-large"
    cls = SeamlessM4Tv2ForSpeechToText if kind == "asr" else SeamlessM4Tv2ForTextToSpeech

    def load():
        return AutoProcessor.from_pretrained(repo), cls.from_pretrained(repo, torch_dtype=dtype_for(True)).to(DEVICE).eval()

    return cached(f"seamless-{kind}", load)


# ── Audio helpers ────────────────────────────────────────────────────────────


def decode_audio(data: bytes, rate: int = 16000) -> np.ndarray:
    """Any audio the browser sends (webm/opus, wav, mp3, ...) -> mono float32 at `rate` Hz."""
    proc = subprocess.run(
        ["ffmpeg", "-nostdin", "-loglevel", "error", "-i", "pipe:0", "-f", "f32le", "-ac", "1", "-ar", str(rate), "pipe:1"],
        input=data,
        capture_output=True,
    )
    if proc.returncode != 0:
        raise HTTPException(400, f"Could not read the audio: {proc.stderr.decode()[:200]}")
    audio = np.frombuffer(proc.stdout, dtype=np.float32)
    if audio.size == 0:
        raise HTTPException(400, "The audio is empty.")
    return audio


def to_wav(samples: np.ndarray, rate: int) -> bytes:
    pcm = (np.clip(samples, -1, 1) * 32767).astype("<i2")
    buf = io.BytesIO()
    with wave.open(buf, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(rate)
        w.writeframes(pcm.tobytes())
    return buf.getvalue()


# ── API ──────────────────────────────────────────────────────────────────────

app = FastAPI(title="ELENA AI model server")


def check_key(x_api_key: str = Header(default="")):
    if API_KEY and x_api_key != API_KEY:
        raise HTTPException(401, "Wrong or missing X-Api-Key.")


@app.get("/")
def status():
    return {"ok": True, "device": DEVICE, "loaded": list(_cache.keys()), "models": list(REPOS)}


class TranslateBody(BaseModel):
    model: str
    text: str = Field(min_length=1, max_length=5000)
    src: str | None = None
    tgt: str


@app.post("/translate", dependencies=[Depends(check_key)])
def translate(body: TranslateBody):
    if body.model not in TRANSLATION:
        raise HTTPException(404, f"Unknown translation model: {body.model}")
    with _lock:
        tok, model = seq2seq(body.model)
        if body.model.startswith("nllb"):
            tok.src_lang = body.src
            inputs = tok(body.text, return_tensors="pt", truncation=True, max_length=1024).to(DEVICE)
            bos = tok.convert_tokens_to_ids(body.tgt)
        elif body.model.startswith("m2m100"):
            tok.src_lang = body.src
            inputs = tok(body.text, return_tensors="pt", truncation=True, max_length=1024).to(DEVICE)
            bos = tok.get_lang_id(body.tgt)
        else:  # MADLAD-400: the target language is a <2xx> prefix
            inputs = tok(f"<2{body.tgt}> {body.text}", return_tensors="pt", truncation=True, max_length=1024).to(DEVICE)
            bos = None
        out = model.generate(**inputs, max_new_tokens=1024, num_beams=1, **({"forced_bos_token_id": bos} if bos else {}))
        return {"text": tok.batch_decode(out, skip_special_tokens=True)[0].strip()}


@app.post("/asr", dependencies=[Depends(check_key)])
async def asr(request: Request, model: str = Query(...), lang: str = Query(...)):
    audio = decode_audio(await request.body())
    with _lock:
        if model == "whisper-small":
            from transformers import pipeline

            pipe = cached(model, lambda: pipeline("automatic-speech-recognition", model=REPOS[model][0], device=DEVICE))
            out = pipe(
                {"raw": audio, "sampling_rate": 16000},
                chunk_length_s=30,
                generate_kwargs={"language": lang, "task": "transcribe"},
            )
            return {"text": out["text"].strip()}

        if model == "mms-1b-all":
            from transformers import AutoProcessor, Wav2Vec2ForCTC

            repo = REPOS[model][0]
            processor, ctc = cached(model, lambda: (AutoProcessor.from_pretrained(repo), Wav2Vec2ForCTC.from_pretrained(repo).to(DEVICE).eval()))
            processor.tokenizer.set_target_lang(lang)
            ctc.load_adapter(lang)
            inputs = processor(audio, sampling_rate=16000, return_tensors="pt").to(DEVICE)
            ids = torch.argmax(ctc(**inputs).logits, dim=-1)[0]
            return {"text": processor.decode(ids).strip()}

        if model == "seamless-m4t-v2-asr":
            processor, s2t = seamless("asr")
            inputs = processor(audios=audio, sampling_rate=16000, return_tensors="pt").to(DEVICE)
            inputs["input_features"] = inputs["input_features"].to(s2t.dtype)
            out = s2t.generate(**inputs, tgt_lang=lang)
            return {"text": processor.decode(out[0], skip_special_tokens=True).strip()}

    raise HTTPException(404, f"Unknown speech-to-text model: {model}")


class TtsBody(BaseModel):
    model: str
    text: str = Field(min_length=1, max_length=5000)
    lang: str


_uroman = None


def romanize(text: str) -> str:
    """Some MMS-TTS voices are trained on romanized text (e.g. Amharic)."""
    global _uroman
    if _uroman is None:
        import uroman

        _uroman = uroman.Uroman()
    return _uroman.romanize_string(text)


@app.post("/tts", dependencies=[Depends(check_key)])
def tts(body: TtsBody):
    with _lock:
        if body.model == "mms-tts":
            from transformers import AutoTokenizer, VitsModel

            repo = f"facebook/mms-tts-{body.lang}"
            tok, vits = cached(repo, lambda: (AutoTokenizer.from_pretrained(repo), VitsModel.from_pretrained(repo).to(DEVICE).eval()))
            text = romanize(body.text) if getattr(tok, "is_uroman", False) else body.text
            inputs = tok(text, return_tensors="pt").to(DEVICE)
            wav = vits(**inputs).waveform[0].float().cpu().numpy()
            return Response(to_wav(wav, vits.config.sampling_rate), media_type="audio/wav")

        if body.model == "seamless-m4t-v2-tts":
            processor, t2s = seamless("tts")
            inputs = processor(text=body.text, src_lang=body.lang, return_tensors="pt").to(DEVICE)
            out = t2s.generate(**inputs, tgt_lang=body.lang)
            wav = out[0].float().cpu().numpy().squeeze()
            return Response(to_wav(wav, 16000), media_type="audio/wav")

    raise HTTPException(404, f"Unknown text-to-speech model: {body.model}")
