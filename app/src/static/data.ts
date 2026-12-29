import assert from "node:assert/strict";
import { join } from "node:path";
import type { Library } from "../data/library";
import type { WorkIndex, Reading } from "./reader";

export async function buildReadings(library: Library, out: string) {
  const catalog = await library.page("/library");
  assert(catalog.view === "library" && !catalog.unplaced);
  const write = (file: string, data: unknown) =>
    Bun.write(
      join(out, "data", file + ".bin"),
      Bun.gzipSync(JSON.stringify(data), { level: 9 }),
    );
  await Bun.write(join(out, "data/catalog.json"), JSON.stringify(catalog));
  const works = new Map<string, WorkIndex>();
  for (const entry of library.entries) {
    if (entry.kind === "verse") continue;
    const slug = entry.sourcePath?.split("/")[1];
    assert(slug);
    let work = works.get(slug);
    if (!work) {
      work = { headings: [], positions: Object.create(null) };
      works.set(slug, work);
    }
    work.headings.push(entry);
  }
  for (const { trail, slug, verses } of library.collect()) {
    const id = trail.at(-1)?.id;
    const work = works.get(slug);
    assert(id && work);
    const rows = verses.map((v): Reading => {
      assert(v.number && v.original && v.english);
      return [v.number, v.original, v.english];
    });
    work.positions[id] = rows.map(([n]) => n);
    await write("read/" + id, rows);
  }
  for (const [slug, work] of works) await write("works/" + slug, work);
}
