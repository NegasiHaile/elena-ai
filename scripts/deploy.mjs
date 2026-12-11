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
import { writeFileSync } from "node:fs";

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

function run(command) {
  console.log(`\n> ${command}`);
  const result = spawnSync(command, { stdio: "inherit", shell: true, env });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

run("npx next build");
// Stop GitHub Pages from running Jekyll, which would hide the _next/ folder.
writeFileSync("out/.nojekyll", "");

if (dryRun) {
  console.log(`\nBuilt out/ for https://${host}${basePath}/ (not published).`);
} else {
  run('npx gh-pages --dist out --dotfiles --message "Deploy static demo"');
  console.log(`\nPublished to the gh-pages branch. Live in a minute or two at https://${host}${basePath}/`);
}
