import { html } from "./html";
import {
  type Heading,
  type LibraryPage,
  type Link,
  ownerPath,
  title,
} from "../model";
import { brandArrow, icon } from "./icons";
import { type Mark } from "./preferences";
import { details, group, names } from "./controls";

export type BrowseState = {
  query: string;
  filter: string[];
  contentsQuery: string;
  sorting: { column: "name" | "type" | "available"; desc: boolean };
};

export function createBrowseState(): BrowseState {
  return {
    query: "",
    filter: [],
    contentsQuery: "",
    sorting: { column: "name", desc: false },
  };
}

export function bindBrowse(
  root: HTMLElement,
  state: BrowseState,
  go: (path: string) => void,
  redraw: () => void,
) {
  // A shorter list can otherwise leave the field and all its matches above
  // the viewport. Keep the pinned field in place and reveal the first match.
  function filterResults() {
    const search = root.querySelector(".search");
    const results = search?.nextElementSibling;
    if (search && results) {
      const delta =
        results.getBoundingClientRect().top -
        search.getBoundingClientRect().bottom;
      if (delta < 0) window.scrollBy({ top: delta, behavior: "instant" });
    }
    redraw();
  }

  const update = (event: Event) => {
    if (event instanceof InputEvent && event.isComposing) return;
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) return;
    if (input.id === "library-search") state.query = input.value;
    else if (input.id === "contents-search") state.contentsQuery = input.value;
    else return;
    filterResults();
  };
  root.addEventListener("input", update);
  root.addEventListener("compositionend", update);
  root.addEventListener("submit", (event) => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement) || form.id !== "library-form")
      return;
    event.preventDefault();
    const path = form.dataset.destination;
    if (path) go(path);
  });
  root.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest<HTMLButtonElement>(
      "button[data-filter], button[data-sort]",
    );
    if (!button) return;
    const { filter, sort } = button.dataset;
    if (filter !== undefined) {
      state.filter = !filter
        ? []
        : state.filter.includes(filter)
          ? state.filter.filter((item) => item !== filter)
          : [...state.filter, filter];
      filterResults();
    } else if (sort === "name" || sort === "type" || sort === "available") {
      state.sorting = {
        column: sort,
        desc: sort === state.sorting.column && !state.sorting.desc,
      };
      redraw();
    }
  });
}

function fold(s: string) {
  return s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, (m) => (m.charCodeAt(0) < 0x370 ? "" : m))
    .toLowerCase()
    .replace(/[-_./]+/g, " ");
}

export function matching(query: string) {
  const words = fold(query).trim().split(/\s+/).filter(Boolean);
  return (item: Link) => {
    if (!words.length) return true;
    const text = fold(
      [
        item.path,
        item.number,
        item.english,
        item.original,
        item.fallback,
        item.fallbackEnglish,
        item.label,
        item.id,
      ].join(" "),
    );
    return words.every((word) => text.includes(word));
  };
}

function lookup(raw: string) {
  const address =
    raw
      .trim()
      .replace(/^(?:https?:\/\/)?(?:www\.)?siva\.sh(?=\/)/i, "")
      .split(/[?#]/)[0] ?? "";
  if (!address.includes("/")) return;
  const path = address.startsWith("/") ? address : `/${address}`;
  return /^\/[a-z0-9_-]+(?:\/[a-z0-9-]+)*\/?$/i.test(path) ? path : undefined;
}

function sortButton(
  sorting: BrowseState["sorting"],
  column: BrowseState["sorting"]["column"],
  label: string,
) {
  const direction =
    sorting.column === column
      ? sorting.desc
        ? "descending"
        : "ascending"
      : "";
  return html`
    <button
      type="button"
      class="pulse"
      id="sort-${column}"
      data-sort="${column}"
      data-direction="${direction}"
      aria-label="Sort by ${label}${direction && `, currently ${direction}`}"
    >
      ${label} ${icon(direction ? "up" : "sort", 14)}
    </button>
  `;
}

function savedLink(mark: Mark) {
  const name = mark.name.endsWith(mark.path)
    ? mark.name
        .slice(0, -mark.path.length)
        .replace(/·?\s*$/, "")
        .trim()
    : mark.name;
  return html`
    <a class="saved pulse" href="${ownerPath(mark.id)}">
      ${brandArrow()}
      <span class="titles">${name}<small>${mark.path}</small></span>
    </a>
  `;
}

export function filters(
  page: LibraryPage,
  state: BrowseState,
  recent: Mark | null,
  showSaved = false,
) {
  const resume = recent && group("continue reading", savedLink(recent));
  if (showSaved)
    return html`
      ${group("navigation", html`<a class="jump pulse" href="/library">${brandArrow()} Library</a>`)}
      ${resume}
    `;
  const tags = [...new Set(page.items.map((item) => item.kind))].sort();
  return html`
    ${group(
      "tags",
      html`<fieldset class="filters">
        <legend class="sr-only">Library tags</legend>
        ${["", ...tags].map(
          (tag) => html`
            <button
              type="button"
              class="pulse"
              id="filter-${tag || "all"}"
              data-filter="${tag}"
              aria-pressed="${String(tag ? state.filter.includes(tag) : !state.filter.length)}"
            >
              ${tag || "all"}
            </button>
          `,
        )}
      </fieldset>`,
    )}
    ${resume}
  `;
}

function bookmarks(marks: Mark[]) {
  return html`
    <div class="library">
      <h1>Bookmarks</h1>
      <div class="table">
        ${marks.map(savedLink)}
        ${!marks.length && html`<p class="empty">Select the heart on a verse to save it here.</p>`}
      </div>
    </div>
  `;
}

function row(item: Heading) {
  return html`
    <div class="listed columns">
      <a class="book pulse" href="${item.path}">
        ${brandArrow()}
        <span class="titles">${names(item)}</span>
      </a>
      <span class="record-count"
        >${item.available.toLocaleString("en-US")}<span class="sr-only">
          records</span
        ></span
      >
      <details data-group="work-${item.id}">
        <summary class="pulse">
          <span class="pill">${item.kind}</span>
          <span class="sr-only">details for ${title(item)}</span>
          ${icon("up", 16)}
        </summary>
        <div class="more">
          <a class="jump pulse" href="${item.path}">read ${brandArrow()}</a>
          ${details(item)}
        </div>
      </details>
    </div>
  `;
}

export function library(
  page: LibraryPage,
  state: BrowseState,
  marks: Mark[],
  showSaved: boolean,
) {
  if (showSaved) return bookmarks(marks);
  const { query, filter, sorting } = state;
  const matches = matching(query);
  const rows = page.items.filter(
    (item) => (!filter.length || filter.includes(item.kind)) && matches(item),
  );
  rows.sort((a, b) => {
    const compare =
      sorting.column === "available"
        ? a.available - b.available
        : sorting.column === "type"
          ? a.kind.localeCompare(b.kind, "en")
          : title(a).localeCompare(title(b), "en");
    return (sorting.desc ? -1 : 1) * compare;
  });
  const direct = lookup(query);
  const passages =
    query.trim() && !direct && !rows.length
      ? "/search?" + new URLSearchParams({ q: query.trim() })
      : undefined;
  return html`
    <div class="library">
      <h1 class="sr-only">Library</h1>
      <form
        id="library-form"
        class="search"
        data-destination="${direct ?? rows[0]?.path ?? passages}"
      >
        <label>
          <input
            id="library-search"
            aria-label="Search library"
            type="search"
            placeholder="Search library by name..."
            value="${query}"
          />
        </label>
        ${direct && html`<button class="pulse" type="submit">open ${brandArrow()}</button>`}
      </form>
      <div class="table">
        <div class="columns">
          ${sortButton(sorting, "name", "name")}
          ${sortButton(sorting, "available", "records")}
          ${sortButton(sorting, "type", "tag")}
        </div>
        ${rows.map(row)}
        ${
          !rows.length &&
          html`<p class="empty" role="status">
            ${
              direct
                ? html`<a class="jump pulse" href="${direct}"
                    >${brandArrow()} ${direct}</a
                  >`
                : passages
                  ? html`<a class="jump pulse" href="${passages}"
                      >${icon("find")} Search passages for “${query.trim()}”</a
                    >`
                  : "No results."
            }
          </p>`
        }
      </div>
      <p class="sr-only" role="status">${rows.length} of ${page.works} works</p>
    </div>
  `;
}
