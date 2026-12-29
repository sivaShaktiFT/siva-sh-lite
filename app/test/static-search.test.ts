import { expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readLibrary } from "../src/data/snapshot";
import { buildReadings } from "../src/static/data";
import { buildSearch, searchWorkerPlugin } from "../src/static/search-build";

test("static worker under a project path matches the reader and loads columns on demand", async () => {
  const dir = await mkdtemp(join(tmpdir(), "lite-search-"));
  const requests: string[] = [];
  const server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    fetch(request) {
      const path = new URL(request.url).pathname;
      requests.push(path);
      return new Response(Bun.file(join(dir, path)));
    },
  });
  try {
    // A small, verified subset exercises both pagination and literature filters.
    const root = join(import.meta.dir, "../../sangrah");
    const catalog = await Bun.file(join(root, "index.jsonld")).json();
    const slugs = ["achyutashtakam", "shri-lalita-sahasranama-stotra"];
    catalog.hasPart = catalog.hasPart.filter((ref: { "@id": string }) =>
      slugs.includes(new URL(ref["@id"]).pathname.slice(1)),
    );
    catalog["lite:pairs"] = 0;
    for (const slug of slugs) {
      const file = Bun.file(join(root, slug, "index.jsonld"));
      await Bun.write(join(dir, slug, "index.jsonld"), file);
      catalog["lite:pairs"] += (await file.json()).hasPart.length;
    }
    await Bun.write(join(dir, "index.jsonld"), JSON.stringify(catalog));
    const library = readLibrary(dir);
    const site = join(dir, "lite");
    await buildSearch(library, site);
    await buildReadings(library, site);
    const href = new URL("lite/search-worker.js", server.url).href;
    const bundle = await Bun.build({
      entrypoints: [join(import.meta.dir, "../src/static/search-worker.ts")],
      target: "browser",
      format: "iife",
      plugins: [searchWorkerPlugin],
      // Bun workers lack the browser's WorkerLocation.
      banner: `self.location = {href: ${JSON.stringify(href)}};`,
      outdir: dir,
    });
    const worker = new Worker(bundle.outputs[0]!.path);
    try {
      let id = 0;
      async function check(query: string, exact = false) {
        const response = new Promise((resolve, reject) => {
          worker.onmessage = ({ data }) => resolve(data);
          worker.onerror = reject;
        });
        worker.postMessage({ id: ++id, query, exact });
        const page = await library.search(new URLSearchParams(query), exact);
        expect(await response).toEqual({ id, page });
      }
      await check("");
      await check("?q=/achyutashtakam/1");
      expect(requests.filter((p) => p.includes("/search/"))).toEqual([
        "/lite/data/search/index.bin",
      ]);
      await check("?q=divine+mother&field=english", true);
      expect(requests.some((p) => p.includes("roman-"))).toBe(false);
      await check("?q=Krishna&work=achyutashtakam&script=iast");
      expect(requests.some((p) => p.includes("original-"))).toBe(false);
      await check("?q=कृष्ण&field=original");
      await check("?q=kRSNa&script=off");
      await check("?q=who&page=2");
      await check("?q=Krisnha");
      await check("?q=क्ष&field=original", true);
      expect(requests).toContain("/lite/data/read/achyutashtakam.bin");
      const shards = requests.filter((p) => p.startsWith("/lite/data/search/"));
      expect(shards.length).toBe(4);
      expect(new Set(shards).size).toBe(4);
    } finally {
      worker.terminate();
    }
  } finally {
    await server.stop(true);
    await rm(dir, { recursive: true, force: true });
  }
});
