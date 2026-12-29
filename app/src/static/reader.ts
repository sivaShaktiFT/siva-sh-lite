import { type Entry, type LibraryPage, type Page } from "../model";
import { createReader } from "../data/reader-index";

export type WorkIndex = {
  headings: Entry[];
  positions: Record<string, number[]>;
};
export type Reading = [number, string, string];

// Build the same navigation index as the server, but only for the open
// work. Positions suffice to resolve ranges, gaps and adjacent passages.
function indexWork(work: WorkIndex, library: LibraryPage) {
  const entries = work.headings.slice();
  for (const h of work.headings) {
    for (const number of work.positions[h.id] ?? [])
      entries.push({
        kind: "verse",
        id: h.id + "_" + number,
        number,
        parent: h.id,
        sourcePath: h.sourcePath + "/" + number,
        language: "sanskrit",
      });
  }
  return createReader(entries, library.source);
}

export function staticReader(read: <T>(file: string) => Promise<T>) {
  let library: LibraryPage | undefined;
  let active: { slug: string; index: ReturnType<typeof indexWork> } | undefined;
  let unit: { id: string; verses: Reading[] } | undefined;
  return async function page(path: string): Promise<Page> {
    library ??= await read<LibraryPage>("catalog.json");
    const { items, view: _, path: __, ...info } = library;
    path = path.replace(/\/$/, "") || "/";
    if (path === "/" || path === "/index.html")
      return { ...library, path: "/" };
    if (path === "/library") return library;
    // Bookmarks store the snapshot identifier. Resolve it locally, never
    // interpolate arbitrary URL input into a file name.
    let slug = path.split("/")[1];
    if (slug === "_id") {
      try {
        slug = decodeURIComponent(path.slice(5)).split("_")[0];
      } catch {
        slug = undefined;
      }
    }
    const root = items.find((item) => item.path === "/" + slug);
    if (!root || root.issue) {
      const empty = createReader([], library.source);
      return Object.assign(await empty.page(path), info);
    }
    const key = root.path.slice(1);
    if (active?.slug !== key)
      active = {
        slug: key,
        index: indexWork(
          await read<WorkIndex>("works/" + key + ".bin"),
          library,
        ),
      };
    const result = await active.index.page(path);
    Object.assign(result, info);
    if (result.view === "reader") {
      const id = result.trail.at(-1)?.id;
      if (!id) throw Error("Missing reading unit");
      if (unit?.id !== id)
        unit = { id, verses: await read<Reading[]>("read/" + id + ".bin") };
      for (const verse of result.verses) {
        const pair = unit.verses.find(([number]) => number === verse.number);
        if (!pair) throw Error("Incomplete reading");
        verse.original = pair[1];
        verse.english = pair[2];
      }
    }
    return result;
  };
}
