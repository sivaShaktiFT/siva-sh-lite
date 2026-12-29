import { afterAll, beforeAll, expect, test } from "bun:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Library } from "../src/data/library";
import { ownerPath, type Page } from "../src/model";
import { readLibrary } from "../src/data/snapshot";
import { buildReadings } from "../src/static/data";
import { staticReader } from "../src/static/reader";

let out: string;
let library: Library;
beforeAll(async () => {
  out = await mkdtemp(join(tmpdir(), "lite-readings-"));
  // Keep the real work hierarchies and their file hashes without loading the entire snapshot.
  const root = join(import.meta.dir, "../../sangrah");
  const catalog = await Bun.file(join(root, "index.jsonld")).json();
  const slugs = [
    "achyutashtakam",
    "bhagavad-gita",
    "mundaka-upanishad",
    "sri-skanda-mahapuranam",
  ];
  catalog.hasPart = catalog.hasPart.filter((ref: { "@id": string }) =>
    slugs.includes(new URL(ref["@id"]).pathname.slice(1)),
  );
  catalog["lite:pairs"] = 0;
  for (const slug of slugs) {
    const cwd = join(root, slug);
    for (const file of new Bun.Glob("**/index.jsonld").scanSync({ cwd })) {
      const source = Bun.file(join(cwd, file));
      await Bun.write(join(out, slug, file), source);
      const { hasPart } = await source.json();
      if (hasPart[0]["@type"] === "Quotation")
        catalog["lite:pairs"] += hasPart.length;
    }
  }
  await Bun.write(join(out, "index.jsonld"), JSON.stringify(catalog));
  library = readLibrary(out);
  await buildReadings(library, out);
});
afterAll(async () => {
  await rm(out, { recursive: true, force: true });
});

function read(file: string) {
  return Bun.file(join(out, "data", file)).json();
}

test("static routes reproduce the local reader's catalog, outlines, passages and bookmarks", async () => {
  const page = staticReader(read);
  async function check(path: string, view: Page["view"]) {
    const actual = await page(path);
    expect(actual.view).toBe(view);
    // The catalog is JSON on both transports, so optional undefined fields are omitted.
    assert.deepEqual(
      JSON.parse(JSON.stringify(actual)),
      JSON.parse(JSON.stringify(await library.page(path))),
      path,
    );
    return actual;
  }
  await check("/", "library");
  await check("/library", "library");
  const epic = "/sri-skanda-mahapuranam";
  const book = epic + "/mahesvarakhanda";
  for (const path of [
    epic,
    book,
    book + "/1",
    "/mundaka-upanishad/1",
    "/bhagavad-gita",
  ])
    await check(path, "contents");
  for (const path of [
    book + "/1/1/1",
    "/achyutashtakam",
    "/achyutashtakam/6-10",
    "/bhagavad-gita/1/47",
    "/bhagavad-gita/2",
    "/bhagavad-gita/2/1",
    "/bhagavad-gita/2/47",
    "/bhagavad-gita/2/46-50",
    "/bhagavad-gita/2/47-51",
    "/mundaka-upanishad/1/1/6-10",
    "/mundaka-upanishad/1/2/1-5",
  ]) {
    const reading = await check(path, "reader");
    assert(reading.view === "reader" && reading.verses[0]);
    await check(ownerPath(reading.verses[0].id), "reader");
  }
  for (const path of [
    "/unknown",
    "/_id/not-found",
    "/_id/%",
    "/_issues",
    "/bhagavad-gita/2/999",
    "/mundaka-upanishad/1/1/10",
  ])
    await check(path, "issue");
});

test("static navigation loads only the active work index and requested reading units", async () => {
  const requests: string[] = [];
  const page = staticReader((file) => {
    requests.push(file);
    return read(file);
  });
  expect(requests).toEqual([]);
  await page("/library");
  await page("/unknown/1");
  await page("/_id/..%2Funknown");
  expect(requests.splice(0)).toEqual(["catalog.json"]);
  await page("/bhagavad-gita");
  await page("/bhagavad-gita/1/999");
  expect(requests.splice(0)).toEqual(["works/bhagavad-gita.json"]);
  for (const [from, to] of [
    ["/bhagavad-gita/1/47", "/bhagavad-gita/2/1"],
    ["/mundaka-upanishad/1/1/6-10", "/mundaka-upanishad/1/2/1-5"],
  ] as const) {
    const first = await page(from);
    assert(first.view === "reader");
    expect(first.next?.path).toBe(to);
    const second = await page(to);
    assert(second.view === "reader");
    expect(second.previous?.path).toBe(from);
    const verse = second.verses[0];
    assert(verse);
    const saved = await page(ownerPath(verse.id));
    assert(saved.view === "reader");
    expect(saved.verses).toEqual([verse]);
  }
  expect(requests).toEqual([
    "read/bhagavad-gita_1.json",
    "read/bhagavad-gita_2.json",
    "works/mundaka-upanishad.json",
    "read/mundaka-upanishad_1_1.json",
    "read/mundaka-upanishad_1_2.json",
  ]);
});
