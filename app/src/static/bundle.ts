import assert from "node:assert/strict";
import { join } from "node:path";
import { browserFiles, documentHtml } from "../assets";
import type { Library } from "../data/library";
import { buildDictionary } from "../research/build";
import { buildReadings } from "./data";
import { buildPages } from "./pages";
import { buildSearch, searchWorkerPlugin } from "./search-build";

export async function buildBundle(
  library: Library,
  out: string,
  web?: { base: string; site: string },
) {
  const base = web?.base ?? "";
  const files = await browserFiles("static/client.ts", base, !web);
  const shell = documentHtml(undefined, base, web?.site);
  const worker = await Bun.build({
    entrypoints: [join(import.meta.dir, "search-worker.ts")],
    target: "browser",
    format: "iife",
    minify: true,
    plugins: [searchWorkerPlugin],
  });
  assert(worker.outputs[0]);
  const search = new Uint8Array(await worker.outputs[0].arrayBuffer());
  await Bun.write(join(out, "search-worker.js"), search);
  const hash = new Bun.CryptoHasher("sha256");
  hash.update(library.info.source.revision).update(shell).update(search);
  for (const [name, file] of files) {
    hash.update(file.data);
    await Bun.write(join(out, name), file.data);
  }
  await buildDictionary(out);
  await buildReadings(library, out);
  await buildSearch(library, out);
  if (!web) {
    // The embedded server can resolve every deep link from one document.
    await Bun.write(join(out, "index.html"), shell);
    return;
  }
  await buildPages(library, out, base, web.site);
  // Also let the client resolve local identifiers and custom verse ranges.
  await Bun.write(join(out, "404.html"), shell);
  await Bun.write(join(out, ".nojekyll"), "");
  const offline = await Bun.build({
    entrypoints: [join(import.meta.dir, "offline.ts")],
    target: "browser",
    format: "iife",
    minify: true,
    define: {
      REVISION: JSON.stringify(hash.digest("hex")),
      SHELL_FILES: JSON.stringify([
        "index.html",
        "search-worker.js",
        "data/catalog.json",
        "sivagpt-emblem.svg?motion=reduce",
        ...Array.from(files.keys(), (key) => key.slice(1)).filter(
          (name) =>
            name !== "_lite/research-worker.js" &&
            name !== "opengraph-image.png",
        ),
      ]),
    },
  });
  assert(offline.outputs[0]);
  await Bun.write(join(out, "sw.js"), offline.outputs[0]);
}
