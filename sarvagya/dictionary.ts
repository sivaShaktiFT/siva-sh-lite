import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { inflateRawSync } from "node:zlib";
import { transliterate } from "./typescript/dist/capabilities/transliteration/index.js";

type Chunk = { bytes: number; decodedBytes: number; sha256: string };
type Range = Chunk & { first: string; last: string };
type IndexRow = [string, string, number, number, number, number, string];
type Entry = {
  headword: string;
  records: { id: string; page: string; source: string }[];
};
type Reading = {
  lemma: string;
  tag: string;
  evidence: "generated" | "bundled";
};
const decoder = new TextDecoder("utf-8", { fatal: true });
const maxChunk = 512 * 1024;

function read(file: string, limit: number) {
  assert(statSync(file).size <= limit, "Dictionary file too large");
  const bytes = readFileSync(file);
  assert(bytes.length <= limit, "Dictionary file too large");
  return bytes;
}

function ranges(index: IndexRow[], words: number, records: number) {
  assert(Array.isArray(index) && index.length > 0 && index.length <= 10_000);
  let previous = "";
  const result: Range[] = [];
  for (const [first, last, count, rows, bytes, decodedBytes, sha256] of index) {
    assert(typeof first === "string" && typeof last === "string");
    assert(previous < first && first <= last, "Unsorted dictionary ranges");
    assert(
      Number.isSafeInteger(count) &&
        Number.isSafeInteger(rows) &&
        count > 0 &&
        count <= rows,
    );
    previous = last;
    words -= count;
    records -= rows;
    result.push({ first, last, bytes, decodedBytes, sha256 });
  }
  assert(words === 0 && records === 0, "Dictionary totals mismatch");
  return result;
}

function key(text: string) {
  // Strict transliteration passes unknown characters through, including SLP1 capitals.
  if (
    text.length > 512 ||
    !/^[aāiīuūṛṝḷḹeokgṅcjñṭḍṇtdnpbmyrlvśṣshṃḥ'’-]+$/u.test(text)
  )
    return "";
  return transliterate({
    text: text.replaceAll("’", "'"),
    from: "IAST",
    to: "SLP1",
  }).text;
}

export function openDictionary(directory: string) {
  const manifest = JSON.parse(
    decoder.decode(read(join(directory, "manifest.json"), 2 * 1024 * 1024)),
  );
  assert(manifest.dictionary === "mw" && manifest.encoding === "deflate-raw");
  const definitions = ranges(
    manifest.chunks,
    manifest.headwords,
    manifest.records,
  );
  const readings = manifest.readings;
  let inflections: Range[] | undefined;
  // Keep only verified text. Callers can modify their results independently.
  const recent = new Map<string, string>();

  function unpack({ bytes, decodedBytes, sha256 }: Chunk) {
    assert(
      typeof sha256 === "string" && /^[a-f0-9]{64}$/.test(sha256),
      "Invalid dictionary digest",
    );
    for (const size of [bytes, decodedBytes]) {
      assert(
        Number.isSafeInteger(size) && size > 0 && size <= maxChunk,
        "Invalid dictionary size",
      );
    }
    const key = sha256 + ":" + bytes + ":" + decodedBytes;
    const cached = recent.get(key);
    if (cached !== undefined) return cached;
    const data = read(join(directory, "chunks", sha256 + ".bin"), bytes);
    assert.equal(data.length, bytes, "Incomplete dictionary chunk");
    assert.equal(
      createHash("sha256").update(data).digest("hex"),
      sha256,
      "Dictionary checksum mismatch",
    );
    const decoded = inflateRawSync(data, { maxOutputLength: decodedBytes });
    assert.equal(
      decoded.length,
      decodedBytes,
      "Invalid expanded dictionary size",
    );
    const text = decoder.decode(decoded);
    if (recent.size >= 4) {
      const oldest = recent.keys().next().value;
      if (oldest !== undefined) recent.delete(oldest);
    }
    recent.set(key, text);
    return text;
  }

  function lookup(index: Range[], word: string) {
    let low = 0;
    let high = index.length;
    while (low < high) {
      const mid = (low + high) >>> 1;
      const range = index[mid]!;
      if (range.first > word) high = mid;
      else if (range.last < word) low = mid + 1;
      else return unpack(range);
    }
    return undefined;
  }

  function records(text: string): Entry["records"] {
    const word = key(text);
    const chunk = lookup(definitions, word);
    if (!chunk) return [];
    const entries: Entry[] = JSON.parse(chunk);
    return entries.find((entry) => entry.headword === word)?.records ?? [];
  }

  function forms(text: string): Reading[] {
    const word = key(text);
    if (!word || !readings) return [];
    inflections ??= ranges(
      JSON.parse(unpack(readings)),
      readings.forms,
      readings.analyses,
    );
    const chunk = lookup(inflections, word);
    if (!chunk) return [];
    const results: Reading[] = [];
    for (const line of chunk.split("\n")) {
      if (!line.startsWith(word + "\t")) continue;
      const [, lemma, tag, evidence, extra] = line.split("\t");
      assert(lemma && tag && extra === undefined, "Invalid dictionary reading");
      assert(evidence === "generated" || evidence === "bundled");
      results.push({
        lemma: transliterate({ text: lemma, from: "SLP1", to: "IAST" }).text,
        tag,
        evidence,
      });
    }
    return results;
  }

  return {
    forms,
    records,
    headword: (text: string) => records(text).length > 0,
  };
}

/** Exact IAST lookups for recover(). Records retain the original source markup. */
export const dictionary = openDictionary(join(import.meta.dirname, "data"));
