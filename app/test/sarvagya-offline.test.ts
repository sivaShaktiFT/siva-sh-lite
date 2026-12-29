import { expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { deflateRawSync } from "node:zlib";
import { dictionary, openDictionary } from "../../sarvagya/dictionary";
import { recover } from "../../sarvagya/typescript/dist/capabilities/search/index.js";

test("exact IAST preserves homographs and distinguishes forms from headwords", () => {
  const records = dictionary.records("rāma");
  expect(records).toHaveLength(17);
  expect(records[0]).toMatchObject({ id: "177264", page: "877,1" });
  expect(records[0]?.source).toContain("<L>177264<pc>877,1<k1>rAma");
  expect(dictionary.headword("rāmaḥ")).toBe(false);
  expect(dictionary.records("rAma")).toEqual([]);
  expect(dictionary.headword("asi")).toBe(true);
  expect(dictionary.forms("asi")).toEqual(
    expect.arrayContaining([
      { lemma: "as", tag: "verb.2.sg", evidence: "bundled" },
      { lemma: "asī", tag: "f.voc.sg", evidence: "generated" },
    ]),
  );
});

test("the local form index keeps verbal alternatives and older readings", () => {
  expect(dictionary.forms("jagāma")).toEqual([
    { lemma: "gam", tag: "finite.perfect.active.1.sg", evidence: "generated" },
    { lemma: "gam", tag: "finite.perfect.active.3.sg", evidence: "generated" },
  ]);
  expect(dictionary.forms("kurvanti")).toContainEqual({
    lemma: "kṛ",
    tag: "verb.3.pl",
    evidence: "bundled",
  });
  expect(dictionary.forms("anugacchati")).toContainEqual({
    lemma: "anugam",
    tag: "finite.present.active.3.sg",
    evidence: "generated",
  });
  const passive = dictionary.forms("śrūyamāṇam");
  expect(passive).toHaveLength(6);
  expect(
    passive.filter(({ lemma }) => lemma === "śru").map(({ tag }) => tag),
  ).toEqual([
    "participle.present.passive.acc.sg.m",
    "participle.present.passive.acc.sg.n",
    "participle.present.passive.nom.sg.n",
  ]);
});

test("recover uses the packaged inflection index for a joined word", async () => {
  const result = await recover("karmaṇyevādhikāraste", dictionary, {
    strategy: "layered",
  });
  expect(result.evidence).toContainEqual(["adhikāraḥ", "adhikāra", "m.nom.sg"]);
  expect(
    result.readings.map(({ parts }) => parts.map(({ form }) => form)),
  ).toContainEqual(["karmaṇi", "eva", "adhikāraḥ", "te"]);
});

test("only matching chunks are read and their digest and sizes must agree", () => {
  const directory = mkdtempSync(join(tmpdir(), "lite-dictionary-"));
  try {
    mkdirSync(join(directory, "chunks"));
    const raw = Buffer.from("[]");
    const data = deflateRawSync(raw);
    const digest = createHash("sha256").update(data).digest("hex");
    const file = join(directory, "chunks", digest + ".bin");
    function open(bytes: number, decoded: number) {
      writeFileSync(
        join(directory, "manifest.json"),
        JSON.stringify({
          dictionary: "mw",
          encoding: "deflate-raw",
          headwords: 1,
          records: 1,
          chunks: [["a", "a", 1, 1, bytes, decoded, digest]],
        }),
      );
      return openDictionary(directory);
    }
    const local = open(data.length, raw.length);
    expect(local.records("b")).toEqual([]);
    writeFileSync(file, Buffer.alloc(data.length));
    expect(() => local.records("a")).toThrow("checksum");
    writeFileSync(file, data);
    expect(() => open(data.length + 1, raw.length).records("a")).toThrow(
      "Incomplete",
    );
    expect(() => open(data.length, raw.length - 1).records("a")).toThrow();
    expect(() => open(data.length, raw.length + 1).records("a")).toThrow(
      "expanded",
    );
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
