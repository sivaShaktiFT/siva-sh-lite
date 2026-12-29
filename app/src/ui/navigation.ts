import { html } from "./html";
import { readerOrigin, readingPath, type Page } from "../model";
import { brand, brandArrow, icon } from "./icons";

export function findPath(page: Page) {
  const root = "trail" in page ? page.trail[0] : undefined;
  return root && !root.issue
    ? `/search?work=${encodeURIComponent(root.path.slice(1))}`
    : "/search";
}

function fullSite(page: Page) {
  if (page.view === "library") return readerOrigin + page.path;
  if (page.view === "search") {
    const url = new URL("/search", readerOrigin);
    if (page.q) url.searchParams.set("verse[query]", page.q);
    page.selected.forEach((slug, i) =>
      url.searchParams.set(
        `verse[refinementList][literature_name][${i}]`,
        slug,
      ),
    );
    if (page.page > 1) url.searchParams.set("verse[page]", String(page.page));
    return url.href;
  }
  const path =
    page.view === "reader" || page.view === "contents"
      ? readingPath(page)
      : undefined;
  return readerOrigin + (path ?? "/library");
}

type Route = {
  label: string;
  hint: string;
  href: string;
  glyph: Parameters<typeof icon>[0];
  current?: boolean;
};

const socials = [
  ["Facebook", "facebook", "https://www.facebook.com/sivashaktift/"],
  ["Instagram", "instagram", "https://www.instagram.com/sivashaktift/"],
  ["Threads", "threads", "https://www.threads.net/@sivashaktift"],
  ["X", "x", "https://x.com/sivaShaktiFT"],
  ["YouTube", "youtube", "https://www.youtube.com/@sivashaktift"],
  ["GitHub", "github", "https://github.com/sivaShaktiFT"],
] as const;

function routes(page: Page, saved: boolean): Route[] {
  return [
    {
      label: "Search",
      hint: "Find verses by word or meaning",
      href: findPath(page),
      glyph: "find",
      current: page.view === "search",
    },
    {
      label: "Library",
      hint: "Browse works by name or tag",
      href: "/library",
      glyph: "book",
      current: page.view === "library" && !saved,
    },
    {
      label: "Bookmarks",
      hint: "Read saved verses",
      href: "/library#saved",
      glyph: "heart",
      current: saved,
    },
    {
      label: "Panchang",
      hint: "View a day by date and place",
      href: readerOrigin + "/panchang",
      glyph: "calendar",
    },
    {
      label: "Jyotish",
      hint: "Study your birth chart",
      href: readerOrigin + "/jyotish",
      glyph: "stars",
    },
  ];
}

function link(route: Route, menu = false) {
  const { href, current, label, glyph, hint } = route;
  const external = href.startsWith(readerOrigin);
  return html`<a
    href="${href}"
    ${external && html`target="_blank" rel="noopener noreferrer" title="Open ${label} on siva.sh in a new tab"`}
    class="pulse"
    ${current && html`aria-current="page"`}
  >
    ${menu && html`<span data-slot="route-icon">${icon(glyph, 20)}</span>`}
    <span
      >${label}${external && brandArrow(12, "gray")}${menu && html`<small>${hint}</small>`}</span
    >
  </a>`;
}

export function navigation(page: Page, hash: string, dark: boolean) {
  const items = routes(page, page.view === "library" && hash === "#saved");
  const links = items.map((route) => link(route));
  const header = html`<header>
    <div>
      <div class="menu">
        <button type="button" class="logo" popovertarget="siva-menu">
          ${brand()}
          <span data-slot="badge">lite</span>
          <span class="sr-only">navigation</span>${icon("up", 12)}
        </button>
        <nav id="siva-menu" popover="auto" aria-label="Siva menu">
          ${items.map((route) => link(route, true))}
          <a
            class="pulse"
            href="${fullSite(page)}"
            target="_blank"
            rel="noopener noreferrer"
            title="Open on siva.sh in a new tab"
          >
            <span data-slot="route-icon">${icon("globe", 20)}</span>
            <span
              >${brand()}${brandArrow(12, "gray")}<small lang="sa"
                >अत्र तत्र सर्वत्र</small
              ></span
            >
          </a>
        </nav>
      </div>
      <nav aria-label="Primary">${links}</nav>
      <div class="head-tools">
        <a
          class="pulse phone-link"
          href="${findPath(page)}"
          aria-label="Search passages"
          >${icon("find")}</a
        >
        <button
          class="pulse"
          type="button"
          title="Toggle theme"
          aria-label="Dark mode"
          aria-pressed="${String(dark)}"
          data-action="theme"
        >
          ${icon(dark ? "light" : "dark")}
        </button>
        <a
          class="pulse phone-link"
          href="/library#saved"
          aria-label="Open bookmarks"
          >${icon("heart", 19)}</a
        >
      </div>
    </div>
  </header>`;
  const footer = html`<footer>
    <nav aria-label="Footer">${links}</nav>
    <nav class="socials" aria-label="SivaShaktiFT social profiles">
      ${socials.map(
        ([label, glyph, href]) =>
          html`<a
            href="${href}"
            aria-label="${label}"
            title="Open SivaShaktiFT on ${label} in a new tab"
            target="_blank"
            rel="noopener noreferrer"
            >${icon(glyph, 24)}</a
          >`,
      )}
    </nav>
    <p class="license">
      Licensed under the
      <a
        href="/LICENSE.txt"
        target="_blank"
        rel="noopener noreferrer"
        title="Read the GNU Affero General Public License in a new tab"
        >GNU AGPL v3</a
      >
    </p>
    <p class="copyright">
      © 2021 – ${new Date().getFullYear()} SivaShakti FutureTech Private Limited
    </p>
  </footer>`;
  return { header, footer };
}

// Keep native click, tap, Escape and keyboard behavior. Only a mouse opens on hover.
export function bindMenu(root: HTMLElement) {
  const menu = root.querySelector<HTMLElement>("#siva-menu")!;
  const trigger = root.querySelector<HTMLButtonElement>(".logo")!;
  const region = trigger.parentElement!;
  let timer: ReturnType<typeof setTimeout>;
  let preview = false;
  region.addEventListener("pointerenter", (event) => {
    if (event.pointerType !== "mouse") return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (!menu.isConnected || menu.matches(":popover-open")) return;
      menu.showPopover({ source: trigger });
      preview = true;
    }, 150);
  });
  region.addEventListener("pointerleave", () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (menu.isConnected && !menu.matches(":focus-within"))
        menu.hidePopover();
    }, 150);
  });
  trigger.addEventListener("click", (event) => {
    clearTimeout(timer);
    if (preview && menu.matches(":popover-open")) event.preventDefault();
    preview = false;
  });
}
