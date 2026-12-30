# Health sample data

A sample dataset for the translation page: 17 clinical prompts in English
(prescriptions with drug names and doses, test results, patients describing
symptoms, procedures) and model outputs for them in 15 languages. Medical
terms, numbers and units are where translation most often fails.

When this dataset is selected under **Data**, every round shows its outputs,
whether real models are connected (Vercel) or not (GitHub Pages). Custom text
is translated by the models.

This is demo data, not a constant: it will be replaced by real model outputs.

## Files

| File | What it holds |
| --- | --- |
| `dataset.json` | The dataset's id, name (shown in the Data dropdown), description, source language, target languages and prompts. Format: `dataset.schema.json`. |
| `<code>.json` | Model outputs in one target language, e.g. `sw.json`. Format: `schema.json`. |
| `index.ts` | Loads the above for the app. Each outputs file is its own small chunk, loaded only when its language is needed. |

Editors that read `"$schema"` check a file as you type.

### dataset.json

```jsonc
{
  "$schema": "./dataset.schema.json",
  "id": "health",                    // used in URLs and API requests; don't change it
  "name": "Health sample data",      // shown in the Data dropdown
  "description": "…",
  "task": "translation",
  "source": "en",                    // language the prompts are written in
  "targets": ["af", "am", …],        // languages with an outputs file
  "evaluations": {                   // what people are asked for; at least one must be true
    "rate": true,                    // give each output 1–5 stars
    "rank": true,                    // put the outputs in order, best to worst
    "better": false                  // choose the better one; only in rounds with two outputs
  },
  "asrPrompts": {                    // optional: the only prompts speech recognition offers in a language
    "ar": ["amoxicillin-pneumonia"]  // languages not listed offer every prompt
  },
  "prompts": [
    {
      "id": "amoxicillin-pneumonia", // stable: outputs are keyed by it; never reuse one
      "domain": "health",            // a domain id from src/constants/domains.ts
      "text": "Take your antibiotics …",
      "note": "…"                    // optional, for editors (e.g. where a dose comes from); never shown
    }
  ]
}
```

Keep each prompt under the TTS limit (100 words) and doses realistic: the
speech pages use these prompts too.

### Outputs files

```jsonc
{
  "$schema": "./schema.json",
  "language": "sw",            // target language code, same as the file name
  "source": "en",              // same as the dataset's source
  "review": {
    "status": "unreviewed",    // "reviewed" once a fluent speaker has checked it
    "by": "Name",              // optional: who reviewed it
    "date": "2026-12-12",      // optional
    "note": "…"                // optional: anything a reviewer should know
  },
  "audio": {                   // optional: demo recordings for text to speech, files in public/
    // key: a prompt id; slot order: Model A, Model B
    "amoxicillin-pneumonia": ["/demo-audios/ar/health-sample/task-01-mode-A.mp3", "…-B.mp3"]
  },
  "transcripts": {             // optional: demo recordings for speech recognition
    // key: a prompt id; "audio" is played as the clip, "outputs" are the transcripts
    "amoxicillin-pneumonia": {
      "audio": "/demo-audios/ar/health-sample/task-01-mode-A.mp3",
      "outputs": [{ "text": "…", "quality": "good" }, { "text": "…", "quality": "poor", "note": "…" }]
    }
  },
  "samples": {
    // key: a prompt id from dataset.json
    "amoxicillin-pneumonia": [
      // slot order: Model A, Model B, Model C, … Add as many models as you like (at least 2)
      { "text": "…", "model": "nllb-200-3.3b", "quality": "good" },
      { "text": "…", "quality": "fair", "note": "Leaves 'pneumonia' in English." },
      { "text": "…", "quality": "poor", "note": "Says twice a day instead of three times." }
    ]
  }
}
```

- `evaluations` in `dataset.json` applies on all three pages. The speech pages run
  models on the prompts (two per round), so with one model for a language there
  is nothing to put in order and it asks for stars.
- `quality` (`good`, `fair` or `poor`) and `note` document the data. Voters
  never see them, and they don't affect the leaderboard. A `fair` or `poor`
  output needs a `note` saying what is wrong with it.
- `model` (optional) says which model wrote the output: an id from
  `src/constants/models.ts`, or any other name, such as `"Lesan v2"`. It is
  revealed after the vote. Outputs without it get a random model's name in
  every round. A model can have only one output per prompt.
- Every round on a prompt shows all of its outputs. (Live rounds, on custom
  text, always compare two models.)
- To add a language: add its outputs file and its code to `targets`.

## How the app uses it

Only the API side reads `src/data` (through `src/lib/datasets.ts`); the page calls the API (see the API section of the main README):

- `GET /api/datasets` lists the datasets (id, name, languages, number of
  prompts). The eval pages open on custom input, fetch this list, and move
  to the first dataset's first prompt when it arrives (unless the person has
  already started on their own input).
- `GET /api/datasets/<id>` returns one dataset with its prompts. The
  translation page fetches it when someone picks the dataset under Data.
- `GET /api/datasets/<id>/prompts/<prompt>?lang=…` gives a prompt in another
  language (or, with `&as=audio`, spoken) for the speech pages.
- `POST /api/battles` with `"dataset"` and `"prompt"` ids answers from the
  dataset instead of running models (422 if it has no outputs in that
  direction). Votes on these rounds go to the demo leaderboard, since the
  outputs were not produced live.
- Picking a language, on either side, that the selected dataset has no outputs
  for switches to custom text.
- The static GitHub Pages build has no server: `src/lib/local-arena.ts` does
  the same in the browser.

To add another dataset, make a folder like this one, export it from its
`index.ts` and add it to `DATASETS` in `src/data/index.ts`. It then appears in
the Data dropdown.

## Checking

```bash
npm run check:sample-data            # every dataset
npm run check:sample-data -- health  # only these (by id)
```

The check confirms the dataset's details, that prompt ids are unique and
domains exist, and that every target language has an outputs file covering
every prompt with at least 2 outputs (at least one `good`, no line breaks or repeated
spaces, a note on each `fair` or `poor` one). It also confirms the folder is
registered in `src/data/index.ts`.

The current outputs were written for the demo, not by professional
translators, and none are reviewed yet. Have a fluent speaker check a
language before relying on it, then set `review.status` to `"reviewed"`.
