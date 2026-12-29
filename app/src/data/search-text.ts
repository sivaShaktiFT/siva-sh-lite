import { transliterate } from "../../../sarvagya/typescript/dist/capabilities/transliteration/index.js";
import type { Passage, SearchOptions } from "../model";

// Fold only search keys. The source strings and the displayed transliteration
// keep their diacritics. In particular, vowel signs are significant in Sanskrit.
export function fold(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f\u0951-\u0954\u200c\u200d]/g, "")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ");
}

// There are only a few hundred distinct consonant/vowel combinations in the
// snapshot. Convert each once instead of building millions of alignment units.
const syllables = new Map<string, string>();
function romanUnit(unit: string) {
  let key = syllables.get(unit);
  if (key === undefined) {
    key =
      unit === "ॐ"
        ? "om"
        : fold(
            transliterate({ from: "DEV", to: "IAST_EXTENDED", text: unit })
              .text,
          );
    syllables.set(unit, key);
  }
  return key;
}
export function roman(text: string) {
  return fold(
    text.replace(/[\u0915-\u0939][\u093e-\u094d]?|[\u0900-\u097f]/g, romanUnit),
  );
}

export type Term = { native: boolean; variants: string[] };
export function termsFor(query: string): Term[] {
  const tokens = query.normalize("NFC").match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
  return tokens
    .map((token) => {
      const native = /\p{Script=Devanagari}/u.test(token);
      const word = fold(token).trim();
      const variants = new Set([word]);
      if (!native) {
        // Accept Harvard-Kyoto as well as IAST and common unaccented spellings.
        if (/[a-z][A-Z]|[zGJRS]/.test(token))
          variants.add(
            fold(
              transliterate({ from: "HK", to: "IAST_EXTENDED", text: token })
                .text,
            ),
          );
        if (word.length > 3) {
          variants.add(
            word
              .replace(/kri(?=sh?n)/g, "kr")
              .replaceAll("sh", "s")
              .replaceAll("ch", "c")
              .replaceAll("aa", "a"),
          );
          if (word.includes("krsn"))
            variants.add(word.replaceAll("krsn", "krishn"));
        }
        if (/[śṣ]/iu.test(token))
          variants.add(fold(token.replace(/[śṣ]/giu, "sh")));
      }
      return { native, variants: [...variants].filter(Boolean) };
    })
    .filter((t) => t.variants.length);
}

// Match whole words first, then prefixes. Sanskrit compounds can also
// contain a sought stem in the middle of a word.
function occurrence(
  text: string,
  word: string,
  inside: boolean,
  native: boolean,
  from = 0,
) {
  let at = text.indexOf(word, from);
  if (inside && (native || word.length >= 4)) return at;
  while (at >= 0) {
    const end = at + word.length;
    if (
      (at === 0 || text[at - 1] === " ") &&
      (native || word.length >= 3 || end === text.length || text[end] === " ")
    )
      break;
    at = text.indexOf(word, at + 1);
  }
  return at;
}
export function quality(text: string, term: Term, inside: boolean) {
  let best = 0;
  for (const word of term.variants) {
    let at = occurrence(text, word, inside, term.native);
    while (at >= 0) {
      const end = at + word.length;
      if (at === 0 || text[at - 1] === " ") {
        if (end === text.length || text[end] === " ") return 8;
        best = 5;
      } else if (!best) best = 2;
      at = occurrence(text, word, inside, term.native, end);
    }
  }
  return best;
}

const graphemes = new Intl.Segmenter("sa", { granularity: "grapheme" });

// Map normalized positions back to intact display clusters only for the
// current result page. HTML never comes from a search term or from the index.
export function passage(
  text: string,
  original: boolean,
  terms: Term[],
  literal?: RegExp,
): Passage {
  const marks: Passage["marks"] = [];
  const segments = graphemes.segment(text);
  if (literal) {
    for (const m of text.matchAll(literal)) {
      const start = segments.containing(m.index);
      const last = segments.containing(m.index + m[0].length - 1);
      if (start && last)
        marks.push([start.index, last.index + last.segment.length]);
    }
  } else {
    for (const native of original ? [true, false] : [false]) {
      const relevant = terms.filter((t) => t.native === native);
      if (!relevant.length) continue;
      const project = original && !native ? roman : fold;
      const offsets: [number, number][] = [];
      let key = "";
      for (const { index, segment } of segments) {
        const value = project(segment);
        if (value === " " && key.endsWith(" ")) continue;
        key += value;
        for (let i = 0; i < value.length; i++)
          offsets.push([index, index + segment.length]);
      }
      for (const term of relevant)
        for (const word of term.variants) {
          for (
            let at = occurrence(key, word, original, native);
            at >= 0;
            at = occurrence(key, word, original, native, at + word.length)
          ) {
            const end = at + word.length;
            const first = offsets[at],
              last = offsets[end - 1];
            if (first && last) marks.push([first[0], last[1]]);
          }
        }
    }
  }
  const merged: Passage["marks"] = [];
  for (const range of marks.sort((a, b) => a[0] - b[0])) {
    const last = merged.at(-1);
    if (last && range[0] <= last[1]) last[1] = Math.max(last[1], range[1]);
    else merged.push(range);
  }
  return { text, marks: merged };
}

export function renderScript(
  original: Passage,
  script: SearchOptions["script"],
): Passage | undefined {
  if (script === "off") return;
  // Some prose quotations exceed Sarvagya's 4,096-character limit.
  // Split only between clusters so a vowel sign stays with its consonant.
  function convert(input: string) {
    let out = "";
    while (input.length) {
      const cut =
        input.length <= 4096
          ? input.length
          : graphemes.segment(input).containing(4096)?.index;
      if (!cut) return out + input;
      const chunk = input.slice(0, cut);
      out += chunk.trim()
        ? transliterate({
            from: "DEV",
            to: script === "hk" ? "HK" : "IAST_EXTENDED",
            text: chunk,
          }).text
        : chunk;
      input = input.slice(cut);
    }
    return out;
  }
  let cursor = 0,
    text = "";
  const marks: Passage["marks"] = [];
  for (const [start, end] of original.marks) {
    text += convert(original.text.slice(cursor, start));
    const at = text.length;
    text += convert(original.text.slice(start, end));
    marks.push([at, text.length]);
    cursor = end;
  }
  return { text: text + convert(original.text.slice(cursor)), marks };
}
