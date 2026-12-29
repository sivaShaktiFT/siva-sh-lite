import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { BunPlugin } from "bun";

const root = join(import.meta.dir, "../../../sarvagya");
const tablesDir = join(root, "typescript/data");
const runtime = join(import.meta.dir, "runtime.ts");
export const dictionaryChunks = join(root, "data/chunks");

// Limit the browser adapter to this worker. Local Bun callers continue to
// use the same, unmodified Sarvagya distribution with Node's built-ins.
const browserRuntime: BunPlugin = {
  name: "sarvagya-runtime",
  setup(build) {
    build.onResolve({ filter: /^node:(fs|util)$/ }, () => ({
      path: runtime,
    }));
    build.onLoad(
      { filter: /[\\/]sarvagya[\\/]typescript[\\/]dist[\\/].*\.js$/ },
      ({ path }) => ({
        contents:
          `import { bytes as Buffer } from ${JSON.stringify(runtime)};\n` +
          readFileSync(path, "utf8"),
        loader: "js",
      }),
    );
  },
};

export async function researchWorker() {
  const tables: Record<string, string> = {};
  for (const name of readdirSync(tablesDir).sort())
    if (name.endsWith(".json"))
      tables[name] = readFileSync(join(tablesDir, name), "utf8");
  const bundle = await Bun.build({
    entrypoints: [join(import.meta.dir, "worker.ts")],
    target: "browser",
    format: "iife",
    minify: true,
    plugins: [browserRuntime],
    define: {
      "import.meta.url": "self.location.href",
      EDITION_TABLES: JSON.stringify(tables),
    },
  });
  const [worker] = bundle.outputs;
  assert(worker && bundle.success, "Unable to build Sarvagya");
  return new Uint8Array(await worker.arrayBuffer());
}

export async function buildDictionary(out: string) {
  const target = join(out, "data/sarvagya");
  for (const name of new Bun.Glob("*.bin").scanSync(dictionaryChunks)) {
    const data = await Bun.file(join(dictionaryChunks, name)).bytes();
    assert(
      name === Bun.SHA256.hash(data, "hex") + ".bin",
      "Dictionary checksum mismatch",
    );
    await Bun.write(join(target, name), data);
  }
}
