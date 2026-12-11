# Quanqua Board

Blind, human-ranked evaluation of open-source **translation**, **speech-to-text** and **text-to-speech** models for **African languages**, with leaderboards per domain (general, health, education, agriculture, sport, culture, news, politics, tech, legal, construction, business, environment).

## Languages

The arena covers African languages only (`src/lib/languages.ts`). English, French and Chinese are included as *bridge* languages for translation only, so people (for example refugees) can judge translation between their language and the languages they need. Every translation must have an African language on at least one side; ASR and TTS are African-only.

The sample prompts are written in English. On the ASR and TTS pages they are machine-translated into the selected language (strongest NLLB model first) and, for ASR, spoken with MMS-TTS. Results are cached in `data/samples/`, so each sample is generated once. Human-written sample sets per language would make these pages stronger.

## How a round works

1. Pick languages and enter text (or record/upload audio), or step through the built-in sample prompts with **Prev / Next**. `/` opens the MT page.
2. The server picks 2–3 random eligible models, runs them in parallel and returns the outputs as **Model A / B (/ C)**. If a model fails, another eligible model takes its place; if none is left, the round continues with two.
3. The person orders the outputs best to worst (↑ ↓), gives each 1–5 stars, picks the domain and can add a reference output.
4. On submit the model names are revealed and the vote is added to the leaderboard (Elo from the order, plus average star score).

Which model sits behind each slot is sealed in an AES-256-GCM token, so the browser cannot see or tamper with it before voting. Each battle accepts exactly one vote.

## Getting started

```bash
cp .env.example .env.local   # add HF_TOKEN to run real models
npm install
npm run dev
```

Without `HF_TOKEN` the app runs in **demo mode**: outputs are placeholders and votes go to a separate file (`data/votes.demo.jsonl`), so they never mix with real results.

## Models

All models are open-source and called through Hugging Face Inference by default (`src/lib/models.ts`).

| Task | Models |
| --- | --- |
| Translation | NLLB-200 (600M, 1.3B, 3.3B), M2M100 1.2B, MADLAD-400 3B |
| Speech to text | Whisper Large v3, Whisper Large v3 Turbo, Whisper Small, MMS-1B All, Distil-Whisper Large v3 |
| Text to speech | MMS-TTS, Kokoro, Bark Small, Parler-TTS Mini, SpeechT5 |

Not every model is deployed on the free serverless tier. For reliable results, point a model at a dedicated Inference Endpoint or your own server:

```bash
HF_ENDPOINT_NLLB_200_3_3B=https://your-endpoint.endpoints.huggingface.cloud
```

The variable name is `HF_ENDPOINT_` plus the model id in upper case, with non-alphanumerics replaced by `_`.

Every language that at least one model supports is listed. With two or more models a round shows 2–3 outputs to rank; when only one model supports the selection, the round shows that single output to rate with stars (no ranking, no Elo change; it counts towards votes and average score). MMS coverage per language (`mms` for ASR, `mmsTts` for TTS) was checked against the `facebook/mms-1b-all` adapters and the `facebook/mms-tts-*` checkpoints on Hugging Face.

SeamlessM4T v2 (`hf-seamless`) has no hosted pipeline, so it needs a dedicated endpoint (`HF_ENDPOINT_SEAMLESS_M4T_V2_ASR`, `HF_ENDPOINT_SEAMLESS_M4T_V2_TTS`) that accepts `{ inputs, parameters: { task, src_lang?, tgt_lang } }` (ASR inputs are base64 audio) and returns `{ text }` or audio bytes. Without one it fails and another eligible model takes its slot. To add a model, add an entry to `MODELS` with its `supports()` rule and adapter.

## Ratings

Each ranking counts as pairwise results between its outputs (with three: 1st > 2nd, 1st > 3rd, 2nd > 3rd), scored with Elo (start 1000, K = 16) and replayed in vote order for the selected task and domain. Models with fewer than 5 votes in a view are shown as provisional.

## Project layout

```
src/app/                    pages and API routes (/api/battles, /api/votes)
src/components/eval/        evaluation UI: workspaces, ranking panel, stars, domain chips, recorder
src/lib/models.ts           model registry
src/lib/inference/          Hugging Face and demo providers
src/lib/battle.ts           battle orchestration and voting
src/lib/battle-token.ts     sealed battle tokens
src/lib/store.ts            append-only vote ledger (JSON Lines)
src/lib/ratings.ts          Elo leaderboard
```

## Next steps

- Move the vote ledger to Postgres (only `src/lib/store.ts` changes).
- Add rate limiting and sign-in to reduce vote spam.
- Add bootstrapped confidence intervals to the leaderboard.
