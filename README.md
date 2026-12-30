<p align="center">
  <img src="docs/logo.png" alt="ELENAU AI" width="420" />
</p>

<p align="center"><strong>African Language Leaderboard</strong></p>

ELENAU AI is a blind, human-ranked leaderboard for **machine translation (MT)**, **speech-to-text (ASR)** and **text-to-speech (TTS)** models in **African languages**. People who speak a language compare anonymous model outputs, rank and score them, and only then see which models they judged. Every vote feeds a leaderboard per service, language and domain.

_ELENA U_: means “THE WINNER”. _ELENA_ is the one that has won all matches, and _U_ is for “THE”.

![One translation round in the ELENAU AI arena, with six numbered callouts: (1) English to Tigrinya selected, (2) a Health sample about taking amoxicillin for pneumonia, (3) Model B moved to the top with the arrows, (4) stars given, B 5, A 4, C 2, (5) Health domain picked, (6) Submit, which reveals the model names](docs/demo-annotated.png)

## What it covers

| Service              | Languages                                                                    | Models                                                                              |
| -------------------- | ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Translation (MT)     | 54 African languages, to and from each other and English, French and Chinese | NLLB-200 (600M, 1.3B, 3.3B), M2M100 1.2B, MADLAD-400 MT 3B                          |
| Speech to text (ASR) | 43 African languages                                                         | Whisper Large v3, Whisper Large v3 Turbo, Whisper Small, MMS-1B All, SeamlessM4T v2 |
| Text to speech (TTS) | 30 African languages                                                         | MMS-TTS, SeamlessM4T v2                                                             |

English, French and Chinese are _bridge_ languages for translation only, so people (for example refugees) can judge translation between their language and the languages they need. Every translation has an African language on at least one side.

Each vote is tagged with one of 6 domains: General, Health, Agriculture, Education, Sport and Legal. We focus on these for now; every other topic counts as General. More domains, such as Culture, Business, Environment and Politics, will be added later.

## How a round works

1. Pick the language(s), then type text (up to 250 words for MT, 100 for TTS), record or upload audio (up to 1 minute, 2 MB), or step through the built-in samples with **Prev / Next**. All input limits live in [src/constants/limits.ts](src/constants/limits.ts).
2. The server picks two random models that support the selection, runs them in parallel and returns their outputs as **Model A and Model B**. If a model fails, another eligible model takes its place. A built-in sample shows all the outputs its dataset has, which can be more than two.
3. For your own text or audio, choose the better output (**Translation A is better**) and pick the domain. On the sample datasets, order the outputs best to worst (↑ ↓) and give each 1–5 stars. What a round asks for is data: `realtime.evaluations` in [src/constants/services.ts](src/constants/services.ts) for people's own text or audio, per service, and `evaluations` (`rate`, `rank`, `better`) in each `dataset.json`.
4. Submit: the model names are revealed and the vote is added to the leaderboard.

For a step-by-step walkthrough of one translation round, with screenshots, open **Guide** in the app (`/guide`) or read [docs/guide/mt-evaluation.md](docs/guide/mt-evaluation.md).

If only one model supports a language, the round shows that single output to rate with stars. It counts towards votes and the average score, but not towards the ranking.

Which model sits behind each slot is sealed in an AES-256-GCM token, so the browser cannot see or change it before voting. Each round accepts exactly one vote.

## The reward: keep the output you choose

**This rule is central to how we get honest evaluations.** In a real-time round, people can copy or download an output only after they submit which one is better, and only the one they chose:

| Service | Reward | Before submitting | After submitting, on the chosen output | On the other output |
| --- | --- | --- | --- | --- |
| Translation | Copy the translation | Not available | Available | Not available |
| Speech to text | Copy the transcription | Not available | Available | Not available |
| Text to speech | Download the audio | Not available (it can be played) | Available | Not available (it can be played) |

**Why it matters:** people come with their own text or audio because they need the result. The only output they can take away is the one they call better, so it pays to read or listen to both and choose the one they would really use. A careless choice leaves them with the worse result. An honest one gives them the better result, and gives us a vote we can trust.

- This covers every way of copying text from the page: the **Copy** button, Ctrl+C, the right-click menu and dragging. Trying it too early shows a message asking to choose and submit first.
- The decision is made on **Submit**. Until then people can change their choice and the domain as often as they like.
- It applies where `better` is on. The sample datasets, and languages with a single model, have no such choice, so nothing is held back there.

The rule lives in one file, [src/lib/output-guard.ts](src/lib/output-guard.ts). It runs in the browser, so it is an incentive and not protection against developer tools or screenshots.

## Ratings

Each vote counts as pairwise results between its outputs: the output chosen as better wins. Without that choice the order decides, and without an order more stars win and equal stars are a tie. They are scored with Elo (start 1000, K = 16) and replayed in vote order for the selected service, language and domain. Models with fewer than 5 votes in a view are shown as provisional.

The leaderboard itself is one constant file, `src/constants/leaderboard/leaderboard-<YYYY-MM-DD>.json`, named with the date it was generated: a board for every service × domain × language scope, built by `npm run build:leaderboard` with that same Elo code. Each build writes a new dated file, removes the old one and points `src/constants/leaderboard/index.ts` at it. It is bundled with the app, so the leaderboard shows with no loading, and the page shows when it was generated. The current file is **illustrative**, built from simulated votes, and the leaderboard page says so. Running `npm run build:leaderboard -- --votes data/votes.jsonl` rebuilds it from real votes and marks it as measured. New votes are recorded as they come in, but they change the leaderboard only when the file is rebuilt and the app redeployed. See `src/constants/leaderboard/README.md`, and run `npm run check:leaderboard` after editing.

## Getting started

Requires Node.js 20 or later.

```bash
cp .env.example .env.local   # add HF_TOKEN to run real models
npm install
npm run dev                  # http://localhost:3000
```

Without `HF_TOKEN` or `HF_SPACE_URL` the app runs in **demo mode**: outputs are placeholders, and votes go to a separate file (`data/votes.demo.jsonl`) so they never mix with real results.

### Configuration

| Variable                 | Purpose                                                                                                                |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| `HF_TOKEN`               | Hugging Face access token. Without it the app runs in demo mode.                                                       |
| `BATTLE_SECRET`          | Secret used to seal round tokens. Required in production.                                                              |
| `SITE_URL`               | Public address of the site, e.g. `https://your-domain`. Needed in production so link previews use absolute image URLs. |
| `HF_ENDPOINT_<MODEL_ID>` | Dedicated endpoint for one model (see below).                                                                          |
| `INFERENCE_MODE`         | Set to `demo` to force demo mode.                                                                                      |
| `HF_INFERENCE_BASE_URL`  | Base URL for hosted inference (default: the Hugging Face router).                                                      |
| `INFERENCE_TIMEOUT_MS`   | Per-model timeout (default 60000).                                                                                     |
| `DATA_DIR`               | Where votes and generated samples are stored (default `./data`).                                                       |

### Running the models

Hugging Face's hosted inference only serves Whisper Large v3 and Whisper Large v3 Turbo of the models used here; those run with `HF_TOKEN`. Every other model (NLLB, M2M100, MADLAD, Whisper Small, MMS, MMS-TTS, SeamlessM4T v2) runs on a Hugging Face Space you host, from the `hf-space/` folder:

1. On huggingface.co, create a new Space: SDK **Docker**, hardware **CPU basic** (free), for example named `elena-ai-models`.
2. Upload the four files in `hf-space/` to it (Files → Add file → Upload files), or push them with git.
3. In the Space's Settings → Variables and secrets, add a secret `API_KEY` with a random value.
4. In the app (`.env.local`, or Vercel → Settings → Environment Variables), set `HF_SPACE_URL=https://<your-username>-elena-ai-models.hf.space` and `HF_SPACE_KEY` to the same random value.

Each model downloads and loads on its first request, so the first round per model can take minutes; later rounds take seconds. On the free CPU tier, the 3B models are slow and a free Space sleeps after 48 hours without use. For faster rounds, switch the Space to GPU hardware: the code uses a GPU when there is one.

To run a model somewhere else instead, point it at its own endpoint with `HF_ENDPOINT_<MODEL_ID>` (the model id in upper case, with anything other than letters and digits replaced by `_`), for example `HF_ENDPOINT_NLLB_200_3_3B=https://your-endpoint.endpoints.huggingface.cloud`. That endpoint receives Hugging Face's Inference API format.

If a model fails, another eligible model takes its slot.

### Deploying on Vercel

Import the repository in Vercel and set `HF_TOKEN`, `HF_SPACE_URL`, `HF_SPACE_KEY`, `BATTLE_SECRET`, `SITE_URL` (your Vercel address) and `INFERENCE_TIMEOUT_MS=120000`.

On Vercel, the project folder is read-only, so votes are written to `/tmp`, which is cleared whenever Vercel stops an instance. Votes recorded there are temporary until the vote ledger moves to a database (only `src/lib/store.ts` changes). The leaderboard is unaffected, because it comes from `src/constants/leaderboard`.

### Static demo on GitHub Pages

```bash
npm run deploy                # build and publish to the gh-pages branch
npm run deploy -- --dry-run   # build only, into out/
```

This publishes a static preview to `https://<owner>.github.io/<repo>/`, taking the owner and repository name from the `origin` remote. GitHub Pages only serves files, so this build has no server: rounds run in the browser with placeholder outputs, and votes are saved in each visitor's browser only. The leaderboard comes from the same constant as in the full app. No model is called and no token is included. For real models and a shared leaderboard, run the full app on a Node host.

After the first deploy, if the site doesn't appear, set **Settings → Pages → Source** to *Deploy from a branch*, branch `gh-pages`, folder `/ (root)`. API route files are named `route.api.ts` so that the static build can leave them out.

## Customising

Languages, services, domains and the app name each live in one file under `src/constants/`. Edit them there and the pickers, leaderboard, About page and API validation all follow.

| File                              | What it holds                                                                                                                                                              |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/constants/languages.ts`      | Every language: name, native name, ISO 639-1 / 639-3 codes |
| `src/constants/models.ts`         | Every model: name, organization, license, service, status, how it is called, and the languages it supports with the code it uses for each |
| `src/constants/services.ts`       | MT, ASR and TTS: labels, descriptions, page links, icons, and what real-time rounds ask for (`rate`, `rank`, `better`)                                                                                                                |
| `src/constants/domains.ts`        | The 6 domains: labels, descriptions and icons                                                                                                                              |
| `src/constants/app.ts`            | App name, tagline and the meaning of the name                                                                                                                              |

A language is offered for a service when at least one active model in `src/constants/models.ts` lists it; there is no separate switch. To keep one out anyway, add `disabledFor: ["asr"]` to the language. Language and domain ids are stored with every vote, so don't change them for existing entries.

To add a model, add an entry to `MODELS` in `src/constants/models.ts` with its languages and adapter. Its languages are then offered automatically. To stop using a model, set its `status` to `paused` or `retired`; don't delete it, or the votes it took part in stop counting.

Sample datasets live in `src/data/`, one folder each: a `dataset.json` (name, languages and English prompts) and the model outputs in each target language. Each dataset appears by name in the translation page's Data dropdown, and a round on one of its prompts always shows its stored outputs. Custom text goes to the models, or, with no models connected, gets two placeholder versions that say what they stand in for, e.g. "Placeholder translation of a 12 word text from English into Amharic." See `src/data/health-smaple-data/README.md`, and run `npm run check:sample-data` after editing.

The speech pages use the default dataset's prompts, which are written in English. There they are machine-translated into the selected language (strongest NLLB model first) and, for ASR, spoken with MMS-TTS. Results are cached in `data/samples/`, so each sample is generated once.

## Architecture

How a round moves through the code: the evaluation workspaces call the battle API, which runs the models (Hugging Face, the model Space, or demo outputs), seals the round and records the vote; the leaderboard reads the same language, model and service catalogs.

[![Architecture diagram: evaluation arena UI, battle and voting backend, model inference, leaderboard, and the languages, models and samples catalogs](docs/gitdiagram-elena-ai-diagram.png)](docs/gitdiagram-elena-ai-diagram.png)

_Generated with [GitDiagram](https://gitdiagram.com/negasihaile/elena-ai). Click to open full size._

## Project layout

```
src/app/                  pages, API routes (src/app/api), icons, manifest
src/constants/            languages, services, domains, app name
src/constants/leaderboard/  the leaderboard: leaderboard-<date>.json, its schema and types
src/data/                 sample datasets (prompts and stored model outputs)
src/lib/api/              the API contract (types.ts) and the page's API client (client.ts)
src/lib/local-arena.ts    the API answered in the browser, for the static GitHub Pages build
src/components/eval/      evaluation UI: workspaces, language bar, output cards, waveform player, recorder
src/components/           site header, leaderboard filters, tab bars
src/lib/models.ts         which languages a model supports, and its code for each
src/lib/support.ts        which models and languages a request can use
src/lib/inference/        Hugging Face, Space and demo providers
hf-space/                 the Hugging Face Space that runs the models
src/lib/battle.ts         rounds and voting
src/lib/battle-token.ts   sealed round tokens
src/lib/store.ts          append-only vote ledger (JSON Lines)
src/lib/ratings.ts        Elo ratings from votes (used to build the leaderboard file)
src/lib/leaderboard.ts    leaderboard views from the constant, and the ratings shown after a vote
scripts/                  deploy, leaderboard build, data checks
src/lib/datasets.ts       reading the sample datasets
public/                   logo files
docs/                     README images
```

## API

The page gets all its data through one client, `src/lib/api/client.ts`, from this HTTP API (request and response types in `src/lib/api/types.ts`; errors are a non-2xx status with `{ "error": "…" }`):

| Request | Returns |
| --- | --- |
| `GET /api/datasets` | The sample datasets: id, name, source and target languages, number of prompts |
| `GET /api/datasets/:id` | One dataset with its prompts |
| `GET /api/datasets/:id/prompts/:prompt?lang=sw` | A prompt in a language, `{ text }` (machine-translated for the speech pages); add `&as=audio` for it spoken |
| `POST /api/battles` | Starts a round: `{ token, outputs, evaluations, origin }`, where `evaluations` (`{ rate, rank, better }`) says what the vote must include. JSON for translation (`task, text, source, target`, plus `dataset` and `prompt` for a dataset prompt) and TTS (`task, text, language`); multipart form data for speech recognition (`task=asr, language, audio`). Speech rounds also take `dataset` and `prompt`, so the dataset's `evaluations` apply |
| `POST /api/votes` | Records a vote (`token, domain`, plus `scores` if `evaluations.rate`, `ranking` if `evaluations.rank` and `winner` (`model_a` or `model_b`) if `evaluations.better`) and reveals the models |
| `GET /api/leaderboard?task=&domain=&from=&to=&lang=` | The rankings for those filters, from the leaderboard constant: `{ query, status, note, generated, rows, total, minVotes }` |

`origin` says where a round's outputs came from: `models`, `dataset` (stored outputs; these votes go to the demo vote ledger) or `placeholder` (no models connected; the text itself says it is a placeholder, e.g. "Placeholder translation of a 12 word text from English into Amharic.").

The app's own routes in `src/app/api` implement this API. To use a separate backend, implement the same API there and set `NEXT_PUBLIC_API_URL` to its address. The static GitHub Pages build has no server: `src/lib/local-arena.ts` answers the same requests in the browser, with votes kept in that browser.

## Logo files

All logo versions are generated from `public/logo.png` (orange wordmark on black):

| File                                                 | Use                                                              |
| ---------------------------------------------------- | ---------------------------------------------------------------- |
| `public/logo-wordmark.webp`, `public/logo-wordmark-white.webp` | Site header, light / dark mode: small WebP files (650×60, 3× the shown height) that load fast |
| `public/logo-wordmark.png`                           | Full-size wordmark, brand colour, transparent background         |
| `public/logo-wordmark-white.png`                     | Full-size wordmark, white, transparent background                |
| `public/logo-mark.png`, `public/logo-mark-white.png` | The "E" mark alone, transparent, brand colour / white            |
| `src/app/favicon.ico`, `src/app/icon.png`            | Browser tab icon                                                 |
| `src/app/apple-icon.png`                             | iPhone / iPad home screen                                        |
| `public/icon-192.png`, `public/icon-512.png`         | Installed app icons (`src/app/manifest.ts`)                      |
| `src/app/opengraph-image.png`                        | Link previews when the site is shared                            |

## Next steps

- Move the vote ledger to Postgres (only `src/lib/store.ts` changes).
- Add rate limiting and sign-in to reduce vote spam.
- Rebuild the leaderboard from the real vote ledger on a schedule (`npm run build:leaderboard -- --votes …`).
- Add more domains, such as Culture, Business, Environment and Politics (a line each in `src/constants/domains.ts`).
- Add confidence intervals to the leaderboard.
- Replace the machine-translated samples with human-written sample sets per language.
