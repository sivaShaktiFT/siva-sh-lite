import assert from "node:assert/strict";
import { chmod, mkdtemp, rename, rm } from "node:fs/promises";
import { join } from "node:path";
import { browserFiles, documentHtml } from "./assets";
import { readLibrary } from "./data/snapshot";
import { buildDictionary } from "./research/build";
import { buildReadings } from "./static/data";
import { buildPages } from "./static/pages";
import { siteOrigin } from "./ui/metadata";
import { buildSearch, searchWorkerPlugin } from "./static/search-build";

const args = process.argv.slice(2).filter((arg) => arg !== "--");
const base = (args[0] ?? "--base=/").slice("--base=".length).replace(/\/$/, "");
assert(
  !args.length ||
    (args.length === 1 &&
      args[0]?.startsWith("--base=/") &&
      /^(\/[\w-]+)*$/.test(base)),
  "Usage: bun run build --base=/siva-sh-lite/",
);
const root = join(import.meta.dir, "../..");
const origin = new URL(
  process.env.SITE_ORIGIN ||
    (base ? "https://sivashaktift.github.io" : siteOrigin),
);
const site = "https://" + origin.host + base;
const out = await mkdtemp(join(root, ".lite-build-"));
const dist = join(root, "dist");
try {
  const library = readLibrary(join(root, "sangrah"));
  const files = await browserFiles("static/client.ts", base);
  const shell = documentHtml(undefined, base, site);
  const worker = await Bun.build({
    entrypoints: [join(import.meta.dir, "static/search-worker.ts")],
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
  await buildPages(library, out, base, site);
  // Also let the client resolve local identifiers and custom verse ranges.
  await Bun.write(join(out, "404.html"), shell);
  await Bun.write(join(out, ".nojekyll"), "");
  const offline = await Bun.build({
    entrypoints: [join(import.meta.dir, "static/offline.ts")],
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
  await chmod(out, 0o755);
  await rm(dist, { recursive: true, force: true });
  await rename(out, dist);
  console.log(
    `Static site · ${library.info.works} works · ${library.info.records} verses · dist/ mounted at ${base}/`,
  );
} finally {
  await rm(out, { recursive: true, force: true });
}
