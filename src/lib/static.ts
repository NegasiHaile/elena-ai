/**
 * Static build for GitHub Pages (`npm run deploy`, see scripts/deploy.mjs).
 *
 * GitHub Pages only serves files, so in this build rounds run in the browser
 * (no model calls, no secrets): sample translations show the dataset's
 * prepared outputs, everything else gets placeholder outputs, and votes are
 * kept in the visitor's own browser (localStorage). Both values are fixed at build time.
 */
export const STATIC = process.env.NEXT_PUBLIC_STATIC === "1";

/** Path the site is served under, e.g. "/elena-ai" for <user>.github.io/elena-ai. Empty on a normal server. */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** A file from public/ with the base path in front (next/link adds it by itself; plain src attributes don't). */
export const asset = (path: string) => `${BASE_PATH}${path}`;
