import {
  type Entry,
  firstOfFive,
  type Heading,
  type Kind,
  type Link,
  ownerPath,
  type Page,
  readerOrigin,
  type Source,
  type Turn,
  title,
  type Verse,
  windowLabel,
} from "../model";

function assert(
  condition: unknown,
  message = "Invalid reader index",
): asserts condition {
  if (!condition) throw Error(message);
}

export type { Entry, Kind, Page, SearchField, Source, Text } from "../model";

type Node = {
  item: Entry;
  path?: string;
  issue?: string;
  parent?: Node;
  children: Node[];
  visible: boolean;
  available: number;
};
type Point = { unit: Node; rows: Node[]; label: string; through: number };
type Route = { first: number; count: number; points: Point[] };
type Unit = { singles: Route; windows: Route };
const byNumber = (a: Node, b: Node) =>
  (a.item.number ?? Number.POSITIVE_INFINITY) -
    (b.item.number ?? Number.POSITIVE_INFINITY) ||
  a.item.id.localeCompare(b.item.id);
const positive = (n: unknown): n is number =>
  typeof n === "number" && Number.isInteger(n) && n > 0 && n <= 2147483647;
const slug = (s: string | undefined) =>
  !!s && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s);
const routes: Record<Kind, (Kind | undefined)[]> = {
  epic: [undefined],
  book: [undefined, "epic"],
  hymn: [undefined],
  chapter: ["book"],
  section: ["chapter"],
  verse: ["hymn", "section", "chapter"],
};
function address(item: Entry, parent?: Node) {
  if (
    !routes[item.kind].includes(parent?.item.kind) ||
    !!item.parent !== !!parent
  )
    return;
  if (
    parent &&
    (!parent.path ||
      (parent.item.kind === "chapter" &&
        (parent.item.chapterType === "sectioned") !==
          (item.kind === "section")))
  )
    return;
  const named = ["epic", "hymn", "book"].includes(item.kind);
  if (named ? !slug(item.slug) : !positive(item.number)) return;
  return `${parent?.path ?? ""}/${named ? item.slug : item.number}`;
}
function path(node: Node) {
  return node.path && !node.issue ? node.path : ownerPath(node.item.id);
}
function chapterFallback(n: Node) {
  const text = n.parent?.item.chapterLabel?.trim();
  const { kind, number, original } = n.item;
  if (kind !== "chapter" || !text || original?.trim() || !positive(number))
    return;
  const digits = /\p{Script=Devanagari}/u.test(text)
    ? String(number).replace(/\d/g, (c) =>
        String.fromCharCode(0x966 + Number(c)),
      )
    : number;
  return `${text} ${digits}`;
}
function link(n: Node): Link {
  const {
    id,
    kind,
    number,
    original,
    english,

    label,
    totalVerses,
    totalChapters,
    published,
  } = n.item;
  return {
    id,
    kind,
    path: path(n),
    fallback: n.item.fallback ?? chapterFallback(n),
    fallbackEnglish: n.item.fallbackEnglish,
    position: n.issue ? (n.path ?? n.item.sourcePath) : undefined,
    number,
    label,
    totalVerses,
    totalChapters,
    available: n.available,
    published: n.visible ? published : false,
    issue: n.issue,
    ...(kind === "verse" ? {} : { original, english }),
  };
}
function heading(n: Node): Heading {
  const {
    language,

    chapterLabel,
    verseLabel,
    totalBooks,
    totalSections,
    chapterType,
  } = n.item;
  return {
    ...link(n),

    language,

    chapterLabel,
    verseLabel,
    totalBooks,
    totalSections,
    chapterType,
  };
}
function languageOf(n: Node) {
  for (let h: Node | undefined = n; h; h = h.parent)
    if (h.item.language) return h.item.language;
}
function ancestors(n?: Node) {
  const trail: Heading[] = [];
  for (let i = n; i; i = i.parent) trail.unshift(heading(i));
  return trail;
}
function turn(to?: Point): Turn | null {
  if (!to) return null;
  const { unit, label } = to;
  const section = unit.item.kind === "section" ? unit : undefined;
  const chapter = section
    ? section.parent
    : unit.item.kind === "chapter"
      ? unit
      : undefined;
  return {
    path: `${unit.path}/${label}`,
    chapter: chapter?.item.number,
    section: section?.item.number,
    label,
  };
}

/** Index each actual citation once. Shared positions are reachable by identity only.
 * Links can cross units inside a volume but never silently change books. */
function indexVolume(volume: Node, units: Map<Node, Unit>) {
  const singles: Point[] = [];
  const windows: Point[] = [];
  function add(node: Node) {
    if (node.item.kind === "chapter" && node.item.chapterType === "sectioned") {
      for (const child of node.children)
        if (child.item.kind === "section") add(child);
      return;
    }
    const first = singles.length;
    const start = windows.length;
    let group: Point | undefined;
    const collisions = new Set(
      node.children.flatMap((v) =>
        v.issue && positive(v.item.number) ? [firstOfFive(v.item.number)] : [],
      ),
    );
    for (const v of node.children) {
      const n = v.item.number;
      if (v.item.kind !== "verse" || !v.path || v.issue || !positive(n))
        continue;
      const through = singles.length + 1;
      singles.push({ unit: node, rows: [v], label: String(n), through });
      if (collisions.has(firstOfFive(n)) || n > 2147483645) continue;
      const label = windowLabel(n);
      if (!group || label !== group.label) {
        group = { unit: node, rows: [], label, through };
        windows.push(group);
      }
      group.rows.push(v);
      group.through = through;
    }
    units.set(node, {
      singles: { first, count: singles.length - first, points: singles },
      windows: { first: start, count: windows.length - start, points: windows },
    });
  }
  if (volume.item.kind === "hymn") add(volume);
  else for (const n of volume.children) add(n);
}

export function createReader(entries: readonly Entry[], source: Source) {
  const all = new Map<string, Node>();
  const paths = new Map<string, Node[]>();
  const roots: Node[] = [];
  const units = new Map<Node, Unit>();
  const issues: Node[] = [];
  const groups = new Map<Kind, Node[]>();
  for (const item of entries) {
    assert(item.id && !all.has(item.id), "Missing or duplicate owner");
    const node: Node = {
      item,
      children: [],
      available: 0,
      visible: item.published !== false,
      issue: item.issue,
    };
    all.set(item.id, node);
    const list = groups.get(item.kind) ?? [];
    list.push(node);
    groups.set(item.kind, list);
  }
  const active = new Map<string, Node>();
  const hiddenPaths = new Set<string>();
  for (const kind of [
    "epic",
    "book",
    "hymn",
    "chapter",
    "section",
    "verse",
  ] as const) {
    for (const node of groups.get(kind) ?? []) {
      const { item } = node;
      const parent = item.parent ? all.get(item.parent) : undefined;
      const validParent = parent && routes[kind].includes(parent.item.kind);
      node.visible &&= validParent ? parent.visible : !item.parent;
      node.path = address(item, parent);
      // Detect collisions before applying visibility. Never show or choose a hidden competitor.
      if (source.scope === "reader" && !node.visible) {
        if (node.path) hiddenPaths.add(node.path);
        continue;
      }
      active.set(item.id, node);
      if (validParent) {
        node.parent = parent;
        parent.children.push(node);
      }
      if (!node.path) node.issue ??= "Unresolved hierarchy or citation number";
      else if (item.sourcePath !== undefined && item.sourcePath !== node.path)
        node.issue ??= "Stored URL differs from the numbered path";
      if (!item.parent && routes[kind].includes(undefined)) roots.push(node);
      if (node.path) {
        const list = paths.get(node.path) ?? [];
        list.push(node);
        paths.set(node.path, list);
      }
    }
  }
  let records = 0;
  for (const n of active.values()) {
    if (
      n.path &&
      ((paths.get(n.path)?.length ?? 0) > 1 || hiddenPaths.has(n.path))
    )
      n.issue = "More than one owner at this position";
    if (n.parent?.issue) n.issue ??= "Unresolved parent identity";
    if (n.issue) issues.push(n);
    if (n.children.length) n.children.sort(byNumber);
    if (n.item.kind === "verse") {
      records++;
      for (let p: Node | undefined = n; p; p = p.parent) p.available++;
    }
  }
  roots.sort((a, b) =>
    (a.item.english || a.item.slug || a.item.id).localeCompare(
      b.item.english || b.item.slug || b.item.id,
      "en",
    ),
  );
  for (const node of active.values())
    if (node.item.kind === "book" || node.item.kind === "hymn")
      indexVolume(node, units);
  const info = {
    source,
    works: roots.length,
    records,
    unplaced: issues.length,
  };
  const items = roots.map(heading);
  const outlines = new WeakMap<Node, Link[]>();
  function outline(parent: Node | undefined, kind: Kind) {
    if (!parent) return [];
    let links = outlines.get(parent);
    if (!links) {
      links = parent.children.map(link);
      outlines.set(parent, links);
    }
    // Malformed mixed content must never be offered as a chapter or a section.
    return links.every((s) => s.kind === kind)
      ? links
      : links.filter((s) => s.kind === kind);
  }

  function display(rows: Node[]): Verse[] {
    return rows.map((n) => {
      const { id, number, original, english } = n.item;
      return {
        id,
        number,
        original,
        english,
        language: languageOf(n),
        path: path(n),
        citation: readerOrigin + path(n),
      };
    });
  }
  async function page(request: string): Promise<Page> {
    const url = request.replace(/\/$/, "") || "/";
    const base = { ...info, path: url };
    const problem = (
      reason: string,
      status: 300 | 404 | 409 = 404,
      rows: Node[] = [],
      parent?: Node,
    ): Page => ({
      ...base,
      view: "issue",
      status,
      reason,
      trail: ancestors(parent),
      items: rows.map(link),
    });
    if (url === "/" || url === "/library")
      return { ...base, view: "library", items };
    if (url === "/_issues")
      return problem(
        "Positions requiring an identity or number check",
        300,
        issues,
      );
    if (url.length > 2048) return problem("Unknown literature path");
    const key = url.startsWith("/_id/") ? url.slice(5) : undefined;
    let target: Node | undefined;
    if (key) {
      try {
        target = active.get(decodeURIComponent(key));
      } catch {
        return problem("Invalid owner identifier");
      }
    } else {
      const matches = paths.get(url);
      if (matches && (matches.length > 1 || matches[0]?.issue))
        return problem(
          "Check this address and choose a record by identity.",
          300,
          matches,
          matches[0]?.parent,
        );
      target = matches?.[0];
    }
    if (
      target &&
      target.item.kind !== "verse" &&
      (!units.has(target) || !target.children.length)
    )
      return {
        ...base,
        view: "contents",
        trail: ancestors(target),
        items: target.children.map(link),
      };
    const single = target?.item.kind === "verse";
    const cut = url.lastIndexOf("/");
    const prefix = paths.get(url.slice(0, cut));
    const unit = single
      ? target?.parent
      : (target ?? (!key && prefix?.length === 1 ? prefix[0] : undefined));
    const trail = ancestors(unit);
    const index = unit && units.get(unit);
    const peers =
      unit && unit.item.kind !== "hymn"
        ? outline(unit.parent, unit.item.kind)
        : [];
    const chapters =
      unit?.item.kind === "section"
        ? outline(unit.parent?.parent, "chapter")
        : undefined;
    if (single && target && (target.issue || !index)) {
      return {
        ...base,
        view: "reader",
        trail,
        siblings: peers,
        chapters,
        verses: display([target]),
        ranges: [],
        singles: [],
        gaps: [],
        range: "",
        single: true,
        progress: { through: 0, available: 0 },
        previous: null,
        next: null,
      };
    }
    if (!unit || !index)
      return problem("No matching library address", 404, [], prefix?.[0]);
    const groups = index.windows.points.slice(
      index.windows.first,
      index.windows.first + index.windows.count,
    );
    const positions = index.singles.points.slice(
      index.singles.first,
      index.singles.first + index.singles.count,
    );
    const ranges = groups.map((p) => p.label);
    const singles = positions.map((p) => Number(p.label));
    const gaps: { first: number; last: number }[] = [];
    for (let j = 1; j < singles.length; j++) {
      const earlier = singles[j - 1];
      const later = singles[j];
      if (earlier !== undefined && later !== undefined && later - earlier > 1)
        gaps.push({ first: earlier + 1, last: later - 1 });
    }
    if (target === unit && !groups.length && positions[0])
      return page(ownerPath(positions[0].rows[0]?.item.id ?? ""));
    const cursor = single ? index.singles : index.windows;
    const label = target
      ? single
        ? String(target.item.number)
        : groups[0]?.label
      : url.slice(cut + 1);
    const local = single
      ? singles.indexOf(Number(label))
      : ranges.indexOf(label ?? "");
    if (local < 0) {
      const rows = unit.children.filter((c) => c.issue);
      // As in the public reader, a hyphen requests five positions from its start.
      // Emit only standard window links and exact single-verse citations.
      const numbered = label?.match(/^([1-9][0-9]{0,9})-([1-9][0-9]{0,9})$/u);
      if (!target && numbered) {
        const start = Number(numbered[1]);
        const end = start + 4;
        const within = (n?: number) => positive(n) && start <= n && n <= end;
        const actual = positions.filter((p) => within(Number(p.label)));
        const last = actual.at(-1);
        if (last && positive(end) && !rows.some((v) => within(v.item.number))) {
          // A partial window can overlap a pasted range without adding any readings.
          const before = groups.findLast((p) =>
            p.rows.some((v) => Number(v.item.number) < start),
          );
          const after = groups.find((p) =>
            p.rows.some((v) => Number(v.item.number) > end),
          );
          const range = `${start}-${end}`;
          return {
            ...base,
            view: "reader",
            trail,
            siblings: peers,
            chapters,
            verses: display(actual.flatMap((p) => p.rows)),
            ranges: ranges.includes(range) ? ranges : [...ranges, range],
            singles,
            gaps,
            range,
            single: false,
            progress: {
              through: last.through,
              available: index.singles.points.length,
            },
            previous: turn(before ?? cursor.points[cursor.first - 1]),
            next: turn(after ?? cursor.points[cursor.first + cursor.count]),
          };
        }
      }
      return problem(
        rows.length
          ? "Resolve the shared or unnumbered positions."
          : "No reading at this number in this source",
        rows.length ? 409 : 404,
        rows,
        unit,
      );
    }
    const i = cursor.first + local;
    const point = cursor.points[i];
    assert(point);
    return {
      ...base,
      view: "reader",
      trail,
      siblings: peers,
      chapters,
      verses: display(point.rows),
      ranges,
      singles,
      gaps,
      range: single ? windowLabel(Number(label)) : point.label,
      single,
      progress: {
        through: point.through,
        available: index.singles.points.length,
      },
      previous: turn(cursor.points[i - 1]),
      next: turn(cursor.points[i + 1]),
    };
  }
  function* collect() {
    // Share title and citation metadata across every verse of a unit.
    for (const unit of active.values()) {
      if (!unit.children.some((child) => child.item.kind === "verse")) continue;
      const trail = ancestors(unit);
      const book = trail.find((h) => h.kind === "book" || h.kind === "hymn");
      yield {
        slug: trail[0]?.path.slice(1) ?? "",
        work: book ? title(book) : "Unplaced reading",
        trail,
        verses: unit.children
          .filter((child) => child.item.kind === "verse")
          .map((child) => child.item),
      };
    }
  }
  function lookup(id: string) {
    const node = active.get(id);
    assert(node);
    return link(node);
  }
  return { page, info, collect, items, lookup };
}
