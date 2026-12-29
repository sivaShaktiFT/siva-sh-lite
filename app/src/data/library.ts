import type { Entry, Source } from "../model";
import { createReader } from "./reader-index";
import { createSearch } from "./search";

export type { Entry, Kind, Page, SearchField, Source, Text } from "../model";

export function createLibrary(entries: readonly Entry[], source: Source) {
  const { page, info, collect, items, lookup } = createReader(entries, source);
  const search = createSearch(info, items, collect, lookup);
  return { page, info, search, collect, entries };
}
export type Library = ReturnType<typeof createLibrary>;
