import {
  type Entry,
  type Heading,
  type Hit,
  type Link,
  type Screen,
  type SearchPage,
  type SearchOptions,
  searchFields,
  title,
} from "../model";
import {
  fold,
  passage,
  quality,
  renderScript,
  roman,
  type Term,
  termsFor,
} from "./search-text";

type Unit = { slug: string; work: string; trail: Heading[]; verses: Entry[] };
type Item = Pick<
  Entry,
  "id" | "number" | "sourcePath" | "original" | "english"
>;
type Row = { item: Item; original: string; english: string; roman: string };
type IndexedUnit = ReturnType<typeof searchHeading> & { rows: Row[] };
type Match = { item: Item; unit: IndexedUnit; score: number };

// The server has the full verified records. Static search loads only the
// columns needed by the query and retrieves displayed verses on demand.
export type SearchIndex = {
  units: IndexedUnit[];
  link: (item: Item) => Pick<Link, "id" | "number" | "position" | "path">;
  prepare?: (
    terms: Term[],
    field: SearchOptions["field"],
    exact: boolean,
  ) => Promise<void>;
  hydrate?: (items: Item[]) => Promise<void>;
};
const pageSize = 20;

export function searchHeading({ slug, work, trail }: Unit) {
  const heading = trail
    .map((h) =>
      [h.english, h.original, h.original && roman(h.original)].join(" "),
    )
    .join(" ");
  const path = trail.at(-1)?.path ?? "";
  return {
    slug,
    work,
    title: fold(path + " " + heading),
    labels: trail
      .flatMap((h) => [h.english?.trim(), h.original?.trim()])
      .filter((s): s is string => !!s),
  };
}

function indexUnit(unit: Unit): IndexedUnit {
  return {
    ...searchHeading(unit),
    rows: unit.verses.map((item) => ({
      item,
      original: fold(item.original ?? ""),
      roman: roman(item.original ?? ""),
      english: fold(item.english ?? ""),
    })),
  };
}

// A name followed by a numbered position or a pasted citation must resolve
// against a real path. Never fill gaps by treating the numbers as verse text.
function reference(q: string) {
  const path =
    q
      .replace(/[०-९]/g, (c) => String(c.charCodeAt(0) - 0x966))
      .replace(/^(?:https?:\/\/)?(?:www\.)?siva\.sh(?=\/)/i, "")
      .split(/[?#]/)[0] ?? "";
  if (
    /^(?:\/[a-z][a-z0-9-]*|[a-z][a-z0-9-]*\/[a-z0-9-]+)(?:\/[a-z0-9-]+)*\/?$/i.test(
      path,
    )
  )
    return {
      path: "/" + path.toLowerCase().replace(/^\/|\/$/g, ""),
      query: "",
    };
  const parts = path.match(/^(?:(.+?)\s+)?(\d+(?:[.:/]\d+)+)$/u);
  if (parts?.[2])
    return {
      suffix: "/" + parts[2].replace(/[.:]/g, "/"),
      query: parts[1] ?? "",
    };
}

function rank(
  row: Row,
  terms: Term[],
  headings: number[],
  field: SearchOptions["field"],
  phrase: string,
) {
  let score = 0;
  for (const [index, term] of terms.entries()) {
    const english =
      field === "original" || term.native
        ? 0
        : quality(row.english, term, false);
    const sanskrit =
      field === "english"
        ? 0
        : quality(term.native ? row.original : row.roman, term, true);
    const name = headings[index] ?? 0;
    if (!english && !sanskrit && !name) return 0;
    // A direct word match outweighs a heading-only or partial match.
    score +=
      Math.max(english, sanskrit) * 3 +
      Math.min(english, sanskrit) * 2 +
      name / 2;
  }
  if (
    terms.length > 1 &&
    ((field !== "original" && row.english.includes(phrase)) ||
      (field !== "english" &&
        (row.original.includes(phrase) || row.roman.includes(phrase))))
  )
    score += terms.length * 24;
  return score;
}

// Build spelling suggestions on the first missed word. Only suggest forms
// attested in this snapshot, and never silently substitute them for the query.
function wordCounts(index: IndexedUnit[]) {
  const counts = new Map<string, number>();
  function count(text: string) {
    for (const word of text.split(" ")) {
      if (word.length >= 4 && word.length <= 25)
        counts.set(word, (counts.get(word) ?? 0) + 1);
    }
  }
  for (const unit of index) {
    count(unit.title);
    for (const row of unit.rows) count(row.english);
  }
  return counts;
}

function suggest(q: string, counts: Map<string, number>) {
  let best: string | undefined;
  let frequency = 0;
  function check(word: string) {
    const count = counts.get(word) ?? 0;
    if (count > frequency) {
      best = word;
      frequency = count;
    }
  }
  for (let i = 0; i <= q.length; i++) {
    const left = q.slice(0, i),
      right = q.slice(i);
    if (right) check(left + right.slice(1));
    if (right.length > 1)
      check(left + right.charAt(1) + right.charAt(0) + right.slice(2));
    for (const c of "abcdefghijklmnopqrstuvwxyz") {
      check(left + c + right);
      if (right) check(left + c + right.slice(1));
    }
  }
  return best;
}

export function searchWorks(headings: Heading[]): [string, string][] {
  return headings
    .filter((h) => !h.issue)
    .map((h) => [h.path.slice(1), title(h)]);
}

export function createSearch(
  info: Omit<Screen, "path">,
  headings: Heading[],
  collect: () => Iterable<Unit>,
  link: (id: string) => Link,
) {
  return searchPages(info, searchWorks(headings), () => ({
    units: Array.from(collect(), indexUnit),
    link: (item) => link(item.id),
  }));
}

export function searchPages(
  info: Omit<Screen, "path">,
  choices: [string, string][],
  buildIndex: () => SearchIndex,
) {
  const works = new Map(choices);
  let index: SearchIndex | undefined;
  let vocabulary: Map<string, number> | undefined;
  // A single result list covers paging, script changes and any combination of
  // literature filters. Refreshing the snapshot replaces both caches.
  let cache:
    { key: string; matches: Match[]; counts: Map<string, number> } | undefined;
  return async (
    params: URLSearchParams,
    exact = false,
  ): Promise<SearchPage> => {
    const q = (params.get("q") ?? params.get("verse[query]") ?? "").trim();
    const requested = params.get("field") ?? "all";
    const field = Object.hasOwn(searchFields, requested)
      ? (requested as keyof typeof searchFields)
      : "all";
    const selected = Array.from(new Set(params.getAll("work").filter(Boolean)));
    const script = params.get("script") ?? "hk";
    const page = Number(params.get("page") ?? 1);
    const result: SearchPage = {
      ...info,
      path: exact ? "/search/exact" : "/search",
      view: "search",
      field,
      exact,
      selected,
      q: q.slice(0, 120),
      script: script === "iast" || script === "off" ? script : "hk",
      choices: Array.from(works, ([slug, name]) => ({ slug, name, count: 0 })),
      results: [],
      total: 0,
      page: 1,
      pages: 0,
    };
    if (field !== requested || selected.some((slug) => !works.has(slug))) {
      result.selected = selected.filter((slug) => works.has(slug));
      return { ...result, error: "Choose an available work and search field." };
    }
    if (q.length > 120 || /\p{Cc}/u.test(q))
      return { ...result, error: "Enter up to 120 characters on one line." };
    if (!Number.isSafeInteger(page) || page < 1)
      return { ...result, error: "Invalid page number." };
    const citation = !exact && field === "all" ? reference(q) : undefined;
    const query = citation?.query ?? q;
    const terms = exact ? [] : termsFor(query);
    if (!exact && query && !terms.length)
      return { ...result, error: "Enter a word or a citation." };
    const literal =
      exact && q
        ? new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "giu")
        : undefined;
    index ??= buildIndex();
    const key = JSON.stringify([q, field, exact]);
    if (cache?.key !== key) {
      const matches: Match[] = [];
      const counts = new Map<string, number>();
      const phrase = fold(query).trim();
      if (q && !citation && index.prepare)
        await index.prepare(terms, field, exact);
      for (const unit of index.units) {
        const { slug } = unit;
        // Put a complete multi-word title first, in reading order.
        const titlePhrase =
          field === "all" && terms.length > 1 && unit.title.includes(phrase);
        const names = terms.map((term) =>
          field === "all" ? quality(unit.title, term, false) : 0,
        );
        if (citation?.suffix && !names.every(Boolean)) continue;
        let count = 0;
        for (const row of unit.rows) {
          const { item } = row;
          let score = 1;
          if (citation) {
            const path = item.sourcePath ?? index.link(item).path;
            if (
              citation.path !== undefined
                ? path !== citation.path &&
                  !path.startsWith(citation.path + "/")
                : !path.endsWith(citation.suffix)
            )
              continue;
          } else if (literal) {
            const original = field !== "english" && item.original?.includes(q);
            const english =
              field !== "original" &&
              (item.english ?? "").search(literal) !== -1;
            if (!original && !english) continue;
          } else if (q) {
            score = rank(row, terms, names, field, phrase);
            if (!score) continue;
            if (titlePhrase) score = terms.length * 64;
          }
          matches.push({ item, unit, score });
          count++;
        }
        if (count) counts.set(slug, (counts.get(slug) ?? 0) + count);
      }
      if (q && !exact) matches.sort((a, b) => b.score - a.score);
      cache = { key, matches, counts };
    }
    const { counts, matches } = cache;
    for (const choice of result.choices)
      choice.count = counts.get(choice.slug) ?? 0;
    result.choices.sort((a, b) => b.count - a.count);
    const filtered = selected.length
      ? matches.filter((m) => selected.includes(m.unit.slug))
      : matches;
    result.total = filtered.length;
    if (
      !matches.length &&
      !exact &&
      field === "all" &&
      !selected.length &&
      /^[a-z]{5,24}$/i.test(q)
    ) {
      vocabulary ??= wordCounts(index.units);
      result.suggestion = suggest(q.toLowerCase(), vocabulary);
    }
    result.pages = Math.ceil(result.total / pageSize);
    const after = params.get("after");
    const start = after
      ? filtered.findIndex((m) => m.item.id === after) + 1
      : (page - 1) * pageSize;
    if ((after && start === 0) || (start > 0 && start >= filtered.length))
      return {
        ...result,
        error: "The search position is unavailable. Search again.",
      };
    result.page = Math.floor(start / pageSize) + 1;
    const visible = filtered.slice(start, start + pageSize);
    const { hydrate, link } = index;
    if (hydrate) await hydrate(visible.map((m) => m.item));
    result.results = visible.map(({ item, unit }): Hit => {
      const { id, path, position, number } = link(item);
      const original = passage(
        item.original ?? "",
        true,
        field === "english" ? [] : terms,
        field === "english" || !literal
          ? undefined
          : new RegExp(literal.source, "gu"),
      );
      const english = passage(
        item.english ?? "",
        false,
        field === "original" ? [] : terms,
        field === "original" ? undefined : literal,
      );
      // Explain matches contributed solely by a book or chapter name.
      const heading =
        terms.length && !original.marks.length && !english.marks.length
          ? unit.labels
              .map((text) => passage(text, true, terms))
              .find((label) => label.marks.length)
          : undefined;
      return {
        id,
        path,
        position,
        number,
        work: unit.work,
        heading,
        original,
        english,
        transliteration: renderScript(original, result.script),
      };
    });
    return result;
  };
}
