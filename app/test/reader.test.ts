import { test, expect } from "bun:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { readLibrary } from "../src/data/snapshot";
import { serveReader } from "../src/local/server";
import { readerOrigin, searchFields } from "../src/model";

const root = join(import.meta.dir, "../../sangrah");
const library = readLibrary(root);

test("the bundled library resolves cleanly and only supports the two reading fields", async () => {
  const page = await library.page("/library");
  assert(page.view === "library");
  expect(page.items.length).toBeGreaterThan(0);
  expect(page.unplaced).toBe(0);
  expect(page.items.reduce((sum, work) => sum + work.available, 0)).toBe(
    page.records,
  );
  expect(Object.keys(searchFields)).toEqual(["original", "english"]);
  for (const field of Object.keys(searchFields)) {
    const page = await library.search(
      new URLSearchParams({
        field,
        q: field === "english" ? "Arjuna" : "धर्म",
        work: "bhagavad-gita",
      }),
    );
    expect(page.results.length).toBeGreaterThan(0);
    const first = page.results[0];
    assert(first);
    expect(first.path.startsWith("/bhagavad-gita/")).toBe(true);
  }
});

test("the reader retains siva.sh paths, adjacent passages and citation URLs", async () => {
  for (const [from, to] of [
    ["/bhagavad-gita/1/47", "/bhagavad-gita/2/1"],
    ["/mundaka-upanishad/1/1/6-10", "/mundaka-upanishad/1/2/1-5"],
    ["/mahabharat/adi-parva/1/160", "/mahabharat/adi-parva/1/161"],
  ] as const) {
    const a = await library.page(from);
    const b = await library.page(to);
    assert(a.view === "reader" && b.view === "reader");
    expect(a.next?.path).toBe(to);
    expect(b.previous?.path).toBe(from);
    for (const v of a.verses) {
      expect(v.citation).toBe(readerOrigin + v.path);
      expect(v.english?.trim()).toBeTruthy();
      expect(v.original?.trim()).toBeTruthy();
      expect(Object.keys(v).sort()).toEqual([
        "citation",
        "english",
        "id",
        "language",
        "number",
        "original",
        "path",
      ]);
    }
  }
});

test("SSR and JSON agree with the source and local files stay inaccessible", async () => {
  const server = await serveReader(async () => library, 0);
  try {
    const path = "/bhagavad-gita/2/47";
    const get = (path: string) => fetch(new URL(path, server.url));
    const doc = await Bun.file(
      join(root, "bhagavad-gita/2/index.jsonld"),
    ).json();
    const source = doc.hasPart.find(
      (v: { position: number }) => v.position === 47,
    );
    const page = await (await get(path + "?format=json")).json();
    expect(page.verses[0].original).toBe(source.text);
    expect(page.verses[0].english).toBe(source.workTranslation.text);
    const html = await (await get(path)).text();
    expect(html).toContain('lang="sa"');
    expect(html).toContain('lang="en"');
    expect(html).toContain('aria-label="Reading progress"');
    expect(html).toContain("Bookmark verse");
    expect(html).toContain(
      'property="og:url" content="https://lite.siva.sh/bhagavad-gita/2/47"',
    );
    expect(html).toContain(
      'property="og:image" content="https://lite.siva.sh/opengraph-image.png"',
    );
    expect(html).not.toContain("noindex");
    expect(await (await get("/opengraph-image.png")).bytes()).toEqual(
      await Bun.file(
        join(import.meta.dir, "../assets/opengraph-image.png"),
      ).bytes(),
    );
    expect(
      (await get("/sivagpt-emblem.svg?motion=reduce")).headers.get(
        "content-type",
      ),
    ).toBe("image/svg+xml");
    const header = html.slice(
      html.indexOf("<header>"),
      html.indexOf("</header>"),
    );
    expect(header).not.toContain('src="/icon.svg"');
    expect(header).toContain('data-slot="siva-wordmark"');
    for (const [file, type] of [
      ["favicon.ico", "image/x-icon"],
      ["icon.svg", "image/svg+xml"],
      ["apple-touch-icon.png", "image/png"],
    ] as const) {
      expect(html).toContain(`href="/${file}"`);
      const icon = await get("/" + file);
      expect(icon.headers.get("content-type")).toBe(type);
      expect(await icon.bytes()).toEqual(
        await Bun.file(join(import.meta.dir, "../assets", file)).bytes(),
      );
    }
    for (const path of ["panchang", "jyotish"]) {
      expect(header.replace(/\s+/g, " ")).toContain(
        `href="${readerOrigin}/${path}" target="_blank" rel="noopener noreferrer"`,
      );
    }
    expect(html).toContain("SivaShakti FutureTech Private Limited");
    const license = await get("/LICENSE.txt");
    expect(license.headers.get("content-type")).toStartWith("text/plain");
    expect(await license.text()).toBe(
      await Bun.file(join(import.meta.dir, "../../LICENSE")).text(),
    );
    const temple = await get("/_lite/temple.svg");
    expect(temple.headers.get("content-type")).toBe("image/svg+xml");
    expect(await temple.text()).toContain("Kashi Vishwanath temple");
    expect(await (await get("/_lite/style.css")).text()).toContain(
      "/_lite/temple.svg",
    );
    expect(html).toContain('data-research="transliteration"');
    // Research is optional. The server-rendered verse stays faithful to the source.
    const card = html.slice(
      html.indexOf("<article"),
      html.indexOf("</article>"),
    );
    expect(card).toContain('aria-label="Verse research" hidden');
    expect(card).not.toMatch(
      /attribution|transliteration|harvard-kyoto|digitisation/i,
    );
    expect((await get("/package.json")).status).toBe(404);
    expect((await get("/app/src/main.ts")).status).toBe(404);
  } finally {
    await server.stop(true);
  }
});

test("every single and five-verse window turns both ways in canonical order", async () => {
  // Use folder and citation numbers independently of the app's navigation index.
  const volumes = new Map<string, { unit: string; numbers: number[] }[]>();
  for (const file of new Bun.Glob("**/index.jsonld").scanSync({ cwd: root })) {
    const doc = await Bun.file(join(root, file)).json();
    if (doc.hasPart[0]["@type"] !== "Quotation") continue;
    const unit =
      "/" + file.replaceAll("\\", "/").slice(0, -"/index.jsonld".length);
    const volume = unit.replace(/(?:\/\d+)+$/, "");
    const units = volumes.get(volume) ?? [];
    const numbers = doc.hasPart.map((q: { position: number }) => q.position);
    units.push({ unit, numbers });
    volumes.set(volume, units);
  }
  let singles = 0;
  for (const units of volumes.values()) {
    units.sort((a, b) => a.unit.localeCompare(b.unit, "en", { numeric: true }));
    for (const range of [false, true]) {
      const paths = units.flatMap(({ unit, numbers }) =>
        Array.from(
          new Set(
            numbers.map((n) => {
              const start = Math.floor((n - 1) / 5) * 5 + 1;
              return unit + "/" + (range ? start + "-" + (start + 4) : n);
            }),
          ),
        ),
      );
      for (const [i, path] of paths.entries()) {
        const page = await library.page(path);
        assert(page.view === "reader", path);
        assert.equal(page.previous?.path, paths[i - 1], path);
        assert.equal(page.next?.path, paths[i + 1], path);
        if (!range) singles++;
      }
    }
  }
  expect(singles).toBe(library.info.records);
}, 60000);

test("ranked search finds local titles, citations and passages across scripts", async () => {
  const find = (q: string) =>
    library.search(new URLSearchParams({ q, script: "iast" }));
  for (const q of [
    "Bhagavad Gita 2.47",
    "Bhagavad Gita २:४७",
    "https://www.siva.sh/bhagavad-gita/2/47",
    "/bhagavad-gita/2/47",
  ]) {
    const page = await find(q);
    expect(page.total).toBe(1);
    expect(page.results[0]?.path).toBe("/bhagavad-gita/2/47");
  }
  expect((await find("Bhagavad Gita 2.9999")).total).toBe(0);
  expect((await find("Bhagavad Gītā")).results[0]?.path).toBe(
    "/bhagavad-gita/1/1",
  );
  expect((await find("right to action")).results[0]?.path).toBe(
    "/bhagavad-gita/2/47",
  );
  expect((await find("Lord of Kashi")).results[0]?.english.text).toMatch(
    /lord of kashi/i,
  );
  for (const q of [
    "धर्मक्षेत्रे कुरुक्षेत्रे",
    "dharmakṣetre kurukṣetre",
    "dharmakSetre kurukSetre",
    "dharmakshetre kurukshetre",
  ]) {
    const result = (await find(q)).results[0];
    assert(result?.transliteration);
    expect(result.path).toBe("/bhagavad-gita/1/1");
    expect(result.original.marks.length).toBeGreaterThan(0);
    expect(result.transliteration.text).toContain("dharmakṣetre");
    expect(result.transliteration.marks.length).toBe(
      result.original.marks.length,
    );
  }
  expect((await find("ॐ")).total).toBeGreaterThan(0);
  const typo = await find("Arjnua");
  expect(typo.total).toBe(0);
  expect(typo.suggestion).toBe("arjuna");
});

test("facets count unique verses, combine works and retain stable pages", async () => {
  const params = new URLSearchParams({ q: "Arjuna" });
  const all = await library.search(params);
  expect(all.total).toBe(all.choices.reduce((sum, c) => sum + c.count, 0));
  const works = ["bhagavad-gita", "siva-purana"];
  for (const slug of works) params.append("work", slug);
  const page = await library.search(params);
  expect(page.total).toBe(
    all.choices
      .filter((c) => works.includes(c.slug))
      .reduce((sum, c) => sum + c.count, 0),
  );
  expect(
    page.results.every((h) =>
      works.some((slug) => h.path.startsWith("/" + slug + "/")),
    ),
  ).toBe(true);
  params.set("page", "2");
  const second = await library.search(params);
  expect(second.total).toBe(page.total);
  expect(second.results.length).toBeGreaterThan(0);
  expect(
    second.results.some((h) => page.results.some((first) => first.id === h.id)),
  ).toBe(false);
  params.set("work", "nonexistent");
  expect((await library.search(params)).error).toBeTruthy();
  expect(
    (await library.search(new URLSearchParams({ field: "invalid" }))).error,
  ).toBeTruthy();
  expect(
    (await library.search(new URLSearchParams({ page: "-2" }))).error,
  ).toBeTruthy();
});

test("literal search keeps exact punctuation, fields and intact graphemes", async () => {
  const find = (q: string, field: string) =>
    library.search(
      new URLSearchParams({ q, field, work: "bhagavad-gita", script: "off" }),
      true,
    );
  expect((await find("Arjuna", "original")).total).toBe(0);
  expect((await find("arJUna", "english")).total).toBeGreaterThan(0);
  expect((await find("Arjuna.*", "english")).total).toBe(0);
  const verse = (await find("क्ष", "original")).results[0];
  assert(verse);
  expect(verse.transliteration).toBeUndefined();
  expect(verse.english.marks).toEqual([]);
  const [mark] = verse.original.marks;
  assert(mark);
  expect(verse.original.text.slice(...mark)).toContain("क्षे");
});

test("search subroutes serve local SSR, JSON and long transliterations", async () => {
  const server = await serveReader(async () => library, 0);
  try {
    const get = (path: string) => fetch(new URL(path, server.url));
    const html = await (
      await get("/search/exact?q=Arjuna&work=bhagavad-gita")
    ).text();
    expect(html).toContain('action="/search/exact"');
    expect(html).toContain('aria-label="Search verses and passages"');
    expect(html).toContain("<mark>Arjuna</mark>");
    expect(html).toContain('href="/bhagavad-gita/');
    const long = await (
      await get("/search?format=json&q=/caraka-samhita/sutra-sthana/25/40")
    ).json();
    expect(long.results[0].original.text.length).toBeGreaterThan(4096);
    expect(long.results[0].transliteration.text.length).toBeGreaterThan(4096);
    const injected = await (
      await get("/search?q=%3Cscript%3Eunsafe%3C/script%3E")
    ).text();
    expect(injected).not.toContain("<script>unsafe</script>");
    expect((await get("/search/unknown")).status).toBe(404);
  } finally {
    await server.stop(true);
  }
});
