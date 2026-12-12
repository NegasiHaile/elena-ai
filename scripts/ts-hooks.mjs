// Let Node scripts import the app's TypeScript modules as the bundler does:
// "@/x" → src/x, and relative imports without an extension → .ts / index.ts.
// Node strips the types itself. Import this module before any .ts file.

import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const src = new URL("../src/", import.meta.url);

registerHooks({
  resolve(specifier, context, next) {
    let url = null;
    if (specifier.startsWith("@/")) url = new URL(specifier.slice(2), src);
    else if (/^\.{1,2}\//.test(specifier) && context.parentURL?.startsWith("file:")) url = new URL(specifier, context.parentURL);
    if (url && !/\.[cm]?[jt]sx?$|\.json$/.test(url.pathname)) {
      const file = fileURLToPath(url);
      const found = [".ts", ".tsx", "/index.ts"].map((ext) => file + ext).find(existsSync);
      if (found) return next(pathToFileURL(found).href, context);
    }
    return next(url && specifier.startsWith("@/") ? url.href : specifier, context);
  },
});
