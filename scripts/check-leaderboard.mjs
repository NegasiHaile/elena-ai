// Check the leaderboard file that src/constants/leaderboard/index.ts imports
// against the app: services,
// domains, language scopes and model ids all exist, and the numbers add up.
//
//   npm run check:leaderboard
//
// Exits with 1 if anything is wrong.

import "./ts-hooks.mjs";
import { readFile } from "node:fs/promises";

const { getLanguage } = await import("../src/constants/languages.ts");
const { DOMAINS } = await import("../src/constants/domains.ts");
const { SERVICE_LIST } = await import("../src/constants/services.ts");
const { getModel } = await import("../src/constants/models.ts");
const { inScope } = await import("../src/lib/support.ts");

const dir = new URL("../src/constants/leaderboard/", import.meta.url);
const name = (await readFile(new URL("index.ts", dir), "utf8")).match(/from "\.\/(leaderboard-\d{4}-\d{2}-\d{2}\.json)"/)?.[1];
if (!name) {
  console.error(`✗ src/constants/leaderboard/index.ts doesn't import a leaderboard-<YYYY-MM-DD>.json file`);
  process.exit(1);
}
const file = new URL(name, dir);
const problems = [];
const fail = (msg) => problems.push(msg);

let data;
try {
  data = JSON.parse(await readFile(file, "utf8"));
} catch (err) {
  console.error(`✗ ${name} is not valid JSON: ${err.message}`);
  process.exit(1);
}

if (!["illustrative", "measured"].includes(data.status)) fail(`"status" must be "illustrative" or "measured"`);
if (!data.note?.trim()) fail(`"note" is empty (it is shown on the leaderboard page)`);
if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(data.generated ?? "")) fail(`"generated" must be a UTC time, YYYY-MM-DDTHH:MM:SSZ`);
else if (!name.includes(data.generated.slice(0, 10))) fail(`the file name doesn't match "generated" (${data.generated.slice(0, 10)})`);
const minVotes = data.method?.minVotes;
if (data.method?.rating !== "elo" || !Number.isInteger(minVotes) || minVotes < 1) fail(`"method" must be elo with a whole minVotes ≥ 1`);

const domainIds = new Set(["all", ...DOMAINS.map((d) => d.id)]);
let boards = 0;

for (const [serviceId, service] of Object.entries(data.services ?? {})) {
  const info = SERVICE_LIST.find((s) => s.id === serviceId);
  if (!info) {
    fail(`unknown service "${serviceId}"`);
    continue;
  }
  const overall = info.task === "translation" ? "*:*" : "*";
  for (const [domain, scopes] of Object.entries(service.domains ?? {})) {
    const at = `${serviceId} › ${domain}`;
    if (!domainIds.has(domain)) fail(`${at}: unknown domain`);
    const all = scopes[overall];
    if (!all) fail(`${at}: no overall board ("${overall}")`);

    for (const [scope, board] of Object.entries(scopes)) {
      boards++;
      const where = `${at} › ${scope}`;
      checkScope(info, scope, where);
      if (all && board.votes > all.votes) fail(`${where}: more votes (${board.votes}) than the overall board (${all.votes})`);
      const seen = new Set();
      let previous = null;
      for (const row of board.rows ?? []) {
        const model = getModel(row.model);
        if (!model) fail(`${where}: unknown model "${row.model}"`);
        else if (model.service !== info.id) fail(`${where}: "${row.model}" is not a ${info.name} model`);
        if (seen.has(row.model)) fail(`${where}: "${row.model}" listed twice`);
        seen.add(row.model);
        for (const key of ["rating", "votes", "wins", "comparisons", "firstPlace"]) {
          if (!Number.isInteger(row[key])) fail(`${where} › ${row.model}: "${key}" must be a whole number`);
        }
        if (row.votes > board.votes) fail(`${where} › ${row.model}: more votes than the board`);
        if (row.wins > row.comparisons || row.firstPlace > row.votes) fail(`${where} › ${row.model}: wins or firstPlace too high`);
        if (row.avgScore !== null && !(row.avgScore >= 1 && row.avgScore <= 5)) fail(`${where} › ${row.model}: "avgScore" must be 1–5 or null`);
        // Ranked rows (enough votes) come first, best first.
        const ranked = row.votes >= minVotes;
        if (previous && ((ranked && !previous.ranked) || (ranked === previous.ranked && row.rating > previous.rating))) {
          fail(`${where}: rows are out of order at "${row.model}"`);
        }
        previous = { ranked, rating: row.rating };
      }
    }
  }
}

/** Translation "source:target", speech "language"; "*" for any. Languages must be offered for the service. */
function checkScope(info, scope, where) {
  const parts = info.task === "translation" ? scope.split(":") : [scope];
  if (parts.length !== (info.task === "translation" ? 2 : 1)) return fail(`${where}: scope must be ${info.task === "translation" ? `"source:target"` : "a language code"}`);
  const languages = parts.map((code) => (code === "*" ? null : getLanguage(code)));
  parts.forEach((code, i) => {
    if (code !== "*" && !languages[i]) fail(`${where}: unknown language "${code}"`);
    else if (languages[i] && !languages[i].services[info.id]) fail(`${where}: ${languages[i].name} isn't offered for ${info.name}`);
  });
  if (info.task === "translation" && languages[0] && languages[1] && !inScope("translation", { source: languages[0], target: languages[1] })) {
    fail(`${where}: this pair isn't offered`);
  }
}

if (problems.length) {
  console.error(`✗ ${name}: ${problems.length} problem${problems.length === 1 ? "" : "s"}`);
  for (const p of problems.slice(0, 50)) console.error(`  - ${p}`);
  if (problems.length > 50) console.error(`  … and ${problems.length - 50} more`);
  process.exit(1);
}
console.log(`✓ ${name}: ${data.status}, generated ${data.generated}, ${boards} boards OK`);
