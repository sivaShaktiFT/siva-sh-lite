/** The only data that crosses the reader boundary. No CMS objects or executable markup. */
export const kinds = [
  "epic",
  "book",
  "hymn",
  "chapter",
  "section",
  "verse",
] as const;
export type Kind = (typeof kinds)[number];
export type Text = {
  original?: string;
  english?: string;
  language?: string;
};
/** Navigation labels supplied by a projection or derived from the immediate book.
 * These never replace a source field. */
type ChapterLabels = { fallback?: string; fallbackEnglish?: string };
export type Entry = Text & {
  id: string;
  kind: Kind;
  parent: string | null;
  slug?: string;
  number?: number;
  label?: string;
  chapterType?: string;
  chapterLabel?: string;
  verseLabel?: string;
  totalBooks?: number;
  totalChapters?: number;
  totalSections?: number;
  totalVerses?: number;
  published?: boolean;

  /** Present only on projected inputs. A disagreement never changes a number. */
  sourcePath?: string;
  issue?: string;
} & ChapterLabels;
export type Source = {
  mode: "snapshot";
  label: string;
  scope: "reader";
  revision: string;
};
export type Link = ChapterLabels & {
  position?: string;
  id: string;
  kind: Kind;
  path: string;
  number?: number;
  original?: string;
  english?: string;
  label?: string;
  published?: boolean;
  totalVerses?: number;
  totalChapters?: number;
  available: number;
  issue?: string;
};
export type Heading = Link &
  Pick<
    Entry,
    | "language"
    | "chapterLabel"
    | "verseLabel"
    | "totalBooks"
    | "totalSections"
    | "chapterType"
  >;
export type Verse = Text & {
  position?: string;
  id: string;
  path: string;
  number?: number;
  label?: string;
  citation?: string;
  published?: boolean;
  issue?: string;
};
export type Turn = {
  path: string;
  chapter?: number;
  section?: number;
  label: string;
};
export type Screen = {
  source: Source;
  path: string;
  works: number;
  records: number;
  unplaced: number;
};
export type LibraryPage = Screen & { view: "library"; items: Heading[] };
export type ContentsPage = Screen & {
  view: "contents";
  trail: Heading[];
  items: Link[];
};
export type ReaderPage = Screen & {
  view: "reader";
  trail: Heading[];
  siblings: Link[];
  chapters?: Link[];
  verses: Verse[];
  ranges: string[];
  singles: number[];
  /** Unrepresented or contested numbers strictly between observed unique positions in this unit. */
  gaps: { first: number; last: number }[];
  range: string;
  single: boolean;
  progress: { through: number; available: number };
  previous: Turn | null;
  next: Turn | null;
};
export type IssuePage = Screen & {
  view: "issue";
  status: 300 | 404 | 409;
  reason: string;
  trail: Heading[];
  items: Link[];
};
export const searchFields = {
  original: "Original text",
  english: "English translation",
} as const;
export type SearchField = keyof typeof searchFields;
export type SearchOptions = {
  q: string;
  field: "all" | SearchField;
  exact: boolean;
  selected: string[];
  script: "hk" | "iast" | "off";
};
export function searchUrl(options: SearchOptions, page = 1) {
  const { q, field, exact, selected, script } = options;
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (field !== "all") params.set("field", field);
  for (const slug of selected) params.append("work", slug);
  if (script !== "hk") params.set("script", script);
  if (page > 1) params.set("page", String(page));
  const path = exact ? "/search/exact" : "/search";
  return params.size ? path + "?" + params : path;
}
export type Passage = {
  text: string;
  marks: [number, number][];
};
export type Hit = Pick<Link, "id" | "path" | "position" | "number"> & {
  work: string;
  heading?: Passage;
  original: Passage;
  english: Passage;
  transliteration?: Passage;
};
export type SearchPage = Screen &
  SearchOptions & {
    view: "search";
    choices: { slug: string; name: string; count: number }[];
    results: Hit[];
    suggestion?: string;
    total: number;
    page: number;
    pages: number;
    error?: string;
  };
export type Page =
  LibraryPage | ContentsPage | ReaderPage | IssuePage | SearchPage;
export const firstOfFive = (n: number) => n - ((n - 1) % 5);
export function windowLabel(n: number) {
  const first = firstOfFive(n);
  return `${first}-${first + 4}`;
}
export const ownerPath = (id: string) => `/_id/${encodeURIComponent(id)}`;
export const title = (
  h: ChapterLabels &
    Pick<Link, "english" | "original" | "label" | "number" | "kind">,
) =>
  h.english?.trim() ||
  h.fallbackEnglish?.trim() ||
  h.original?.trim() ||
  h.label?.trim() ||
  h.fallback ||
  `${h.kind[0]?.toUpperCase()}${h.kind.slice(1)}${h.number != null ? ` ${h.number}` : ""}`;
export const readerOrigin = "https://www.siva.sh";

// Bookmarks may open a snapshot identifier. Share the numbered citation instead.
export function readingPath(page: ContentsPage | ReaderPage) {
  const unit = page.trail.at(-1);
  if (!unit || unit.issue) return;
  if (page.view === "reader" && page.single) {
    const verse = page.verses[0];
    return verse?.citation ? verse.path : undefined;
  }
  return page.path.startsWith("/_id/") ? unit.path : page.path;
}
