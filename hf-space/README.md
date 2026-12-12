---
title: ELENA AI Models
emoji: 🏆
colorFrom: red
colorTo: gray
sdk: docker
app_port: 7860
pinned: false
---

# ELENA AI model server

Runs the open models that Hugging Face's hosted inference doesn't serve, for the
ELENA AI leaderboard: NLLB-200 (600M, 1.3B, 3.3B), M2M100 1.2B, MADLAD-400 3B,
Whisper Small, MMS-1B All, MMS-TTS and SeamlessM4T v2.

| Endpoint | Body | Returns |
| --- | --- | --- |
| `POST /translate` | `{ "model", "text", "src", "tgt" }` | `{ "text" }` |
| `POST /asr?model=&lang=` | audio bytes (webm, wav, mp3, ...) | `{ "text" }` |
| `POST /tts` | `{ "model", "text", "lang" }` | `audio/wav` |
| `GET /` | | status and loaded models |

Settings (Space → Settings → Variables and secrets):

- `API_KEY` (secret, recommended): callers must send it as `X-Api-Key`. Set the same value as `HF_SPACE_KEY` in the app.
- `MAX_LOADED` (variable, default `2`): how many models stay in memory at once.

Models are downloaded and loaded on first use, so the first request to each model is slow.
