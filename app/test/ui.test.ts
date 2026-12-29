import { expect, test } from "bun:test";
import { join } from "node:path";
import { readLibrary } from "../src/data/snapshot";
import { app, initialState } from "../src/ui/app";
import { metadata, pageHead, siteOrigin } from "../src/ui/metadata";
import { ownerPath } from "../src/model";
import { render } from "../src/ui/html";
import { searchTools } from "../src/ui/search";

const library = readLibrary(join(import.meta.dir, "../../sangrah"));

function attributes(markup: string, selector: string, name: string) {
  const values: (string | null)[] = [];
  new HTMLRewriter()
    .on(selector, {
      element(node) {
        values.push(node.getAttribute(name));
      },
    })
    .transform(markup);
  return values;
}

function labels(markup: string, selector: string) {
  const values: string[] = [];
  new HTMLRewriter()
    .on(selector, {
      element() {
        values.push("");
      },
      text({ text }) {
        values[values.length - 1] += text;
      },
    })
    .transform(markup);
  return values.map((value) => value.trim());
}

test("the menu and shortcut follow the current Library or Bookmarks view", async () => {
  const page = await library.page("/library");
  for (const hash of ["", "#saved"]) {
    const markup = render(app(page, { ...initialState(), hash }), "/lite");
    const current = `/lite/library${hash}`;
    expect(attributes(markup, "header a[aria-current]", "href")).toEqual([
      current,
      current,
    ]);
    expect(
      attributes(markup, "header a[aria-current] [data-slot]", "data-slot"),
    ).toEqual(["route-icon"]);
    expect(labels(pageHead(metadata(page, hash), siteOrigin), "title")).toEqual(
      [`${hash ? "Bookmarks" : "Library"} · siva.sh Lite`],
    );
    expect(markup.includes('id="library-search"')).toBe(!hash);
    expect(markup.includes('data-group="tags"')).toBe(!hash);
  }
});

test("only the Lite menu ends with a link to the equivalent full-site address", async () => {
  for (const [path, expected] of [
    ["/", "/"],
    ["/library", "/library"],
    ["/bhagavad-gita", "/bhagavad-gita"],
    ["/bhagavad-gita/2/47", "/bhagavad-gita/2/47"],
    ["/bhagavad-gita/2/46-50", "/bhagavad-gita/2/46-50"],
    [ownerPath("bhagavad-gita_2_47"), "/bhagavad-gita/2/47"],
    ["/_issues", "/library"],
    ["/missing", "/library"],
  ] as const) {
    const markup = render(app(await library.page(path)), "/lite");
    const link =
      '#siva-menu a[target="_blank"][rel~="noopener"][rel~="noreferrer"]';
    expect(attributes(markup, link, "href").at(-1)).toBe(
      "https://www.siva.sh" + expected,
    );
    expect(labels(markup, "#siva-menu a").at(-1)).toStartWith("siva.sh");
    expect(labels(markup, "#siva-menu a .brand")).toEqual(["siva.sh"]);
    expect(labels(markup, '#siva-menu small[lang="sa"]')).toEqual([
      "अत्र तत्र सर्वत्र",
    ]);
  }
});

test("verse cards use a red arrow for the siva.sh source link", async () => {
  const markup = render(app(await library.page("/bhagavad-gita/2/47")));
  expect(attributes(markup, ".card-top a.source-link", "href")).toEqual([
    "https://www.siva.sh/bhagavad-gita/2/47",
  ]);
  expect(attributes(markup, ".source-link .brand-arrow", "class")).toEqual([
    "brand-arrow red",
  ]);
});

test("the last menu link translates search and work filters into full-site parameters", async () => {
  const page = await library.search(
    new URLSearchParams("q=Arjuna&field=english&work=bhagavad-gita&page=2"),
    true,
  );
  const markup = render(app(page), "/lite");
  const href = attributes(markup, "#siva-menu a", "href").at(-1);
  const url = new URL(href!.replaceAll("&amp;", "&"));
  expect(url.origin + url.pathname).toBe("https://www.siva.sh/search");
  expect(Object.fromEntries(url.searchParams)).toEqual({
    "verse[query]": "Arjuna",
    "verse[refinementList][literature_name][0]": "bhagavad-gita",
    "verse[page]": "2",
  });
});

test("numbered volumes keep distinct previews even when their source titles coincide", async () => {
  const page = await library.page("/rig-veda/mandal-4/1");
  expect(metadata(page).name).toBe("Chapter 1 · Mandal 4 · Rig Veda");
});

test("the Library sorts the records column numerically in both directions", async () => {
  const page = await library.page("/library");
  if (page.view !== "library") throw Error("Expected the Library");
  const state = initialState();
  const initial = render(app(page, state));
  expect(initial.includes('data-group="sort by"')).toBe(false);
  expect(
    attributes(initial, ".library .table .columns button[data-sort]", "id"),
  ).toEqual(["sort-name", "sort-available", "sort-type"]);
  expect(labels(initial, "#sort-available")).toEqual(["records"]);
  expect(attributes(initial, ".listed .record-count", "class")).toHaveLength(
    page.items.length,
  );
  for (const desc of [false, true]) {
    state.browse.sorting = { column: "available", desc };
    const markup = render(app(page, state));
    expect(attributes(markup, ".book .titles small", "class")).toEqual([]);
    const counts = labels(markup, ".listed .record-count").map((label) =>
      label.replace(/\s+records?$/, ""),
    );
    const sorted = page.items
      .map((item) => item.available)
      .sort((a, b) => (desc ? b - a : a - b));
    expect(counts).toEqual(sorted.map((n) => n.toLocaleString("en-US")));
    expect(attributes(markup, "#sort-available", "data-direction")).toEqual([
      desc ? "descending" : "ascending",
    ]);
  }
});

test("the lite badge identifies the menu and leaves verse citations intact", async () => {
  const page = await library.page("/bhagavad-gita/2/47");
  const markup = render(app(page, initialState()));
  expect(markup).toContain('<span data-slot="badge">lite</span>');
  expect(attributes(markup, ".logo [data-slot]", "data-slot")).toEqual([
    "siva-wordmark",
    "badge",
  ]);
  expect(attributes(markup, ".citation [data-slot]", "data-slot")).toEqual([
    "siva-wordmark",
  ]);
});

test("the source accordion credits siva.sh with its wordmark", async () => {
  const markup = render(app(await library.page("/library")));
  expect(markup).toContain("Sanskrit &amp; English from ");
  expect(
    attributes(markup, '[data-group="source"] strong [data-slot]', "data-slot"),
  ).toEqual(["siva-wordmark"]);
});

test("search tools link to siva.sh without sharing the local query or filters", () => {
  for (const exact of [false, true]) {
    const markup = render(
      searchTools({
        q: "Arjuna",
        field: "english",
        selected: ["bhagavad-gita"],
        exact,
        script: "hk",
      }),
      "/lite",
    );
    const link = '[data-group="tools"] a[target="_blank"][rel~="noreferrer"]';
    expect(attributes(markup, link, "href")).toEqual([
      "https://www.siva.sh/search",
    ]);
    expect(attributes(markup, `${link} [data-slot]`, "data-slot")).toEqual([
      "siva-wordmark",
    ]);
    expect(attributes(markup, `${link} .brand-arrow.red svg`, "width")).toEqual(
      ["8"],
    );
  }
});

test("the footer keeps social profiles external and the license under the site path", async () => {
  const markup = render(app(await library.page("/library")), "/lite");
  const profiles = {
    Facebook: "https://www.facebook.com/sivashaktift/",
    Instagram: "https://www.instagram.com/sivashaktift/",
    Threads: "https://www.threads.net/@sivashaktift",
    X: "https://x.com/sivaShaktiFT",
    YouTube: "https://www.youtube.com/@sivashaktift",
    GitHub: "https://github.com/sivaShaktiFT",
  };
  const links = "footer .socials a";
  expect(attributes(markup, links, "aria-label")).toEqual(
    Object.keys(profiles),
  );
  expect(attributes(markup, links, "href")).toEqual(Object.values(profiles));
  const safe = `${links}[target="_blank"][rel~="noopener"][rel~="noreferrer"] svg`;
  expect(attributes(markup, safe, "aria-hidden")).toEqual(
    Object.keys(profiles).map(() => "true"),
  );
  expect(attributes(markup, "footer .license a", "href")).toEqual([
    "/lite/LICENSE.txt",
  ]);
});

test("a reading marks the active chapter in the outline", async () => {
  const page = await library.page("/bhagavad-gita/2/47");
  const markup = render(app(page));
  expect(attributes(markup, "header a[aria-current]", "href")).toEqual([]);
  expect(attributes(markup, ".outline a[aria-current]", "href")).toEqual([
    "/bhagavad-gita/2",
  ]);
  expect(attributes(markup, ".outline a[aria-current] .dot", "class")).toEqual([
    "dot accent",
  ]);
});
