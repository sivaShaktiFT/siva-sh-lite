import {
  analyze,
  type AnalysisPath,
} from "../../../sarvagya/typescript/dist/capabilities/analysis/index.js";
import {
  paradigm as inflect,
  type ParadigmSeries,
} from "../../../sarvagya/typescript/dist/capabilities/grammar/index.js";
import { metre } from "../../../sarvagya/typescript/dist/capabilities/metre/index.js";
import { alankara } from "../../../sarvagya/typescript/dist/capabilities/poetics/index.js";
import {
  recover,
  verseLimits,
  type SearchDictionary,
} from "../../../sarvagya/typescript/dist/capabilities/search/index.js";
import { transliterate } from "../../../sarvagya/typescript/dist/capabilities/transliteration/index.js";

export type Tool =
  | "transliteration"
  | "metre"
  | "sandhi"
  | "grammar"
  | "dictionary"
  | "sounds"
  | "nyaya";
export type Word = {
  form: string;
  devanagari: string;
  printed: string;
  joined: boolean;
  rule: string | null;
  readings: {
    lemma: string;
    gloss: string;
    grammar: string;
    series?: string;
  }[];
};
export type Path = {
  words: Word[];
  relations: { dependent: number; head: number; role: string }[];
};
export type Study = {
  transliteration?: string;
  metre?: ReturnType<typeof scan>;
  sounds?: ReturnType<typeof echoes>;
  paths?: Path[];
  unavailable: Tool[];
};

export const scripts = [
  { value: "IAST_EXTENDED", label: "IAST" },
  { value: "HK", label: "Harvard-Kyoto" },
  { value: "SLP1_EXTENDED", label: "SLP1" },
  { value: "BENGALI", label: "Bengali" },
  { value: "GUJARATI", label: "Gujarati" },
  { value: "ITRANS", label: "ITRANS" },
  { value: "VH", label: "Velthuis" },
  { value: "WX", label: "WX" },
  { value: "IASTREDUCED", label: "IAST without diacritics" },
] as const;

export function convert(text: string, script: string): string {
  text = text.replaceAll("ॐ", "ओं");
  const to = scripts.find((s) => s.value === script)?.value;
  if (!to) throw Error("Unknown script");
  let output = "";
  while (text.length) {
    // Long prose exceeds the engine limit. Never cut a consonant from its vowel sign.
    const end =
      text.length <= 4096
        ? text.length
        : new Intl.Segmenter("sa").segment(text).containing(4096)?.index;
    if (!end) throw RangeError("Cluster too long");
    const chunk = text.slice(0, end);
    output += chunk.trim()
      ? transliterate({ text: chunk, from: "DEV", to }).text
      : chunk;
    text = text.slice(end);
  }
  return output;
}

const labels: Record<string, string> = {
  m: "masculine",
  f: "feminine",
  n: "neuter",
  sg: "singular",
  du: "dual",
  pl: "plural",
  nom: "nominative",
  acc: "accusative",
  ins: "instrumental",
  dat: "dative",
  abl: "ablative",
  gen: "genitive",
  loc: "locative",
  voc: "vocative",
  adj: "adjective",
  adv: "adverb",
  ind: "indeclinable",
  pron: "pronoun",
  "1": "first person",
  "2": "second person",
  "3": "third person",
};
const describe = (value: string) => labels[value] ?? value.replaceAll("_", " ");
function grammar(features: Record<string, string>, tag: string) {
  const fields = [
    "pos",
    "case",
    "gender",
    "person",
    "number",
    "tense",
    "mood",
    "voice",
  ].flatMap((key) => (features[key] ? [features[key]] : []));
  return [
    ...new Set((fields.length ? fields : tag.split(".")).map(describe)),
  ].join(", ");
}

const seriesNames = [
  "masculine",
  "feminine",
  "neuter",
  "adjective_masculine",
  "adjective_feminine",
  "adjective_neuter",
  "present",
  "present_middle",
  "present_passive",
  "imperfect",
  "future",
  "aorist",
  "imperative",
  "injunctive",
  "optative",
] as const satisfies readonly ParadigmSeries[];

function seriesFor({
  pos,
  gender,
  tense,
  mood,
  voice,
}: Record<string, string>) {
  if (gender && (pos === "noun" || pos === "adjective"))
    return (pos === "noun" ? "" : "adjective_") + describe(gender);
  if (pos !== "verb") return;
  if (tense === "present" && (voice === "middle" || voice === "passive"))
    return "present_" + voice;
  if (voice && voice !== "active") return;
  return mood === "imperative" || mood === "optative" || mood === "injunctive"
    ? mood
    : tense;
}

export function paradigm(lemma: string, name: string) {
  const series = seriesNames.find((s) => s === name);
  if (!series) return [];
  const rows = new Map<string, Map<string, string>>();
  for (const { slot, number, readings } of inflect({ lemma, series }).cells) {
    if (!readings.length) continue;
    const row = rows.get(slot) ?? new Map<string, string>();
    row.set(
      number,
      [...new Set(readings.map((r) => r.entry.form))].join(" / "),
    );
    rows.set(slot, row);
  }
  return Array.from(rows, ([slot, row]) => ({
    label: describe(slot),
    forms: ["sg", "du", "pl"].map((n) => row.get(n) ?? ""),
  }));
}

function words(
  path: AnalysisPath,
  printed: (start: number, end: number) => string,
) {
  return path.parts.map(({ form, span, candidates }, index): Word => {
    const previous = path.parts[index - 1];
    const rule = path.junctions.find((j) => j.after === index)?.rule ?? null;
    const readings = new Map<string, Word["readings"][number]>();
    for (const { entry, features } of candidates) {
      const series = seriesFor(features);
      const reading = {
        lemma: entry.lemma,
        gloss: entry.gloss === "—" ? "" : entry.gloss,
        grammar: grammar(features, entry.tag),
        series: seriesNames.find((s) => s === series),
      };
      readings.set(JSON.stringify(reading), reading);
    }
    return {
      form,
      printed: printed(...span),
      devanagari: transliterate({ text: form, from: "IAST", to: "DEV" }).text,
      // Adjacent parts of a compound may share a vowel without a named junction.
      joined: !!previous && (!!rule || previous.span[1] >= span[0]),
      rule,
      readings: [...readings.values()],
    };
  });
}

function divisions(text: string): Path[] {
  const report = analyze({ text, limit: 4 });
  return report.paths.map((path) => ({
    words: words(
      path,
      (start, end) =>
        report.words.find((w) => w.span[1] > start && w.span[0] < end)?.text ??
        "",
    ),
    relations: path.readings[0]?.relations ?? [],
  }));
}

// recover accepts a single normalized token. Unsupported characters in one
// printed word must not prevent the remaining words from being looked up.
function validToken(form: string) {
  return (
    form.length <= 64 &&
    form
      .split(/['’]/u)
      .every((part) => /^[aāiīuūṛṝḷḹeokgṅcjñṭḍṇtdnpbmyrlvśṣshṃḥ]+$/u.test(part))
  );
}

/** Only a deliberate lookup consults the larger form index. */
export async function recoverWords(
  path: Path,
  forms: SearchDictionary["forms"],
): Promise<Path> {
  const recovered = new Map<string, Word[]>();
  const expanded: Word[] = [];
  const positions: number[] = [];
  for (const word of path.words) {
    positions.push(expanded.length);
    const form = word.form;
    if (word.readings.length || !validToken(form)) {
      expanded.push(word);
      continue;
    }
    if (!recovered.has(form) && recovered.size < verseLimits.forms) {
      const { readings } = await recover(
        form,
        { forms },
        { strategy: "layered" },
      );
      recovered.set(form, readings[0] ? words(readings[0], () => form) : []);
    }
    const parts = recovered.get(form);
    if (!parts?.length) expanded.push(word);
    else
      parts.forEach((part, i) =>
        expanded.push({
          ...part,
          printed: word.printed,
          joined: i === 0 ? word.joined : part.joined,
          rule: i === 0 ? word.rule : part.rule,
        }),
      );
  }
  return {
    words: expanded,
    relations: path.relations.map(({ dependent, head, role }) => ({
      dependent: positions[dependent]!,
      head: positions[head]!,
      role,
    })),
  };
}

// Engine offsets are UTF-8 byte ranges. JavaScript string indices split IAST letters.
function byteSlice(text: string) {
  const bytes = new TextEncoder().encode(text);
  const decoder = new TextDecoder("utf-8", { fatal: true });
  return (start: number, end?: number) =>
    decoder.decode(bytes.subarray(start, end));
}

function echoes(text: string) {
  const slice = byteSlice(text);
  return alankara({ text })
    .repetitions.toSorted(
      (a, b) => b.key.length - a.key.length || b.spans.length - a.spans.length,
    )
    .slice(0, 8)
    .map(({ key, spans }) => {
      const fragments: { text: string; hit: boolean }[] = [];
      let cursor = 0;
      for (const [from, to] of spans) {
        if (cursor < from)
          fragments.push({ text: slice(cursor, from), hit: false });
        fragments.push({ text: slice(from, to), hit: true });
        cursor = to;
      }
      if (slice(cursor)) fragments.push({ text: slice(cursor), hit: false });
      return { sound: key, count: spans.length, fragments };
    });
}

function scan(text: string) {
  const { lines, matches, unknown } = metre({ text });
  const nuclei = lines.flatMap((l) => l.syllables);
  const slice = byteSlice(text);
  const syllables = nuclei.map(({ span: [from, to], weight }, i) => {
    const before = slice(nuclei[i - 1]?.span[1] ?? 0, from);
    const after = slice(to, nuclei[i + 1]?.span[0]);
    // Keep final consonants with their word and start the next at the boundary.
    const onset = before.match(/[^\P{L}ṃḥ]+$/u)?.[0] ?? "";
    const coda =
      (i + 1 === nuclei.length || /\P{L}/u.test(after)
        ? after.match(/^\p{L}+/u)
        : after.match(/^[ṃḥ]+/u))?.[0] ?? "";
    const heavy = weight === "G";
    return {
      sound: onset + slice(from, to) + coda,
      heavy,
      matras: heavy ? 2 : 1,
    };
  });
  const exact = unknown.length ? [] : matches;
  const parts =
    exact.length === 1 ? exact[0]!.padas : lines.map((l) => l.weights);
  let cursor = 0;
  return {
    names: exact.map((m) => m.id),
    count: syllables.length,
    lines: parts
      .map((pada) => {
        const line = syllables.slice(cursor, cursor + pada.length);
        cursor += pada.length;
        return line;
      })
      .filter((line) => line.length),
  };
}

export function study(original: string, tools: readonly Tool[]): Study {
  const report: Study = { unavailable: [] };
  if (!tools.length) return report;
  if (!/[\u0904-\u0939ॐ\u0958-\u0961]/u.test(original))
    return { unavailable: [...tools] };
  // A long passage can exceed the word limit and still have a valid scan.
  function read<T>(requested: readonly Tool[], evaluate: () => T) {
    try {
      return evaluate();
    } catch (error) {
      if (!(
        error instanceof Error &&
        (error.name === "ResearchError" || error instanceof RangeError)
      ))
        throw error;
      report.unavailable.push(...requested);
    }
  }
  const roman = read(tools, () => convert(original, "IAST_EXTENDED"));
  if (!roman) return report;
  if (tools.includes("transliteration")) report.transliteration = roman;
  // Numbered verse endings and Vedic pitch marks are outside the classical model.
  const text = roman
    .normalize("NFC")
    .replace(/[\u0951\u0952]/gu, "")
    .replace(/[\d०-९]+(?:\s*[-–—.]\s*[\d०-९]+)*/gu, " ")
    .trim();
  // Sandhi, Grammar, Dictionary and Relations refer to one shared word order.
  const words = tools.filter(
    (t) => t !== "sounds" && t !== "metre" && t !== "transliteration",
  );
  if (tools.includes("metre")) report.metre = read(["metre"], () => scan(text));
  if (tools.includes("sounds"))
    report.sounds = read(["sounds"], () => echoes(text));
  if (words.length) report.paths = read(words, () => divisions(text));
  return report;
}
