import { expect, test } from "bun:test";
import { dictionary } from "../../sarvagya/dictionary";
import {
  convert,
  paradigm,
  recoverWords,
  scripts,
  study,
  type Tool,
} from "../src/research/engine";

const verse =
  "कर्मण्येवाधिकारस्ते मा फलेषु कदाचन । मा कर्मफलहेतुर्भूर्मा ते सङ्गोऽस्त्वकर्मणि ॥ २-४७ ॥";
const tools: Tool[] = [
  "transliteration",
  "metre",
  "sandhi",
  "grammar",
  "dictionary",
  "sounds",
  "nyaya",
];

test("Gita 2.47 keeps the citation in transliteration and excludes it from scansion and word study", () => {
  const result = study(verse, tools);
  expect(result.unavailable).toEqual([]);
  expect(result.transliteration).toEndWith("॥ 2-47 ॥");
  expect(result.metre?.names).toEqual(["anuṣṭubh"]);
  expect(result.metre?.count).toBe(32);
  expect(result.metre?.lines.map((line) => line.length)).toEqual([8, 8, 8, 8]);
  expect(
    result.metre?.lines[0]?.map((s) => (s.heavy ? "G" : "L")).join(""),
  ).toBe("GGGGLGGG");
  expect(result.metre?.lines[1]?.[1]).toEqual({
    sound: "pha",
    heavy: false,
    matras: 1,
  });
  expect(result.paths?.[0]?.words.at(-1)?.form).toBe("saṅgo'stvakarmaṇi");
});

test("reading and grammar preserve alternatives, joined vowels and their printed source", () => {
  const { paths } = study("रामेति भवति", ["sandhi", "grammar"]);
  const words = paths![0]!.words;
  expect(words.map((w) => w.form)).toEqual(["rāma", "iti", "bhavati"]);
  expect(words[0]).toMatchObject({
    devanagari: "राम",
    printed: "rāmeti",
    joined: false,
  });
  expect(words[1]).toMatchObject({
    devanagari: "इति",
    printed: "rāmeti",
    joined: true,
    rule: "6.1.87/a+i",
  });
  expect(words[2]!.readings.map((r) => r.lemma)).toEqual(["bhū", "bhavat"]);
  const reading = words[0]!.readings[0]!;
  expect(reading).toMatchObject({
    lemma: "rāma",
    gloss: "Rama",
    grammar: "noun, vocative, masculine, singular",
  });
  expect(paradigm(reading.lemma, reading.series!)[0]).toEqual({
    label: "nominative",
    forms: ["rāmaḥ", "rāmau", "rāmāḥ"],
  });
  expect(paradigm("rāma", "unknown")).toEqual([]);
});

test("an explicit local form search restores both compound groups and retains known words", async () => {
  const original = study(verse, ["dictionary"]).paths![0]!;
  const { words } = await recoverWords(original, dictionary.forms);
  expect(words.slice(0, 4).map((w) => w.form)).toEqual([
    "karmaṇi",
    "eva",
    "adhikāraḥ",
    "te",
  ]);
  expect(words.slice(0, 4).map((w) => w.joined)).toEqual([
    false,
    true,
    true,
    true,
  ]);
  expect(words[2]!.readings[0]!.lemma).toBe("adhikāra");
  expect(words[2]!.printed).toBe("karmaṇyevādhikāraste");
  expect(words.slice(-3).map((w) => w.form)).toEqual([
    "saṅgaḥ",
    "astu",
    "akarmaṇi",
  ]);
  expect(words[5]).toEqual(original.words[2]);
  expect(original.words[0]!.form).toBe("karmaṇyevādhikāraste");
  await expect(
    recoverWords(original, async () => {
      throw Error("Dictionary unavailable");
    }),
  ).rejects.toThrow("Dictionary unavailable");
});

test("relations point to the same word occurrences as Grammar and Dictionary", async () => {
  const path = study("रामः फलम् खादति", ["nyaya"]).paths![0]!;
  expect(path.relations).toEqual([
    { dependent: 0, head: 2, role: "kartṛ" },
    { dependent: 1, head: 2, role: "karman" },
  ]);
  expect(path.words[2]!.readings[0]!.gloss).toBe("eat");
  expect(
    await recoverWords(path, () => {
      throw Error("Unexpected form lookup");
    }),
  ).toEqual(path);
});

test("repeated sounds preserve UTF-8 boundaries and separate occurrences", () => {
  const { sounds } = study("रामः रामः रामः", ["sounds"]);
  const word = sounds!.find((e) => e.sound === "rāmaḥ")!;
  expect(word.count).toBe(3);
  expect(word.fragments.map((f) => f.text).join("")).toBe("rāmaḥ rāmaḥ rāmaḥ");
  expect(word.fragments.filter((f) => f.hit).map((f) => f.text)).toEqual([
    "rāmaḥ",
    "rāmaḥ",
    "rāmaḥ",
  ]);
  expect(study("अ", ["sounds"])).toEqual({ sounds: [], unavailable: [] });
});

test("every script is local and long prose keeps vowel signs intact", () => {
  for (const script of scripts)
    expect(convert("रामः", script.value)).not.toContain("राम");
  expect(convert("रामः", "HK")).toBe("rAmaH");
  expect(convert("रामः", "BENGALI")).toBe("রামঃ");
  expect(convert("रामः", "GUJARATI")).toBe("રામઃ");
  expect(() => convert("रामः", "unknown")).toThrow("Unknown script");
  const text = "रामः ".repeat(900);
  const result = study(text, ["transliteration", "grammar"]);
  expect(result.transliteration).toBe("rāmaḥ ".repeat(900));
  expect(result.unavailable).toEqual(["grammar"]);
  expect(result.paths).toBeUndefined();
});

test("absent text and oversized studies cannot replace an independent result", () => {
  expect(study(verse, [])).toEqual({ unavailable: [] });
  expect(study("॥ २-४७ ॥", tools)).toEqual({ unavailable: tools });
  const result = study("रामः ".repeat(100), ["metre", "grammar", "dictionary"]);
  expect(result.unavailable).toEqual(["grammar", "dictionary"]);
  expect(result.metre?.count).toBe(200);
  expect(result.metre?.names).toEqual([]);
  expect(result.paths).toBeUndefined();
  expect(study("॒स्व॑रः", ["metre"]).metre?.count).toBe(2);
});
