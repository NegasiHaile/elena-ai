-- ELENAU AI: proposed database schema (PostgreSQL). The same records as
-- templates/database, which are easier to read. See README.md in this folder.
--
-- Models, languages and domains are constants in the code (src/constants), not
-- tables. Columns such as model_id, source_code and domain_id hold their ids,
-- and the app checks them against the constants before saving.

-- ── 1. Rounds and evaluations: what happened ────────────────────────────────

-- An anonymous person: a random id kept in their browser. No personal details.
create table evaluators (
  id         uuid primary key,
  created_at timestamptz not null default now()
);

create table rounds (
  id               uuid primary key,
  task             text not null check (task in ('translation', 'asr', 'tts')),
  source_code      text,                      -- translation only
  target_code      text not null,
  input            text,                      -- text, or an audio path for asr
  origin           text not null check (origin in ('models', 'dataset', 'placeholder')),
  dataset_id       text,                      -- the sample dataset and prompt the input came from,
  prompt_id        text,                      -- by their ids in src/data. Null for people's own input
  -- What the round asked for, as in the constants: {"rate": false, "rank": false, "better": true}
  evaluations      jsonb not null,
  selector_version text not null,
  probability      double precision not null check (probability > 0 and probability <= 1),
  created_at       timestamptz not null default now(),
  check ((task = 'translation') = (source_code is not null)),
  check ((dataset_id is null) = (prompt_id is null)),
  check (origin <> 'dataset' or dataset_id is not null),
  check (evaluations @> '{"rate": true}' or evaluations @> '{"rank": true}' or evaluations @> '{"better": true}')
);

-- Every model call in a round, including failures.
create table round_models (
  round_id       uuid not null references rounds (id),
  model_id       text not null,               -- an id from src/constants/models.ts
  is_replacement boolean not null default false,
  status         text not null check (status in ('succeeded', 'failed', 'timeout')),
  slot           text check (slot ~ '^[A-Z]+$'), -- 'A', 'B'; more on dataset rounds. Null if never shown
  latency_ms     integer,
  model_version  text,                        -- if the provider reports one
  output         text,                        -- text, or an audio path for tts
  primary key (round_id, model_id),
  unique (round_id, slot),
  unique (round_id, slot, model_id),           -- target of evaluation_results
  check (slot is null or status = 'succeeded')
);

-- One submitted evaluation. Rows are never edited or deleted; a bad one is
-- excluded, so rankings can always be recomputed and checked.
create table evaluations (
  round_id        uuid primary key references rounds (id), -- one per round
  evaluator_id    uuid references evaluators (id),
  domain_id       text not null,             -- an id from the domain constants
  -- Arena's names. model_a = slot A, model_b = slot B. Null unless
  -- the round asked which is better.
  winner          text check (winner in ('model_a', 'model_b')),
  created_at      timestamptz not null default now(),
  excluded_at     timestamptz,
  excluded_reason text,
  check ((excluded_at is null) = (excluded_reason is null))
);
create index on evaluations (evaluator_id, created_at);

-- Stars and order: one row per output shown, in rounds that asked for either.
-- A round that only asked which is better has none; evaluations.winner says it all.
create table evaluation_results (
  round_id uuid not null references evaluations (round_id),
  slot     text not null,
  model_id text not null,
  rank     smallint check (rank >= 1),        -- 1 = best; null unless asked for
  rate     smallint check (rate between 1 and 5), -- stars; null unless asked for
  primary key (round_id, slot),
  unique (round_id, rank),
  check (rate is not null or rank is not null),
  -- The model must be the one that was really shown in that slot.
  foreign key (round_id, slot, model_id) references round_models (round_id, slot, model_id)
);
create index on evaluation_results (model_id);

-- How often two models were compared, for fair selection.
create table pair_counts (
  task     text not null,
  scope    text not null,                     -- 'en:am' for translation, 'am' for speech
  model_a  text not null,
  model_b  text not null,
  compared integer not null default 0,
  primary key (task, scope, model_a, model_b),
  check (model_a < model_b)
);

-- ── 2. Rankings: published results ──────────────────────────────────────────

-- Column names follow the leaderboard dataset Arena (LMArena) publishes.

create table leaderboard_snapshots (
  id           bigint generated always as identity primary key,
  method       text not null,                 -- 'bradley-terry-v1'
  data_until   timestamptz not null,          -- evaluations up to this time
  leaderboard_publish_date date               -- null until published
);

create table leaderboard_rows (
  snapshot_id    bigint not null references leaderboard_snapshots (id),
  task           text not null check (task in ('translation', 'asr', 'tts')),
  scope          text not null,               -- '*:*', 'en:am', 'am'
  category       text not null,               -- 'overall' or a domain id
  model_id       text not null,
  rank           integer check (rank >= 1),   -- null while provisional
  rank_lower     integer,                     -- best rank the evidence allows
  rank_upper     integer,                     -- worst rank the evidence allows
  rating         double precision not null,
  rating_lower   double precision not null,   -- 95% confidence interval
  rating_upper   double precision not null,
  variance       double precision not null,
  vote_count     integer not null,
  avg_rate       double precision,            -- average stars; null when none were given
  is_provisional boolean not null,
  primary key (snapshot_id, task, scope, category, model_id),
  check (rating between rating_lower and rating_upper),
  check (is_provisional = (rank is null)),
  check (rank between rank_lower and rank_upper)
);
