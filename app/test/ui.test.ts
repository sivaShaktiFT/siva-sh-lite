import { expect, test } from "bun:test";
import { join } from "node:path";
import { readLibrary } from "../src/data/snapshot";
import { app, documentTitle, initialState } from "../src/ui/app";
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
    expect(documentTitle(page, hash)).toBe(
      `${hash ? "Bookmarks" : "Library"} | siva.sh Lite`,
    );
    expect(markup.includes('id="library-search"')).toBe(!hash);
    expect(markup.includes('data-group="tags"')).toBe(!hash);
  }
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
