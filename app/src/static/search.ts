import type { Screen } from "../model";
import type { Reading } from "./reader";
import {
  type SearchIndex,
  type searchHeading,
  searchPages,
} from "../data/search";
import { fold } from "../data/search-text";

export type SearchManifest = {
  info: Omit<Screen, "path">;
  works: [string, string][];
  units: (ReturnType<typeof searchHeading> & {
    path: string;
    numbers: number[];
  })[];
  shards: number[];
};
type Column = "original" | "english" | "roman";

export async function openSearch(base: string) {
  async function data(path: string) {
    const response = await fetch(new URL("data/" + path, base));
    if (!response.ok) throw new Error("Unavailable search data");
    return response;
  }
  async function compressed<T>(name: string): Promise<T> {
    const file = await data("search/" + name + ".bin");
    if (!file.body) throw new Error("Missing search data");
    const body = file.body.pipeThrough(new DecompressionStream("gzip"));
    return new Response(body).json();
  }
  const manifest = await compressed<SearchManifest>("index");
  return searchPages(manifest.info, manifest.works, () => {
    const units: SearchIndex["units"] = manifest.units.map(
      ({ path, numbers, ...meta }) => ({
        ...meta,
        rows: numbers.map((number) => {
          const sourcePath = path + "/" + number;
          return {
            item: {
              number,
              sourcePath,
              id: sourcePath.slice(1).replaceAll("/", "_"),
            },
            original: "",
            english: "",
            roman: "",
          };
        }),
      }),
    );
    const rows = units.flatMap((unit) => unit.rows);
    // Each shard is shared across concurrent keystrokes. Drop failed requests
    // so a retry does not refetch the other shards of a large column.
    const requests = new Map<string, Promise<void>>();
    const folded = new Set<Column>();
    async function load(column: Column, exact: boolean) {
      let offset = 0;
      await Promise.all(
        manifest.shards.map((size, i) => {
          const name = column + "-" + i;
          const start = offset;
          offset += size;
          let request = requests.get(name);
          if (!request) {
            request = compressed<string[]>(name)
              .then((values) => {
                if (values.length !== size)
                  throw new Error("Invalid search column");
                for (const [j, text] of values.entries()) {
                  const row = rows[start + j]!;
                  if (column === "roman") row.roman = text;
                  else row.item[column] = text;
                }
              })
              .catch((error) => {
                requests.delete(name);
                throw error;
              });
            requests.set(name, request);
          }
          return request;
        }),
      );
      // Exact queries can skip normalization entirely. The Roman column is
      // already folded at build time.
      if (!exact && column !== "roman" && !folded.has(column)) {
        for (const row of rows) row[column] = fold(row.item[column]!);
        folded.add(column);
      }
    }
    return {
      units,
      link: ({ id, number, sourcePath }) => ({ id, number, path: sourcePath! }),
      async prepare(terms, field, exact) {
        const columns: Column[] = [];
        const latin = terms.some((t) => !t.native);
        const native = terms.some((t) => t.native);
        if (field !== "original" && (exact || latin || terms.length > 1))
          columns.push("english");
        if (field !== "english") {
          if (exact || native || terms.length > 1) columns.push("original");
          if (latin) columns.push("roman");
        }
        await Promise.all(columns.map((column) => load(column, exact)));
      },
      async hydrate(items) {
        // A previous search may have supplied both texts from the index and
        // never fetched the reading files. On an offline reload, reuse those
        // cached columns even if the new filter searches just one language.
        if (navigator.onLine === false && "caches" in globalThis) {
          for (const column of ["original", "english"] as const) {
            if (items.every((item) => item[column])) continue;
            const first = new URL("data/search/" + column + "-0.bin", base);
            if (await caches.match(first).catch(() => undefined))
              await load(column, true).catch(() => {});
          }
        }
        // Empty searches and direct citations need only the reader files for
        // their visible page. No search columns are needed in those cases.
        const readings = new Map<string, Promise<Reading[]>>();
        await Promise.all(
          items.map(async (item) => {
            if (item.original && item.english) return;
            const unit = item.id.slice(0, item.id.lastIndexOf("_"));
            let request = readings.get(unit);
            if (!request) {
              request = data("read/" + unit + ".json").then((file) =>
                file.json(),
              );
              readings.set(unit, request);
            }
            const verse = (await request).find(([n]) => n === item.number);
            if (!verse) throw new Error("Unavailable search result");
            item.original = verse[1];
            item.english = verse[2];
          }),
        );
      },
    };
  });
}
