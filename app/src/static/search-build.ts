import assert from "node:assert/strict";
import { join } from "node:path";
import type { BunPlugin } from "bun";
import { transliterate } from "../../../sarvagya/typescript/dist/capabilities/transliteration/index.js";
import {
  DEV,
  HK,
} from "../../../sarvagya/typescript/data/transliteration.json";
import type { Library } from "../data/library";
import { searchHeading, searchWorks } from "../data/search";
import { roman } from "../data/search-text";
import type { SearchManifest } from "./search";

// The distributed Sarvagya module reads files with node:fs. Compile its three
// search conversions from the bundled alphabets so no runtime files or Node
// polyfills are needed. Longest-first preserves joined vowels and digraphs.
function conversionTable(from: "DEV" | "HK", to: "HK" | "IAST_EXTENDED") {
  const alphabet = from === "DEV" ? DEV : HK;
  const keys = [alphabet.vowels, alphabet.consonants, alphabet.signs];
  if (from === "HK") keys.push(...Object.values(HK.aliases));
  else {
    keys.push(DEV.dependent);
    for (const c of DEV.consonants.split(" "))
      for (const mark of [...DEV.dependent.split(" "), DEV.virama])
        keys.push(c + mark);
  }
  return Object.fromEntries(
    keys
      .join(" ")
      .split(" ")
      .sort((a, b) => b.length - a.length)
      .map((text) => [text, transliterate({ from, to, text }).text]),
  );
}

export const searchWorkerPlugin: BunPlugin = {
  name: "sarvagya-search",
  setup(build) {
    build.onLoad(
      { filter: /[\\/]capabilities[\\/]transliteration[\\/]index\.js$/ },
      () => ({
        loader: "js",
        contents: `
        function compile(table) {
          const pattern = new RegExp(Object.keys(table).join("|"), "gu");
          return text => text.replace(pattern, key => table[key]);
        }
        const iast = compile(${JSON.stringify(conversionTable("DEV", "IAST_EXTENDED"))});
        const hk = compile(${JSON.stringify(conversionTable("DEV", "HK"))});
        const query = compile(${JSON.stringify(conversionTable("HK", "IAST_EXTENDED"))});
        export function transliterate({ from, to, text }) {
          return { text: (from === "HK" ? query : to === "HK" ? hk : iast)(text) };
        }
      `,
      }),
    );
  },
};

export async function buildSearch(library: Library, outputDir: string) {
  const catalog = await library.page("/library");
  assert(catalog.view === "library");
  const manifest: SearchManifest = {
    info: library.info,
    works: searchWorks(catalog.items),
    units: [],
    shards: [],
  };
  const write = (name: string, value: unknown) =>
    Bun.write(
      join(outputDir, "data/search", name + ".bin"),
      Bun.gzipSync(JSON.stringify(value), { level: 9 }),
    );
  // Each column follows the same citation order as the server, including
  // gaps. Static hosts need no special headers for these gzip payloads.
  const original: string[] = [],
    english: string[] = [];
  async function flush() {
    if (!original.length) return;
    const id = manifest.shards.length;
    manifest.shards.push(original.length);
    await write("original-" + id, original);
    await write("english-" + id, english);
    await write("roman-" + id, original.map(roman));
    original.length = english.length = 0;
  }
  for (const unit of library.collect()) {
    const leaf = unit.trail.at(-1);
    assert(leaf);
    manifest.units.push({
      ...searchHeading(unit),
      path: leaf.path,
      numbers: unit.verses.map((verse) => {
        assert(verse.number && verse.original && verse.english);
        original.push(verse.original);
        english.push(verse.english);
        return verse.number;
      }),
    });
    if (original.length >= 12000) await flush();
  }
  await flush();
  await write("index", manifest);
}
