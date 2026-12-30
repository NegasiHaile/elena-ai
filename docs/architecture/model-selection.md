# Model selection architecture

Status: proposed. The models file and languages that follow it are built; the rest is not.

This describes how ELENAU AI decides which languages are offered, which models answer each request, and how votes become a ranking. This is the detail behind the selection and ranking parts of the [overall architecture](README.md). The model catalog drives everything: adding a model switches on the languages it supports, and each request is answered only by models that support its exact source and target language.

## Overview

```mermaid
flowchart TD
  R[Models and languages<br/>constants] --> C[Offered languages]
  C --> P[Language pickers]
  C --> E
  Q[Request: source, target, text] --> E[1. Eligible: active and supports source to target]
  E --> H[2. Available: not in an outage]
  H --> S[3. Select 2 models, weighted by vote coverage]
  S --> I[4. Run in parallel, replace failures]
  I --> B[5. Shuffle slots, save the round]
  B --> V[6. Vote, then reveal names]
  V --> D[(Rounds and votes)]
  D -->|vote counts| S
  D -->|scheduled| L[Bradley-Terry leaderboard]
```

## 1. Languages come from models

A language is offered when an active model in `src/constants/models.ts` lists it. This part is built: `languages.ts` works out each language's services from the models.

Never delete a model that has votes: votes it took part in would stop counting, including for its opponents. Set it to `retired` instead.

### Language pairs, not just languages

Translation support belongs to a pair. If one model covers English and Amharic and another covers English and Zulu, all three languages are on, but Amharic to Zulu has no model. The pickers therefore depend on each other:

- `languagesFor(service)`: languages an active model supports (built).
- `targetsFor(source)`: targets that an active model supports from this source (to build).
- The swap button is disabled when the reverse direction has no model (to build).
- The existing rule stays: at least one side must be African.

The server repeats the check on every request. The pickers are a convenience, not the enforcement.

### What happens as models are added

| Active models for a pair | The pair is | A round shows |
| --- | --- | --- |
| 0 | not offered | nothing |
| 1 | offered, rating only | 1 output, stars, no comparison |
| 2 or more | ranked | 2 models |

Example: Lesan is added first, supporting English, Amharic and Tigrinya. Those pairs open as rating only. Google Translate is added next. The pairs both support become ranked, and Google's other African languages open as rating only.

The interface should label rating-only pairs, so people know their stars don't produce a ranking.

An outage does not switch a language off. The pair stays listed and the round returns "temporarily unavailable". Only a status change alters which languages are offered.

## 2. Selecting models for a request

Selection is one pure function, used by both the server (`battle.ts`) and the static demo (`local-arena.ts`):

```ts
selectModels({ eligible, pairCounts, size, random }): { models: string[]; probability: number }
```

1. **Eligible.** Active models that support this task and this exact source and target.
2. **Available.** Drop models in an outage: for example, 3 failures in a row removes a model for 5 minutes, then one trial request decides whether it returns.
3. **Size.** Always 2, like Arena, or 1 when only one model supports the pair (built). Rounds on a sample dataset don't use selection: they show every output the dataset has.
4. **Weight each possible set.** With `n(a,b)` = earlier votes comparing models a and b on this language pair:

   ```
   gain(a,b) = 1/sqrt(n(a,b) + 1) - 1/sqrt(n(a,b) + 2)
   score(S)  = sum of gain over the pairs of models in S
   P(S)      = 0.8 * score(S) / total score  +  0.2 / number of sets
   ```

   Under-compared models are picked more often. The 0.2 share keeps every set possible. With no votes yet, this is a uniform random choice.
5. **Draw one set** and record its probability.

Five models make only 10 pairs, and 20 models 190, so all of them can be listed and the probabilities are exact.

Ratings, organization and speed never affect selection. The person is never told which models were considered.

### Failures

If a model fails or times out, draw a replacement with the same weights from the remaining available models, keeping the outputs that succeeded. If fewer than 2 succeed where 2 or more were eligible, return an error and don't fall back to a rating-only round. Save the original selection, the failures and the models finally shown. Otherwise an unreliable model just appears less often and nobody sees why.

### Domain

People choose the domain when they vote, after the models have run, so selection can't balance by domain. Balancing it would mean asking for the domain before the round.

## 3. Rounds and evaluations

Selection needs vote counts shared across server instances. Votes are currently a local file, which on Vercel is temporary, so a database comes first. The tables are in [schema.sql](schema.sql).

- An evaluation and its `pair_counts` update are written in one transaction.
- Only evaluations of rounds with origin `models` count, and excluded ones don't.
- `round_models` records every call, including failures and replacements.
- Rounds without an evaluation are kept, because they show where people give up.
- The browser gets only the round id and the outputs until the vote.

## 4. From votes to rankings

Replace replayed Elo with Bradley-Terry, fitted over all votes at once. Elo depends on the order votes arrived and keeps fluctuating at a fixed K; Bradley-Terry does neither. Scores can still be shown on the familiar 1000-based scale.

- Live rounds collect a `winner`, as Arena does: `model_a` or `model_b`. We leave out Arena's `tie` and `both_bad`, so every live vote says which is better. A round without a winner uses its order, and one without an order uses the stars: more is a win, equal is a tie (half a win each).
- Fit per language pair, and refit on a schedule.
- Show a confidence interval, bootstrapped by round and not by comparison, since the comparisons in one vote are not independent when it ranks more than two models.
- Models whose intervals overlap should not be presented as clearly ranked.
- Weight comparisons by the inverse of their selection probability when combining views, so the selector's choices don't shape the score. Rounds with a replacement have only an approximate probability; check that leaving them out doesn't change the ranking.

## 5. How this compares with Arena (LMArena)

| Topic | Arena | Here |
| --- | --- | --- |
| Selection | Policy: typically uniform, with adjustments. The 2024 paper also describes weighting by expected reduction in uncertainty | Weighted by vote coverage |
| Eligibility | One large general pool | Filtered by exact language pair |
| Outage | Excluded from selection (FastChat code) | Same, automatic |
| Round | 2 models | Same for live rounds; any number for sample datasets |
| Score | Bradley-Terry, reweighted for selection probability | Same |
| New models | At least 1,000 votes before listing | Listed as provisional; threshold to be set |

"The Leaderboard Illusion" (2025) criticised Arena for very uneven selection rates and for retiring models silently. This design answers that by recording every probability, keeping retired models visible, and allowing publication of how often each model is shown.

### Why not Arena's full formula

We simulated both with 5 models of varied strength. Errors are in rating points; lower is better.

| Setup, after 300 rounds | Bradley-Terry error | Elo error |
| --- | --- | --- |
| 2 models per round, uniform (today's selection) | 25 | 32 |
| 2 or 3 per round, uniform | 20 | 36 |
| 3 per round, uniform | 17 | 37 |
| 3 per round, Arena-style weighting | 17 | 37 |
| 3 per round, coverage weighting | 17 | 37 |

Weighting did not improve accuracy at this size. Three outputs and Bradley-Terry did. We still use two per live round, for a quicker and simpler choice, so a reliable ranking needs more votes. Weighting does help a new model: after 300 rounds among 4 models, a fifth reached 50 votes in 58 rounds, against about 100 with uniform selection. Coverage weighting did this as well as the full formula, without needing ratings at request time.

These are simulated voters who follow the Bradley-Terry assumptions, so treat the numbers as a guide.

## 6. Known issues in the current code

- **Few speech models.** 25 of 43 ASR languages and 28 of 30 TTS languages have one model, so they can't be ranked yet whatever the selector does.

## Sources

- [Chatbot Arena paper](https://arxiv.org/html/2403.04132)
- [Arena leaderboard policy](https://arena.ai/blog/policy/)
- [FastChat battle selection code](https://github.com/lm-sys/FastChat/blob/main/fastchat/serve/gradio_block_arena_anony.py)
- [The Leaderboard Illusion](https://arxiv.org/html/2504.20879)
- [Lesan paper](https://arxiv.org/abs/2112.08191): Amharic, Tigrinya and English, as of 2021
- [Google Cloud Translation languages](https://docs.cloud.google.com/translate/docs/languages)
