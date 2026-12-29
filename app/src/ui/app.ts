import { contents, outline, problem } from "./contents";
import { navigation } from "./navigation";
import { createBrowseState, filters, library } from "./library";
import { find, literature, searchTools } from "./search";
import { html, type Html } from "./html";
import { type Page, type SearchOptions, title } from "../model";
import { breadcrumb, reading } from "./reader";
import { researchTools } from "./research-tools";
import { brand, brandArrow, icon } from "./icons";
import { defaults, type Mark } from "./preferences";
import { details, group, settings } from "./controls";

export function workTitle(page: Page, hash = "") {
  if (page.view === "library")
    return hash === "#saved" ? "Bookmarks" : "Library";
  if (page.view === "search") return "Search";
  const h = page.trail.find((n) => n.kind === "book") ?? page.trail[0];
  return h ? title(h) : "Library";
}
export function documentTitle(page: Page, hash = "") {
  return `${workTitle(page, hash)}${page.view === "reader" ? ` — ${page.path}` : ""} | siva.sh Lite`;
}

export type Side = "left" | "right";
export function initialState() {
  return {
    prefs: { ...defaults },
    marks: [] as Mark[],
    recent: null as Mark | null,
    browse: createBrowseState(),
    more: false,
    draft: null as SearchOptions | null,
    hash: "",
    drawer: null as Side | null,
    ready: false,
  };
}
type State = ReturnType<typeof initialState>;

function rail(side: Side, drawer: Side | null, children: Html) {
  const role = side === "left" ? "navigation" : "tools";
  const open = side === drawer;
  return html`<aside
    id="${side}"
    class="rail ${side}${open ? " open" : ""}"
    ${open && html`role="dialog" aria-modal="true"`}
    aria-label="${role}"
    data-slot="reader-${side}-sidebar"
  >
    <div class="drawer-bar">
      <button
        class="close pulse"
        type="button"
        aria-label="Close"
        data-action="close"
      >
        ${icon("close")}
      </button>
    </div>
    ${children}
  </aside>`;
}

function panes(page: Page, state: State) {
  const { prefs, marks, recent, browse, hash, draft, more } = state;
  switch (page.view) {
    case "library":
      return [
        filters(page, browse, recent, hash === "#saved"),
        library(page, browse, marks, hash === "#saved"),
      ];
    case "search":
      return [
        literature(page, draft ?? page, more),
        find(page, draft ?? page),
        searchTools(draft ?? page),
      ];
    case "reader":
      return [outline(page), reading(page, prefs, marks), researchTools()];
    case "contents":
      return [
        outline(page),
        contents(page, browse),
        breadcrumb(page.trail, page.path),
      ];
    case "issue":
      return [breadcrumb(page.trail, page.path), problem(page)];
  }
}

function source(page: Page) {
  return group(
    "source",
    html`<div class="info">
      <strong>${page.source.label} from ${brand()}</strong>
      <p>
        ${page.works} works with ${page.records.toLocaleString("en-US")} verse
        records
      </p>
      ${page.unplaced > 0 && html`<a class="pulse" href="/_issues">${brandArrow()}${page.unplaced} positions to check</a>`}
      <code>SHA-256 ${page.source.revision}</code>
      <button class="pulse" type="button" data-action="refresh">
        ${icon("refresh", 16)}Refresh index
      </button>
    </div>`,
    false,
  );
}

export function app(page: Page, state = initialState()) {
  const { drawer, prefs } = state;
  const [left, centre, right] = panes(page, state);
  const name = workTitle(page, state.hash);
  const { header, footer } = navigation(page, state.hash, prefs.dark);
  const classes = [
    "shell",
    state.ready && "ready",
    ...(["dark", "focus", "mono", "wide"] as const).filter((k) => prefs[k]),
  ]
    .filter(Boolean)
    .join(" ");
  return html`<div class="${classes}" data-source-size="${prefs.sourceSize}">
    ${header}
    <div class="layout ${page.view}-layout">
      <nav
        class="mobile-strip"
        aria-label="Page controls"
        data-slot="reader-mobile-toolbar"
      >
        ${(["left", "right"] as const).map(
          (side) =>
            html`<a
              class="pulse"
              href="#${side}"
              ${state.ready && html`role="button" aria-haspopup="dialog"`}
              aria-controls="${side}"
              data-action="${side}"
              aria-expanded="${String(drawer === side)}"
              aria-label="Open ${name} ${side === "left" ? "navigation" : "tools"}"
            >
              ${icon(side === "left" ? "links" : "tools")}${side === "left" ? "navigation" : "tools"}
            </a>`,
        )}
        <span>${name}</span>
      </nav>
      ${drawer && html`<button type="button" tabindex="-1" class="shade" aria-label="Dismiss drawer" data-action="close"></button>`}
      ${rail("left", drawer, html`${left}`)}
      <main data-slot="reader-centre-pane" aria-busy="false">
        <div class="page-content">${centre}</div>
        ${footer}
      </main>
      ${rail(
        "right",
        drawer,
        html`${right}${settings(prefs, page.view === "reader" || page.view === "contents")}
        ${page.view === "contents" && page.trail.map((h) => group(h.kind + " details", details(h), false))}
        ${source(page)}`,
      )}
    </div>
    <div class="toast" role="status" hidden></div>
  </div>`;
}
