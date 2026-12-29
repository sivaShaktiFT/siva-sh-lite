import { transliterate } from "../../../sarvagya/typescript/dist/capabilities/transliteration/index.js";
import {
  convert,
  paradigm,
  recoverWords,
  scripts,
  study,
  type Path,
  type Tool,
} from "./engine";
import { definitions, forms } from "./dictionary";

// The dictionary contains tagged SLP1 quotations. Return plain text, never source markup.
export function definitionText(source: string) {
  return (
    source
      .slice(source.indexOf("\n") + 1)
      .replace(
        /<s>([^<]*)<\/s>/gu,
        (_, text: string) =>
          transliterate({ text, from: "SLP1", to: "IAST_EXTENDED" }).text,
      )
      // Some records are only editorial redirects to another headword.
      .replace(/<[^>]*>|\{\{[^}]*\}\}/gu, "")
      .replace(/^[^¦]*¦/u, "")
      .trim()
  );
}

async function lookup(term: string) {
  const entries = await definitions(term);
  return entries.flatMap(({ page, source }) => {
    const text = definitionText(source);
    return text ? [{ page, text }] : [];
  });
}

// Keep the first useful sense short. A lookup always returns the full records.
function excerpt(source: string) {
  const text = definitionText(
    source.replace(/<(lex|ls)\b[^>]*>.*?<\/\1>/gu, " "),
  )
    .replace(/\s+/gu, " ")
    .trim()
    .replace(/^\([^)]{0,80}\)\s*/u, "")
    .replace(/^[,.;:\s]+|[,.;:\s]+$/gu, "");
  if (!/\p{L}/u.test(text) || /^(?:&c|see |cf\.)/iu.test(text)) return "";
  return text.length > 96
    ? text.slice(0, 94).replace(/\s+\S*$/u, "") + "…"
    : text;
}

async function meanings(path: Path) {
  const reading = await recoverWords(path, forms);
  const glosses = new Map<string, { lemma: string; text: string }>();
  for (const word of reading.words) {
    if (glosses.has(word.form)) continue;
    const known = word.readings.find((r) => r.gloss);
    if (known) {
      glosses.set(word.form, { lemma: known.lemma, text: known.gloss });
      continue;
    }
    const terms = new Set([...word.readings.map((r) => r.lemma), word.form]);
    for (const lemma of terms) {
      const entries = await definitions(lemma);
      if (!entries.length) continue;
      const text = entries
        .slice(0, 12)
        .map((r) => excerpt(r.source))
        .find(Boolean);
      if (!text) continue;
      glosses.set(word.form, { lemma, text });
      break;
    }
  }
  return { reading, glosses };
}

export const operations = {
  study: ({ text, tools }: { text: string; tools: Tool[] }) => ({
    ...study(text, tools),
    scripts,
  }),
  script: ({ text, script }: { text: string; script: string }) =>
    convert(text, script),
  paradigm: ({ lemma, series }: { lemma: string; series: string }) =>
    paradigm(lemma, series),
  lookup,
  meanings,
};
export type Operations = typeof operations;
export type Operation = keyof Operations;
export type Input<K extends Operation> = Parameters<Operations[K]>[0];
export type Result<K extends Operation> = Awaited<ReturnType<Operations[K]>>;
