# ELENAU AI architecture

Status: proposed. Built so far: `src/constants/models.ts`, and languages that follow it.

- This page: the parts of the system, what each owns, and how they connect.
- [templates/](templates): one filled-in example per file. **Start here**, with the list below.
- [schema.sql](schema.sql): the same records as PostgreSQL tables, for implementation.
- [model-selection.md](model-selection.md): how models are chosen and paired fairly.

## Templates

| Kept in | Template | What it is |
| --- | --- | --- |
| Constants in the code | [model.ts](templates/constants/model.ts) | A model, its languages and how to call it |
| | [language.ts](templates/constants/language.ts) | A language |
| | [domain.ts](templates/constants/domain.ts) | A topic, such as Health |
| | [dataset.ts](templates/constants/dataset.ts) | A sample dataset and its `evaluations` |
| | [service.ts](templates/constants/service.ts) | The services (MT, ASR, TTS) and the `evaluations` their real-time rounds ask for |
| Database | [evaluation-mt.ts](templates/database/evaluation-mt.ts) | A real-time translation evaluation: which one is better |
| | [evaluation-asr.ts](templates/database/evaluation-asr.ts) | A real-time speech-to-text evaluation |
| | [evaluation-tts.ts](templates/database/evaluation-tts.ts) | A real-time text-to-speech evaluation |
| | [evaluation-dataset.ts](templates/database/evaluation-dataset.ts) | An evaluation on a sample dataset: stars and an order |
| | [pair-count.ts](templates/database/pair-count.ts) | How often two models were compared |
| | [leaderboard.ts](templates/database/leaderboard.ts) | The leaderboard as stored, with model ids |
| | [stored-sample.ts](templates/database/stored-sample.ts) | Both kinds as they are really stored, table by table |
| Published | [leaderboard.ts](templates/published/leaderboard.ts) | The public leaderboard, with the same field names as Arena's dataset |

## The parts

```mermaid
flowchart TD
  subgraph Setup["Setup: constants in the code"]
    CAT[1. Catalog<br/>models, languages, domains]
    AV[2. Availability<br/>what is offered now]
  end
  subgraph Live["Live: runs on every request"]
    SEL[3. Selection<br/>choose and pair models]
    INF[4. Inference<br/>call the models]
    RV[5. Rounds and evaluations]
  end
  RANK[6. Ranking<br/>scheduled]
  SEC[(API keys<br/>environment)]

  CAT --> AV
  AV --> SEL
  SEL --> INF
  CAT --> INF
  SEC --> INF
  INF --> RV
  RV -->|comparison counts| SEL
  RV --> RANK
```

| Part | Question it answers | Owns | Must not know |
| --- | --- | --- | --- |
| 1. Catalog | What models and languages exist, and which supports which? | `src/constants/models.ts`, `languages.ts`, `domains.ts` | Key values |
| 2. Availability | What can people use now? | Nothing stored: worked out from the catalog | How models are called |
| 3. Selection | Which models answer this request? | `pair_counts` | Providers, keys, ratings, names |
| 4. Inference | What did each model return? | Adapters, timeouts, outage tracking | Evaluations, ratings |
| 5. Rounds and evaluations | What was shown, and what did people prefer? | `rounds`, `round_models`, `evaluations`, `evaluation_results`, `evaluators` | How ratings are computed |
| 6. Ranking | Which model is best, and how sure are we? | `leaderboard_snapshots`, `leaderboard_rows` | How models are called |

The "must not know" column is what keeps selection fair: the selector receives only model ids and comparison counts, so it cannot favour a company, a price or a current leader.

## How models and languages relate

Each model lists its languages, with the code it expects for each: Amharic is `am` to us and `amh_Ethi` to NLLB.

```ts
languages: { en: "eng_Latn", am: "amh_Ethi", ti: "tir_Ethi" }
```

A translation model works between any two of its languages. One that covers only some directions also lists them in `pairs`.

| To get | Use |
| --- | --- |
| One model by id | `getModel("nllb-200-3.3b")` |
| The active models of a service | `modelsFor("mt")` |
| The active models of a service for a language | `modelsForLanguage("asr", "am")` |
| The models for one request | `eligibleModels("translation", { source, target })` |
| The languages offered for a service | `languagesFor("tts")` |

The database stores only ids, and its tables relate like this:

```mermaid
erDiagram
  MODEL_CONSTANTS ||..o{ round_models : "model_id"
  LANGUAGE_CONSTANTS ||..o{ rounds : "source_code, target_code"
  DOMAIN_CONSTANTS ||..o{ evaluations : "domain_id"
  rounds ||--o{ round_models : called
  rounds ||--o| evaluations : receives
  evaluators ||--o{ evaluations : submits
  evaluations ||--o{ evaluation_results : contains
  round_models ||--o| evaluation_results : "judged in"
```

## Model ids and names

Every table stores the model's **id**. The name is written once, in `src/constants/models.ts`, and looked up when it is shown. A name can then be corrected or rebranded without touching any past evaluation.

| Field | Example | Purpose | Can change |
| --- | --- | --- | --- |
| `id` | `nllb-200-3.3b` | Identifies the model in every table | Never |
| `name` | NLLB-200 | Shown to people | Yes |
| `repo` | `facebook/nllb-200-3.3B` | What the provider calls it | Yes |

**Format:** `family-version-size`, using lower-case letters, digits, hyphens and dots, up to 64 characters.

- Good: `nllb-200-distilled-600m`, `whisper-large-v3`, `google-translate-nmt`, `lesan-mt`.
- Add the task when one model does two jobs: `seamless-m4t-v2-asr` and `seamless-m4t-v2-tts`.
- Leave out the host, status, date added and ranking. They change.
- A new version is a new model with a new id, because it needs its own rating. Never reuse an id.
- Services such as Google Translate can change without notice. Save the version in `round_models.model_version` when the API reports one, and create a new id when the provider announces a new model.

The 12 current ids already fit this format, so they stay as they are.

We use readable ids and not UUIDs because there are few models, we write each one by hand, and logs and exports stay understandable. Rounds and evaluators are created by the app in large numbers, so they use random UUIDs.

A readable id reveals the model. **Never send `model_id` to the browser before the evaluation is submitted**: send the round id and slots A, B and C only.

## Recording evaluations

| Table | One row per | Holds |
| --- | --- | --- |
| `rounds` | request | languages, input, dataset and prompt, what it asks for (`evaluations`), selection probability |
| `round_models` | model called | slot, success or failure, time taken, output |
| `evaluations` | submitted round | who (anonymous), domain, when, `winner` |
| `evaluation_results` | output given stars or a place | slot, model id, rank, rate (stars) |

**A real-time round** is one row in `evaluations`, and none in `evaluation_results`:

| round_id | domain_id | winner |
| --- | --- | --- |
| 7f3c… | `health` | `model_b` |

Joined to the models shown, it reads like Arena's data (`model_a`, `model_b`, `winner`):

```sql
select a.model_id as model_a, b.model_id as model_b, e.winner
from evaluations e
join round_models a on a.round_id = e.round_id and a.slot = 'A'
join round_models b on b.round_id = e.round_id and b.slot = 'B'
where e.winner is not null and e.excluded_at is null;
```

**A sample dataset round** with `rate` and `rank` on, English to Amharic, health. The person puts B first, then A, then C.

| round_id | slot | model_id | rank | rate |
| --- | --- | --- | --- | --- |
| 5b0e… | A | `google-translate-nmt` | 2 | 4 |
| 5b0e… | B | `lesan-mt` | 1 | 5 |
| 5b0e… | C | `nllb-200-3.3b` | 3 | 2 |

- **Rate** (1 to 5 stars) and **rank** are what a person gave. **Rating** is the computed leaderboard score, kept only in `leaderboard_rows`. Evaluations never store a rating, so the method can change and be rerun over all past data.
- The slot is kept so we can check whether people favour whichever output comes first.
- **What a round asks for is data.** Sample datasets set `evaluations: { rate, rank, better }` in `dataset.json`, for all three services. People's own text or audio uses each service's `realtime.evaluations` (`src/constants/services.ts`), now only `better`. A round with one output asks for stars, as there is nothing to compare. What isn't asked for is stored as null.
- They are saved with the round, in `rounds.evaluations`, when it starts. The page shows its controls from them and the API checks the vote against them, so changing one never affects a round in progress.
- **Winner** is the choice between two outputs, stored with Arena's names: `model_a` or `model_b`. `model_a` is the model in slot A and `model_b` the one in slot B, so the row joins to `round_models` for the names.
- The winner decides the result when there is one, then the rank, then the stars. Equal stars count as half a win each.
- Spam is excluded with a reason, not deleted.
- The database guarantees one evaluation per round, and that each result matches the model really shown in that slot. The API must also check that the answer has everything the round asked for: a winner, or a result for every shown output. Ranks must run 1, 2, 3 without gaps. Then it saves everything in one transaction.
- Inputs and outputs can contain personal or health details. Decide how long to keep them, and tell people before they submit.

## The reward: keep the output you choose

Status: built, in `src/lib/output-guard.ts`.

In a real-time round, copying (translation, speech to text) and downloading (text to speech) unlock only after the person submits which output is better, and only for that output:

| Service | Reward | Before submitting | After submitting, on the chosen output | On the other output |
| --- | --- | --- | --- | --- |
| Translation | Copy the translation | Not available | Available | Not available |
| Speech to text | Copy the transcription | Not available | Available | Not available |
| Text to speech | Download the audio | Not available (it can be played) | Available | Not available (it can be played) |

This gives people a reason to evaluate genuinely: they brought their own text or audio because they need the result, and the only one they can keep is the one they call better.

How it works:

- It belongs to `better`, so it applies wherever `evaluations.better` is on. Rounds without that choice (sample datasets, or a single output) hold nothing back.
- A locked text can be selected but not copied: the button, Ctrl+C, cut, the right-click menu and dragging are all stopped, with a message saying why.
- The other output stays readable or playable, so people can still compare.
- The decision is made on **Submit**. Until then the choice and the domain can change freely and nothing can be taken. After it the vote is saved, so a person takes one output at most.
- A downloaded file is named after the output (`audio-a.wav`), never the model.
- It is an incentive, not protection: the outputs are already in the browser, so developer tools, a screenshot or a recording get around it.

## The leaderboard

The leaderboard uses the field names of [Arena's public dataset](https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset): `model_name`, `organization`, `license`, `rating`, `rating_lower`, `rating_upper`, `variance`, `vote_count`, `rank`, `category` and `leaderboard_publish_date`. People who already work with Arena data can read ours the same way.

- **Stored and published are separate.** The database keeps `model_id`; the name, organization and license are looked up when publishing.
- **`category`** is `overall` or one of our domains.
- **Our additions:** the task and languages, `rank_lower` and `rank_upper`, `avg_rate` and `is_provisional`.
- **Rank range:** when two models' intervals overlap, neither is clearly better, so both show a range such as 1–2. A model's best possible rank is 1 plus the number of models whose whole interval lies above its own, as in the Chatbot Arena paper. The worst is the number of ranked models minus those whose whole interval lies below it.
- **Provisional:** a model with too few votes is listed without a rank.

## API keys

Keys are never written in the code, the database or the browser. They are environment variables on the host, such as `HF_TOKEN` or `LESAN_API_KEY`, and only the inference part reads them, on the server.

- Add each new variable to `.env.example`, without its value.
- Use separate keys for development and production.
- To rotate a key, change it on the host. No code changes.

## Turning things on and off

Languages follow models. A language appears when an active model lists it, so there is no second switch to keep in step. Changes are made in the code and go live with a deploy.

| To do this | Change |
| --- | --- |
| Launch a model and open its languages | `status: "active"` |
| Stop a model for now | `status: "paused"` |
| Stop a model for good, keeping its votes | `status: "retired"` |
| Drop one language from one model | remove it from the model's `languages` |
| Hide a language even though models support it | add the service to the language's `disabledFor` |

Outages are different. They are short, tracked while running and never change what is offered.

## A request, step by step

1. The page lists the offered languages. Choosing a source narrows the targets.
2. The API validates the request and looks up the models for that exact source and target.
3. Selection picks up to 3, favouring those compared least on that pair.
4. Inference finds each model's adapter, translates our language code into the model's, reads the key and calls it. Failures are replaced.
5. Outputs are shuffled and the round is saved. The browser gets the round id and the outputs, not the names.
6. The vote is saved, comparison counts in `pair_counts` go up in the same transaction, and the names are revealed.
7. On a schedule, Ranking recomputes scores from all votes and publishes a snapshot.

## Adding a model

Example: Lesan, then Google Translate.

1. Put the key in the host's environment: `LESAN_API_KEY`.
2. Add the model to `src/constants/models.ts` as `draft`, with its languages.
3. Write an adapter if the API is new.
4. Check that the provider's terms allow publishing comparisons.
5. Test each supported pair.
6. Set the model to `active`.

If Lesan supports English, Amharic and Tigrinya, those six directions open for star ratings. When Google Translate is added, every direction both support becomes a ranked comparison, and Google's other African languages open for star ratings.

## Code layout

```
src/constants/    models, languages, domains (catalog)
src/server/
  selection/      selectModels: pure function, no database or network
  inference/      adapters/, outage tracking
  rounds/         start a round, record an evaluation
  ranking/        Bradley-Terry, snapshots
  db/             schema, migrations
```

Each server folder exposes one `index.ts`, and other parts import only that. It stays one Next.js app: at this size, separate services would add cost with no benefit.

## Decisions

| Decision | Reason |
| --- | --- |
| Models, languages and domains are constants in the code | Every change is reviewed, pages need no query, and there are few of them. Changing one needs a deploy |
| Rounds, evaluations and rankings live in PostgreSQL | They grow with use and must survive restarts |
| The app checks ids before saving | The database can't check them against constants |
| A model id always means the same model version | Otherwise one rating covers two different models |

## Build order

1. **Catalog.** Models file and languages that follow it (done). Next: targets that depend on the chosen source.
2. **Rounds and evaluations.** Database, replacing the vote file and the sealed token.
3. **Selection.** Coverage weighting, replacements, outage tracking.
4. **Ranking.** Bradley-Terry with confidence intervals, on a schedule.
5. **Protection.** Rate limits and repeat-vote checks.

## Sources

- [OWASP: Secrets Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html)
- Selection and ranking sources are in [model-selection.md](model-selection.md#sources).
