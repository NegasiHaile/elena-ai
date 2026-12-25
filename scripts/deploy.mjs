// Build the static demo and publish it to GitHub Pages: `npm run deploy`.
//
// The site goes to the `gh-pages` branch of this repository's `origin` remote and is
// served at https://<owner>.github.io/<repo>/. GitHub Pages only serves files, so this
// build runs rounds in the browser with placeholder outputs and keeps votes in each
// visitor's browser (see src/lib/static.ts). The full app needs a Node server.
//
//   npm run deploy               build and publish
//   npm run deploy -- --dry-run  build only (output in out/)

import { execSync, spawnSync } from "node:child_process";
import { copyFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const dryRun = process.argv.includes("--dry-run");

// owner/repo from the origin remote, e.g. https://github.com/NegasiHaile/elena-ai.git
const remote = execSync("git remote get-url origin", { encoding: "utf8" }).trim();
const match = remote.match(/github\.com[:/]([^/]+)\/(.+?)(?:\.git)?$/);
if (!match) {
  console.error(`The origin remote (${remote}) is not a GitHub repository.`);
  process.exit(1);
}
const [, owner, repo] = match;
const host = `${owner.toLowerCase()}.github.io`;
// A repository named <owner>.github.io is served at the root; any other under /<repo>.
const basePath = repo.toLowerCase() === host ? "" : `/${repo}`;

const env = {
  ...process.env,
  NEXT_PUBLIC_STATIC: "1",
  NEXT_PUBLIC_BASE_PATH: basePath,
  SITE_URL: `https://${host}`,
  // Never let a local HF token or secret near a public build.
  HF_TOKEN: "",
  BATTLE_SECRET: "",
};

/**
 * The export writes each page's prefetch data as a nested file (mt/__next.mt/__PAGE__.txt),
 * but the browser asks for the flat name (mt/__next.mt.__PAGE__.txt). A Next.js server maps
 * one to the other; GitHub Pages can't, so prefetching 404s and every click waits on a full
 * fetch. Save a flat copy next to each nested file.
 */
function flattenSegmentFiles(root) {
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (!entry.isDirectory()) continue;
      if (entry.name.startsWith("__next.")) copyFlat(full, dir, entry.name);
      else walk(full);
    }
  };
  const copyFlat = (segmentDir, parent, prefix) => {
    for (const entry of readdirSync(segmentDir, { withFileTypes: true })) {
      const full = path.join(segmentDir, entry.name);
      const name = `${prefix}.${entry.name}`;
      if (entry.isDirectory()) copyFlat(full, parent, name);
      else copyFileSync(full, path.join(parent, name));
    }
  };
  walk(root);
}

/** The home page only redirects once the app's JavaScript has loaded; send visitors on at once. */
function instantHomeRedirect(root, target) {
  writeFileSync(
    path.join(root, "index.html"),
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>ELENAU AI</title>` +
      `<meta http-equiv="refresh" content="0; url=${target}"><link rel="canonical" href="${target}">` +
      `<script>location.replace(${JSON.stringify(target)} + location.search + location.hash)</script></head>` +
      `<body><a href="${target}">Continue to ELENAU AI</a></body></html>`,
  );
}

function run(command) {
  console.log(`\n> ${command}`);
  const result = spawnSync(command, { stdio: "inherit", shell: true, env });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

run("npx next build");
// Stop GitHub Pages from running Jekyll, which would hide the _next/ folder.
writeFileSync("out/.nojekyll", "");
flattenSegmentFiles("out");
instantHomeRedirect("out", `${basePath}/mt/`);

if (dryRun) {
  console.log(`\nBuilt out/ for https://${host}${basePath}/ (not published).`);
} else {
  run('npx gh-pages --dist out --dotfiles --message "Deploy static demo"');
  console.log(`\nPublished to the gh-pages branch. Live in a minute or two at https://${host}${basePath}/`);
}
