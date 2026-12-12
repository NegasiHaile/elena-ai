// Build the leaderboard: src/constants/leaderboard/leaderboard-<YYYY-MM-DD>.json,
// named with the date it is generated. The previous file is removed and
// src/constants/leaderboard/index.ts is pointed at the new one.
//
//   npm run build:leaderboard                              illustrative: from simulated votes
//   npm run build:leaderboard -- --votes data/votes.jsonl  measured: from a real vote ledger
//
// Ratings come from the app's own Elo (computeLeaderboard in src/lib/ratings.ts),
// one board per service × domain × language scope that has votes.

import "./ts-hooks.mjs";
import { readdir, readFile, rm, writeFile } from "node:fs/promises";

const { computeLeaderboard, INITIAL_RATING, K_FACTOR, MIN_VOTES } = await import("../src/lib/ratings.ts");
const { eligibleModels } = await import("../src/lib/support.ts");
const { getLanguage, languagesFor } = await import("../src/constants/languages.ts");
const { DOMAINS } = await import("../src/constants/domains.ts");
const { SERVICE_LIST } = await import("../src/constants/services.ts");

const DIR = new URL("../src/constants/leaderboard/", import.meta.url);
const generated = new Date();
const name = `leaderboard-${generated.toISOString().slice(0, 10)}.json`;
const flag = process.argv.indexOf("--votes");
const ledger = flag > 0 ? process.argv[flag + 1] : null;

const votes = ledger
  ? (await readFile(ledger, "utf8")).split("\n").filter((line) => line.trim()).map((line) => JSON.parse(line))
  : await simulate();

const data = {
  $schema: "./schema.json",
  status: ledger ? "measured" : "illustrative",
  note: ledger
    ? `Measured from ${votes.length.toLocaleString("en")} blind votes.`
    : "Built from simulated votes to show how the leaderboard reads. These numbers do not measure any model.",
  generated: generated.toISOString().replace(/\.\d+Z$/, "Z"),
  method: { rating: "elo", initial: INITIAL_RATING, k: K_FACTOR, minVotes: MIN_VOTES },
  services: Object.fromEntries(SERVICE_LIST.map((service) => [service.id, { domains: boards(service.task) }])),
};

await writeFile(new URL(name, DIR), format(data));
for (const old of await readdir(DIR)) {
  if (/^leaderboard-\d{4}-\d{2}-\d{2}\.json$/.test(old) && old !== name) await rm(new URL(old, DIR));
}
const index = new URL("index.ts", DIR);
const source = await readFile(index, "utf8");
const pointed = source.replace(/from "\.\/leaderboard-[^"]*\.json"/, `from "./${name}"`);
if (pointed === source && !source.includes(`"./${name}"`)) throw new Error("index.ts has no leaderboard JSON import to update");
await writeFile(index, pointed);
const count = Object.values(data.services).reduce(
  (n, s) => n + Object.values(s.domains).reduce((m, d) => m + Object.keys(d).length, 0),
  0,
);
console.log(`✓ ${data.status}: ${votes.length.toLocaleString("en")} votes → ${count} boards in src/constants/leaderboard/${name}`);

// ── Boards ──────────────────────────────────────────────────────────────────

/** Every domain ("all" first) × every language scope that has votes. */
function boards(task) {
  const own = votes.filter((v) => v.task === task);
  const domains = {};
  for (const domain of ["all", ...DOMAINS.map((d) => d.id)]) {
    const inDomain = own.filter((v) => domain === "all" || v.domain === domain);
    if (!inDomain.length) continue;
    const scopes = {};
    for (const scope of scopesOf(task, inDomain)) {
      const matching = inDomain.filter((v) => matches(task, scope, v.meta));
      const rows = computeLeaderboard(task, domain, matching)
        .filter((r) => r.votes > 0)
        .map(({ model, rating, votes, wins, comparisons, firstPlace, avgScore }) => ({
          model: model.id,
          rating,
          votes,
          wins,
          comparisons,
          firstPlace,
          avgScore,
        }));
      if (rows.length) scopes[scope] = { votes: matching.length, rows };
    }
    domains[domain] = scopes;
  }
  return domains;
}

/** Scope keys: translation "source:target", speech "language"; "*" means any. */
function scopesOf(task, list) {
  const keys = new Set([task === "translation" ? "*:*" : "*"]);
  for (const { meta } of list) {
    if (task === "translation") ["*:" + meta.target, meta.source + ":*", meta.source + ":" + meta.target].forEach((k) => keys.add(k));
    else keys.add(meta.language);
  }
  return [...keys].sort(byScope);
}

function matches(task, scope, meta) {
  if (task !== "translation") return scope === "*" || meta.language === scope;
  const [from, to] = scope.split(":");
  return (from === "*" || meta.source === from) && (to === "*" || meta.target === to);
}

/** "*" scopes first, then by language code. */
function byScope(a, b) {
  const wild = (k) => -(k.match(/\*/g) ?? []).length;
  return wild(a) - wild(b) || a.localeCompare(b);
}

// ── Simulated votes (illustrative mode) ─────────────────────────────────────

/**
 * Seeded, so every run gives the same numbers. Covers the sample dataset's
 * languages only, to keep the file small. Each model gets a hidden strength
 * (plus a per-language and per-domain twist); a round picks 2–3 eligible
 * models, ranks them by strength plus noise and scores them 1–5.
 */
async function simulate() {
  const random = mulberry32(20261212);
  const gauss = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
  const pick = (weighted) => {
    let r = random() * weighted.reduce((n, [, w]) => n + w, 0);
    return weighted.find(([, w]) => (r -= w) < 0)?.[0] ?? weighted.at(-1)[0];
  };
  const twist = new Map();
  const strength = (id, key, spread) => {
    const k = `${id}|${key}`;
    if (!twist.has(k)) twist.set(k, gauss() * spread);
    return twist.get(k);
  };

  const dataset = JSON.parse(await readFile(new URL("../src/data/health-smaple-data/dataset.json", import.meta.url), "utf8"));
  const big = new Set(dataset.targets);
  const domains = DOMAINS.map((d) => [d.id, d.id === "health" ? 6 : d.id === "general" ? 5 : d.id === "education" ? 3 : 1]);
  const ROUNDS = { translation: 6000, asr: 3500, tts: 2500 };
  const end = Date.parse(new Date().toISOString().slice(0, 10));
  const out = [];

  for (const { id: service, task } of SERVICE_LIST) {
    // The sample dataset's 15 languages, translated from English: the leaderboard's busiest views.
    const en = getLanguage("en");
    const contexts =
      task === "translation"
        ? dataset.targets.map((code) => [{ source: en, target: getLanguage(code) }, 1])
        : languagesFor(service).filter((l) => big.has(l.code)).map((language) => [{ language }, 1]);
    const usable = contexts.filter(([ctx]) => eligibleModels(task, ctx).length);

    for (let i = 0; i < ROUNDS[task]; i++) {
      const ctx = pick(usable);
      const domain = pick(domains);
      const lang = task === "translation" ? `${ctx.source.code}:${ctx.target.code}` : ctx.language.code;
      const pool = eligibleModels(task, ctx).sort(() => random() - 0.5);
      const size = Math.min(pool.length, 2 + Math.floor(random() * 2));
      const quality = pool.slice(0, size).map((m) => ({
        id: m.id,
        q: strength(m.id, "", 0.6) + strength(m.id, lang, 0.35) + strength(m.id, domain, 0.2) + gauss() * 0.7,
      }));
      quality.sort((a, b) => b.q - a.q);
      out.push({
        id: `sim-${task}-${i}`,
        task,
        domain,
        ranking: quality.map((m) => m.id),
        scores: Object.fromEntries(quality.map((m) => [m.id, Math.max(1, Math.min(5, Math.round(3.4 + m.q * 1.1)))])),
        meta: task === "translation" ? { source: ctx.source.code, target: ctx.target.code } : { language: ctx.language.code },
        createdAt: new Date(end - (ROUNDS[task] - i) * 60_000 * 20).toISOString(),
      });
    }
  }
  return out;
}

function mulberry32(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ── Output ──────────────────────────────────────────────────────────────────

/** Indented JSON with one row per line, so the file reads as a table. */
function format(value) {
  const rows = [];
  const text = JSON.stringify(
    value,
    (key, v) => (v && typeof v === "object" && !Array.isArray(v) && "rating" in v ? `\u0000${rows.push(JSON.stringify(v)) - 1}` : v),
    2,
  );
  return text.replace(/"\\u0000(\d+)"/g, (_, i) => rows[i].replace(/,"/g, ', "').replace(/":/g, '": ')) + "\n";
}
