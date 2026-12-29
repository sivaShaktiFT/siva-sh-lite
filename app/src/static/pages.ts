import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { documentHtml } from "../assets";
import type { Library } from "../data/library";
import { escapeText } from "../ui/html";

const namespace = "http://www.sitemaps.org/schemas/sitemap/0.9";

export async function buildPages(
  library: Library,
  out: string,
  base: string,
  site: string,
) {
  const maps: string[] = [];
  const urls: string[] = [];
  function flush() {
    const name = `sitemap-${maps.length + 1}.xml.gz`;
    const xml = `<urlset xmlns="${namespace}">${urls.join("\n")}</urlset>`;
    writeFileSync(join(out, name), Bun.gzipSync(xml, { level: 9 }));
    maps.push(`<sitemap><loc>${escapeText(site)}/${name}</loc></sitemap>`);
    urls.length = 0;
  }
  function index(path: string) {
    urls.push(`<url><loc>${escapeText(site + path)}</loc></url>`);
    if (urls.length === 50000) flush();
  }
  const home = documentHtml(await library.page("/library"), base, site);
  await Bun.write(join(out, "index.html"), home);
  await Bun.write(join(out, "library/index.html"), home);
  index("/");
  for (const exact of [false, true]) {
    const page = await library.search(new URLSearchParams(), exact);
    await Bun.write(
      join(out, page.path, "index.html"),
      documentHtml(page, base, site),
    );
    index(page.path + "/");
  }
  for (const entry of library.entries) {
    if (entry.kind === "verse") continue;
    const path = entry.sourcePath!;
    const page = await library.page(path);
    assert(page.view === "contents" || page.view === "reader");
    const directory = join(out, path);
    await Bun.write(
      join(directory, "index.html"),
      documentHtml(page, base, site),
    );
    index(path + "/");
    if (page.view !== "reader") continue;
    // GitHub Pages resolves extensionless links to sibling .html files.
    // Avoid a directory per verse and keep overlapping ranges out of the sitemap.
    for (const label of [...page.singles, ...page.ranges]) {
      const reading = await library.page(path + "/" + label);
      assert(reading.view === "reader");
      writeFileSync(
        join(directory, label + ".html"),
        documentHtml(reading, base, site),
      );
      if (reading.single) index(reading.path);
    }
  }
  if (urls.length) flush();
  await Bun.write(
    join(out, "sitemap.xml"),
    `<sitemapindex xmlns="${namespace}">${maps.join("\n")}</sitemapindex>`,
  );
  await Bun.write(
    join(out, "robots.txt"),
    `User-agent: *\nAllow: /\nSitemap: ${site}/sitemap.xml\n`,
  );
}
