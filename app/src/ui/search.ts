import { html } from "./html";
import { loading } from "./loading";
import {
  type Hit,
  type Passage,
  type SearchOptions,
  type SearchPage,
  readerOrigin,
  searchFields,
  searchUrl,
} from "../model";
import { brand, brandArrow, icon } from "./icons";
import { group } from "./controls";
import { sarvagyaCredit } from "./research-tools";

const format = (n: number) => n.toLocaleString("en-US");

export function literature(
  page: SearchPage,
  value: SearchOptions,
  more: boolean,
) {
  const selected = new Set(value.selected);
  const choices = page.choices.filter(
    ({ count, slug }) => count || selected.has(slug),
  );
  // Keep every checked work visible, even if its count drops to zero.
  const collapsed = choices.filter(
    ({ slug }, i) => i < 10 || selected.has(slug),
  );
  const shown = more ? choices : collapsed;
  return group(
    "literature",
    html`
      <div class="literature">
        ${selected.size > 0 && html`<button class="pulse" type="button" data-action="clear-filters">clear filters</button>`}
        ${shown.map(
          ({ slug, name, count }) => html`
            <label>
              <input
                type="checkbox"
                name="work"
                form="verse-search"
                value="${slug}"
                ${selected.has(slug) && "checked"}
              />
              <span>${name}</span>
              <small>${format(count)}</small>
            </label>
          `,
        )}
        ${!choices.length && html`<p>No matching works</p>`}
        ${
          choices.length > collapsed.length &&
          html`
            <button
              class="pulse"
              type="button"
              data-action="more"
              aria-expanded="${String(more)}"
            >
              ${more ? "show less" : "show more"}
            </button>
          `
        }
      </div>
    `,
  );
}

function options(choices: Record<string, string>, selected: string) {
  return Object.entries(choices).map(
    ([key, name]) => html`
      <option value="${key}" ${key === selected && "selected"}>${name}</option>
    `,
  );
}

export function searchTools(value: SearchOptions) {
  const language = html`
    <div class="search-tools">
      <label>
        transliteration
        <select name="script" form="verse-search" aria-label="Search script">
          ${options({ hk: "hk", iast: "iast", off: "off" }, value.script)}
        </select>
      </label>
      ${sarvagyaCredit("transliteration by sarvagya")}
    </div>
  `;
  const tools = html`
    <div class="search-tools">
      <label>
        search in
        <select name="field" form="verse-search" aria-label="Search field">
          ${options({ all: "All fields", ...searchFields }, value.field)}
        </select>
      </label>
      <label>
        match
        <select name="match">
          ${options({ ranked: "Best match", exact: "Exact phrase" }, value.exact ? "exact" : "ranked")}
        </select>
      </label>
      ${value.exact && html`<small>Match spacing, punctuation and accents. English ignores case.</small>`}
      <small class="search-notice">
        For more powerful semantic and contextual search, visit
        <a
          href="${readerOrigin}/search"
          target="_blank"
          rel="noopener noreferrer"
          title="Open siva.sh search in a new tab"
          ><span>${brand()}/search</span>${brandArrow(8)}</a
        >
      </small>
    </div>
  `;
  return html`${group("language", language)}${group("tools", tools)}`;
}

function highlight({ text, marks }: Passage) {
  let cursor = 0;
  const parts = marks.map(([start, end]) => {
    const before = text.slice(cursor, start);
    cursor = end;
    return html`${before}<mark>${text.slice(start, end)}</mark>`;
  });
  return html`${parts}${text.slice(cursor)}`;
}

function pagination(page: SearchPage) {
  const { page: current, pages } = page;
  if (pages < 2) return;
  const start = Math.max(1, Math.min(pages - 4, current - 2));
  const numbers = Array.from(
    { length: Math.min(5, pages) },
    (_, i) => start + i,
  );
  return html`
    <nav aria-label="Search results" class="result-links">
      ${
        current > 1 &&
        html`
          <a
            class="pulse"
            href="${searchUrl(page, current - 1)}"
            rel="prev"
            aria-label="Go to previous page"
            >&lt;-</a
          >
        `
      }
      ${numbers.map(
        (n) => html`
          <a
            class="pulse"
            href="${searchUrl(page, n)}"
            aria-label="Go to page ${n} of ${pages}"
            ${current === n && html`aria-current="page"`}
            >${n}</a
          >
        `,
      )}
      ${
        current < pages &&
        html`
          <a
            class="pulse"
            href="${searchUrl(page, current + 1)}"
            rel="next"
            aria-label="Go to next page"
            >-&gt;</a
          >
        `
      }
    </nav>
  `;
}

function activeFilters(page: SearchPage) {
  if (!page.exact && page.field === "all" && !page.selected.length) return;
  const chips = page.choices
    .filter((c) => page.selected.includes(c.slug))
    .map((c) => {
      const selected = page.selected.filter((s) => s !== c.slug);
      return html`
        <a
          class="pulse"
          href="${searchUrl({ ...page, selected })}"
          aria-label="Remove ${c.name} filter"
        >
          ${c.name}${icon("close", 13)}
        </a>
      `;
    });
  return html`<div class="active-filters">
    ${page.exact && html`<span>Exact phrase</span>`}
    ${page.field !== "all" && html`<span>${searchFields[page.field]}</span>`}
    ${chips}
  </div>`;
}

function hint(page: SearchPage) {
  if (page.suggestion) {
    const href = searchUrl({ ...page, q: page.suggestion });
    return html`Did you mean
      <a class="pulse" href="${href}">${page.suggestion}</a>?`;
  }
  if (page.exact)
    return html`<a class="pulse" href="${searchUrl({ ...page, exact: false })}"
      >Try best match</a
    >`;
  if (page.selected.length || page.field !== "all")
    return html`<a
      class="pulse"
      href="${searchUrl({ ...page, selected: [], field: "all" })}"
      >Search all works and fields</a
    >`;
  return "Check the spelling or try fewer words.";
}

function hit(h: Hit) {
  return html`
    <a class="result pulse" href="${h.path}" title="${h.work}">
      <div class="result-source">
        ${brandArrow()}
        <span>${brand()}${h.position ?? h.path}</span>
      </div>
      ${h.heading && html`<p class="matched-heading">${highlight(h.heading)}</p>`}
      <p lang="sa" class="original">${highlight(h.original)}</p>
      ${h.transliteration && html`<p lang="sa-Latn" class="roman">${highlight(h.transliteration)}</p>`}
      <p lang="en">${highlight(h.english)}</p>
    </a>
  `;
}

function results(page: SearchPage) {
  if (page.error)
    return html`<p role="alert" class="empty">
      ${page.error} <a class="pulse" href="${page.path}">Reset search</a>
    </p>`;
  return html`
    ${activeFilters(page)} ${page.results.map(hit)} ${pagination(page)}
    <div class="result-summary" role="status">
      ${
        page.total
          ? html`<span
              >${format(page.total)}
              ${page.total === 1 ? "verse" : "verses"}</span
            >`
          : html`<span>No matching verses</span><span>${hint(page)}</span>`
      }
      ${page.pages > 1 && html`<span>Page ${format(page.page)} of ${format(page.pages)}</span>`}
    </div>
  `;
}

export function find(page: SearchPage, value: SearchOptions) {
  return html`
    <div class="find">
      <h1 class="sr-only">Search</h1>
      <form
        id="verse-search"
        role="search"
        method="get"
        action="${value.exact ? "/search/exact" : "/search"}"
        class="search"
      >
        <input
          type="search"
          id="phrase"
          aria-label="Search verses and passages"
          name="q"
          placeholder="Search..."
          maxlength="120"
          value="${value.q}"
          autocomplete="off"
        />
      </form>
      <div class="search-progress">${loading("Searching…")}</div>
      ${results(page)}
    </div>
  `;
}
