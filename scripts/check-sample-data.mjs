// Check the sample datasets in src/data: every folder with a dataset.json.
//
//   npm run check:sample-data            every dataset
//   npm run check:sample-data -- health  only these datasets (by id)
//
// Exits with 1 if anything is wrong.

import { access, readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = path.join(root, "src/data");
await import("./ts-hooks.mjs");
const { LANGUAGES } = await import(new URL("../src/constants/languages.ts", import.meta.url));
const { DOMAINS } = await import(new URL("../src/constants/domains.ts", import.meta.url));

const QUALITIES = new Set(["good", "fair", "poor"]);
const EVALUATIONS = new Set(["rate", "rank", "better"]);
const NOT_OUTPUTS = new Set(["dataset.json", "dataset.schema.json", "schema.json"]);
const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const domainIds = new Set(DOMAINS.map((d) => d.id));
const only = process.argv.slice(2);
const registry = await readFile(path.join(dataDir, "index.ts"), "utf8");

const readJson = async (file) => JSON.parse(await readFile(file, "utf8"));
const folders = (await readdir(dataDir, { withFileTypes: true })).filter((e) => e.isDirectory()).map((e) => e.name);

let failed = 0;
let checked = 0;
const seenIds = new Set();

for (const folder of folders) {
  const dir = path.join(dataDir, folder);
  const files = await readdir(dir);
  if (!files.includes("dataset.json")) continue;

  const problems = [];
  const fail = (msg) => problems.push(msg);
  let dataset;
  try {
    dataset = await readJson(path.join(dir, "dataset.json"));
  } catch (err) {
    fail(`dataset.json is not valid JSON: ${err.message}`);
  }
  if (only.length && !only.includes(dataset?.id)) continue;
  checked++;

  if (dataset) {
    // The dataset itself
    if (!ID.test(dataset.id ?? "")) fail(`"id" must be lowercase words joined by hyphens`);
    else if (seenIds.has(dataset.id)) fail(`another dataset already has the id "${dataset.id}"`);
    seenIds.add(dataset.id);
    if (!dataset.name?.trim()) fail(`"name" is empty (it is shown in the Data dropdown)`);
    if (dataset.task !== "translation") fail(`"task" must be "translation"`);
    const evaluations = dataset.evaluations ?? {};
    for (const [action, on] of Object.entries(evaluations)) {
      if (!EVALUATIONS.has(action)) fail(`"evaluations" has an unknown action "${action}"`);
      if (![true, false, null].includes(on)) fail(`"evaluations.${action}" must be true, false or null`);
    }
    if (![...EVALUATIONS].some((action) => evaluations[action] === true)) fail(`"evaluations" needs "rate", "rank" or "better" set to true, or there is nothing to evaluate`);
    const source = LANGUAGES.find((l) => l.code === dataset.source);
    if (!source?.services.mt) fail(`"source" "${dataset.source}" is not a language offered for translation`);
    if (!registry.includes(`"./${folder}"`)) fail(`not registered: import it in src/data/index.ts and add it to DATASETS`);

    // Prompts
    const prompts = Array.isArray(dataset.prompts) ? dataset.prompts : [];
    if (!prompts.length) fail(`"prompts" is empty`);
    const promptIds = new Set();
    prompts.forEach((p, i) => {
      const at = `prompts[${i}]`;
      if (!ID.test(p?.id ?? "")) fail(`${at}: "id" must be lowercase words joined by hyphens`);
      else if (promptIds.has(p.id)) fail(`${at}: duplicate id "${p.id}"`);
      promptIds.add(p?.id);
      if (!domainIds.has(p?.domain)) fail(`${at}: unknown domain "${p?.domain}"`);
      if (!p?.text?.trim()) fail(`${at}: empty text`);
    });

    for (const [code, ids] of Object.entries(dataset.asrPrompts ?? {})) {
      if (!LANGUAGES.find((l) => l.code === code)?.services.asr) fail(`"asrPrompts.${code}": not a language offered for speech recognition`);
      if (!ids.length) fail(`"asrPrompts.${code}" is empty`);
      for (const id of ids) if (!promptIds.has(id)) fail(`"asrPrompts.${code}": unknown prompt id "${id}"`);
    }

    // Targets and their outputs files
    const targets = Array.isArray(dataset.targets) ? dataset.targets : [];
    const outputFiles = files.filter((f) => f.endsWith(".json") && !NOT_OUTPUTS.has(f)).map((f) => f.replace(/\.json$/, ""));
    for (const code of outputFiles) if (!targets.includes(code)) fail(`${code}.json is not in "targets", so it is never used`);

    for (const code of targets) {
      const at = `${code}.json`;
      const lang = LANGUAGES.find((l) => l.code === code);
      if (!lang?.services.mt) fail(`${at}: "${code}" is not a language offered for translation`);
      else if (lang.bridge && source?.bridge) fail(`${at}: ${source.name} → ${lang.name} is never a valid round`);
      if (code === dataset.source) fail(`${at}: same language as the source`);
      if (!outputFiles.includes(code)) {
        fail(`${at}: listed in "targets" but the file is missing`);
        continue;
      }

      let doc;
      try {
        doc = await readJson(path.join(dir, at));
      } catch (err) {
        fail(`${at}: not valid JSON: ${err.message}`);
        continue;
      }
      if (doc.language !== code) fail(`${at}: "language" is "${doc.language}", expected "${code}"`);
      if (doc.source !== dataset.source) fail(`${at}: "source" must be "${dataset.source}", like the dataset`);
      if (!["unreviewed", "reviewed"].includes(doc.review?.status)) fail(`${at}: "review.status" must be "unreviewed" or "reviewed"`);

      // Demo recordings: known prompts, two or more files each, all in public/
      for (const [id, recordings] of Object.entries(doc.audio ?? {})) {
        if (!promptIds.has(id)) fail(`${at}: audio: unknown prompt id "${id}"`);
        if (recordings.length < 2) fail(`${at}: audio: ${id}: needs at least 2 recordings`);
        for (const file of recordings) await access(path.join(root, "public", file)).catch(() => fail(`${at}: audio: ${id}: public${file} is missing`));
      }
      // Recordings to transcribe, with two or more transcripts each
      for (const [id, { audio, outputs }] of Object.entries(doc.transcripts ?? {})) {
        if (!promptIds.has(id)) fail(`${at}: transcripts: unknown prompt id "${id}"`);
        if (!(outputs?.length >= 2)) fail(`${at}: transcripts: ${id}: needs at least 2 outputs`);
        await access(path.join(root, "public", String(audio))).catch(() => fail(`${at}: transcripts: ${id}: public${audio} is missing`));
      }

      const samples = doc.samples ?? {};
      for (const id of Object.keys(samples)) if (!promptIds.has(id)) fail(`${at}: unknown prompt id "${id}"`);
      for (const id of promptIds) {
        const outputs = samples[id];
        if (!outputs) {
          fail(`${at}: ${id}: missing`);
          continue;
        }
        if (!Array.isArray(outputs) || outputs.length < 2) {
          fail(`${at}: ${id}: needs at least 2 outputs`);
          continue;
        }
        const texts = new Set();
        const models = new Set();
        outputs.forEach((o, i) => {
          const where = `${at}: ${id}[${i}]`;
          if (typeof o?.text !== "string" || !o.text.trim()) return fail(`${where}: empty text`);
          if (o.text !== o.text.trim() || /\s{2,}|[\n\r\t]/.test(o.text)) fail(`${where}: line breaks or extra spaces`);
          if (texts.has(o.text)) fail(`${where}: same text as another output`);
          texts.add(o.text);
          if (o.model !== undefined) {
            if (typeof o.model !== "string" || !o.model.trim()) fail(`${where}: "model" must be a model id or name`);
            else if (models.has(o.model)) fail(`${where}: model "${o.model}" already has an output here`);
            models.add(o.model);
          }
          if (!QUALITIES.has(o.quality)) fail(`${where}: quality must be good, fair or poor`);
          if (o.quality !== "good" && !o.note?.trim()) fail(`${where}: a ${o.quality} output needs a note saying what is wrong`);
        });
        if (!outputs.some((o) => o?.quality === "good")) fail(`${at}: ${id}: no good output`);
      }
    }

    if (!problems.length) {
      console.log(`✓ ${folder} (${dataset.id}): "${dataset.name}", ${prompts.length} prompts, ${targets.length} target languages`);
      continue;
    }
  }
  failed++;
  console.log(`✗ ${folder}\n${problems.map((p) => `    ${p}`).join("\n")}`);
}

if (!checked) console.log(only.length ? `No dataset with id ${only.join(", ")}.` : "No datasets found.");
console.log(`\n${checked - failed}/${checked} datasets OK`);
process.exit(failed || !checked ? 1 : 0);
