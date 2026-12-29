import { bindMenu, findPath } from "./navigation";
import { app, initialState, type Side, workTitle } from "./app";
import { updateHead } from "./metadata";
import { loading } from "./loading";
import { bindResearch } from "./research";
import { bindBrowse } from "./library";
import { render } from "./html";
import { type Page, type SearchOptions, searchUrl, type Verse } from "../model";
import { bindSettings } from "./controls";
import { loadPreferences, savePreferences } from "./preferences";

export type Load = (
  url: URL,
  signal: AbortSignal,
  refresh: boolean,
  previous?: Page,
) => Promise<Page>;
const base = document.documentElement.dataset.base ?? "";
const current = () =>
  (location.pathname.slice(base.length) || "/") +
  location.search +
  location.hash;

async function copy(verse: Verse, toast: (s: string) => void) {
  const value = [
    verse.citation ?? new URL(base + verse.path, location.origin).href,
    verse.original,
    verse.english,
  ]
    .filter(Boolean)
    .join("\n\n");
  try {
    await navigator.clipboard.writeText(value);
    toast("Reading and citation copied");
  } catch {
    window.prompt("Copy reading and citation", value);
  }
}

// Keep focus and selection when a live filter, setting or page of results changes.
function focusKey(node: Element | null) {
  if (!node) return;
  if (node.id) return "#" + CSS.escape(node.id);
  for (const key of ["data-pref", "data-action", "name"]) {
    const value = node.getAttribute(key);
    if (!value) continue;
    const id = node.getAttribute("data-id") ?? node.getAttribute("value");
    return (
      `[${key}="${CSS.escape(value)}"]` +
      (id
        ? `[${node.hasAttribute("data-id") ? "data-id" : "value"}="${CSS.escape(id)}"]`
        : "")
    );
  }
}

export function start(load: Load, initial?: Page) {
  const root = document.getElementById("app")!;
  const mountResearch = bindResearch(root);
  const state = initialState();
  state.ready = true;
  state.hash = location.hash;
  Object.assign(state, loadPreferences());
  if (!initial)
    root.innerHTML = render(
      loading("Opening siva.sh Lite…", { dark: state.prefs.dark }),
      base,
    );
  const offsets = new Map<string, number>();
  let page: Page;
  let previousPath = base + current();
  let task: AbortController | undefined;
  let debounce: ReturnType<typeof setTimeout> | undefined;
  let messageTimer: ReturnType<typeof setTimeout> | undefined;
  let composing = false;
  history.scrollRestoration = "manual";

  function toast(text: string) {
    clearTimeout(messageTimer);
    const notice = root.querySelector<HTMLElement>(".toast");
    if (!notice) return;
    notice.textContent = text;
    notice.hidden = !text;
    if (text) messageTimer = setTimeout(() => toast(""), 4200);
  }
  function draw(reset = false) {
    const active = document.activeElement;
    const focus = reset ? undefined : focusKey(active);
    const selection =
      active instanceof HTMLInputElement ? active.selectionStart : null;
    const groups = new Map<string, boolean>();
    for (const el of root.querySelectorAll<HTMLDetailsElement>(
      "details[data-group]",
    )) {
      if (!reset && el.dataset.group !== "settings")
        groups.set(el.dataset.group!, el.open);
    }
    const scrolls = new Map(
      Array.from(root.querySelectorAll<HTMLElement>(".rail"), (rail) => [
        rail.id,
        rail.scrollTop,
      ]),
    );
    root.innerHTML = render(app(page, state), base);
    bindMenu(root);
    mountResearch(page);
    for (const el of root.querySelectorAll<HTMLDetailsElement>(
      "details[data-group]",
    )) {
      el.open = groups.get(el.dataset.group!) ?? el.open;
    }
    if (!reset)
      for (const rail of root.querySelectorAll<HTMLElement>(".rail"))
        rail.scrollTop = scrolls.get(rail.id) ?? 0;
    if (focus) {
      const next = root.querySelector<HTMLElement>(focus);
      next?.focus({ preventScroll: true });
      if (
        next instanceof HTMLInputElement &&
        selection != null &&
        active instanceof HTMLInputElement
      )
        next.setSelectionRange(selection, active.selectionEnd);
    }
    if (state.drawer) {
      for (const region of root.querySelectorAll<HTMLElement>(
        "header, .mobile-strip, main",
      ))
        region.inert = true;
    }
    document.body.style.overflow = state.drawer ? "hidden" : "";
    if (reset || state.drawer === "left") {
      const link = root.querySelector<HTMLElement>(
        '.outline [aria-current="page"],.numbers [aria-current="page"]',
      );
      const rail = document.getElementById("left");
      if (link && rail && link.offsetTop > rail.clientHeight - 100)
        rail.scrollTop = link.offsetTop - rail.clientHeight / 3;
    }
    if (state.drawer && !document.activeElement?.closest(".rail.open"))
      root
        .querySelector<HTMLElement>(".rail.open .close")
        ?.focus({ preventScroll: true });
    if (task) busy(true);
  }

  function drawer(side: Side | null) {
    const last = state.drawer;
    state.drawer = side;
    draw();
    if (!side && last)
      root
        .querySelector<HTMLElement>(`[data-action="${last}"]`)
        ?.focus({ preventScroll: true });
  }
  function busy(on: boolean) {
    root.querySelector("main")?.setAttribute("aria-busy", String(on));
    const button = root.querySelector<HTMLButtonElement>(
      '[data-action="refresh"]',
    );
    if (button) button.disabled = on;
  }
  function cancel() {
    clearTimeout(debounce);
    task?.abort();
    task = undefined;
    busy(false);
  }
  function show(next: Page, refine = false) {
    if (page?.path !== next.path) state.browse.contentsQuery = "";
    if (next.view !== "search") state.more = false;
    if (!refine) {
      state.draft = null;
      state.drawer = null;
      composing = false;
    }
    state.hash = location.hash;
    page = next;
    updateHead(page, state.hash);
    if (page.view === "reader") {
      const first = page.verses[0];
      if (first)
        state.recent = {
          id: first.id,
          path: first.path,
          name: workTitle(page) + " " + first.path,
        };
      savePreferences(state);
    }
    draw(!refine);
  }

  async function go(
    path: string,
    options: {
      pop?: boolean;
      refresh?: boolean;
      refine?: boolean;
      replace?: boolean;
    } = {},
  ) {
    const url = new URL(path, location.origin);
    if (url.origin !== location.origin) return;
    cancel();
    const controller = new AbortController();
    task = controller;
    busy(true);
    const { pop, refresh, refine, replace } = options;
    try {
      const next = await load(url, controller.signal, !!refresh, page);
      if (controller.signal.aborted) return;
      if (!next.view) throw Error("Page unavailable");
      const destination = base + url.pathname + url.search + url.hash;
      if (page && next.source.revision !== page.source.revision) {
        location.replace(destination);
        return;
      }
      offsets.delete(previousPath);
      offsets.set(previousPath, window.scrollY);
      if (offsets.size > 64) offsets.delete(offsets.keys().next().value!);
      previousPath = destination;
      if (
        !pop &&
        destination !== location.pathname + location.search + location.hash
      ) {
        if (replace) history.replaceState(null, "", destination);
        else history.pushState(null, "", destination);
      }
      const top = refresh
        ? window.scrollY
        : pop
          ? (offsets.get(destination) ?? 0)
          : 0;
      show(next, refine);
      window.scrollTo({ top, behavior: "instant" });
      if (!refine && next.view === "search" && !next.q && !pop)
        document.getElementById("phrase")?.focus({ preventScroll: true });
      if (url.hash === "#find")
        document.getElementById("library-search")?.focus();
      if (refresh) toast("Index refreshed");
    } catch (error) {
      if (controller.signal.aborted) return;
      console.error(error);
      const message =
        "Could not load this page. Check the local source or connection and try again.";
      if (!page || pop) {
        root.innerHTML =
          '<p class="empty" role="alert"></p><button type="button" data-action="refresh">Retry</button>';
        root.querySelector("p")!.textContent = message;
      } else toast(message);
    } finally {
      if (task === controller) {
        task = undefined;
        busy(false);
      }
    }
  }

  function refine(change: Partial<SearchOptions>, action?: "type" | "submit") {
    if (page?.view !== "search" || (task && action === "submit")) return;
    cancel();
    const { q, field, exact, selected, script } = {
      ...(state.draft ?? page),
      ...change,
    };
    state.draft = { q, field, exact, selected, script };
    const options = { ...state.draft, q: q.trim() };
    const same =
      change.script && searchUrl(options) === searchUrl({ ...page, script });
    const path = searchUrl(options, same ? page.page : 1);
    if (composing || (!page.error && path === current())) return;
    const replace = action === "type" && !!page.q;
    const submit = () => go(path, { refine: true, replace });
    if (action === "type" && q) debounce = setTimeout(submit, 400);
    else void submit();
  }
  function bookmark(verse: Verse, name: string) {
    const { id, path } = verse;
    const saved = state.marks.some((m) => m.id === id);
    state.marks = saved
      ? state.marks.filter((m) => m.id !== id)
      : [{ id, path, name }, ...state.marks];
    savePreferences(state);
    draw();
    toast(saved ? "Bookmark removed" : "Bookmarked in this browser");
  }

  bindBrowse(root, state.browse, go, draw);
  bindSettings(root, state.prefs, () => savePreferences(state));
  root.addEventListener("click", (event) => {
    if (!(event.target instanceof Element) || event.defaultPrevented) return;
    const target = event.target.closest<HTMLElement>("button,a");
    if (!target) return;
    const { action, id, name } = target.dataset;
    if (action) {
      event.preventDefault();
      switch (action) {
        case "left":
        case "right":
          drawer(action);
          break;
        case "close":
          drawer(null);
          break;
        case "refresh":
          void go(current(), { refresh: true });
          break;
        case "theme":
          state.prefs.dark = !state.prefs.dark;
          savePreferences(state);
          draw();
          break;
        case "more":
          state.more = !state.more;
          draw();
          break;
        case "clear-filters":
          refine({ selected: [] });
          break;
        case "copy":
        case "bookmark": {
          const verse =
            page.view === "reader" && page.verses.find((v) => v.id === id);
          if (verse) {
            if (action === "copy") void copy(verse, toast);
            else bookmark(verse, name ?? verse.path);
          }
        }
      }
      return;
    }
    if (!(target instanceof HTMLAnchorElement)) return;
    target.closest<HTMLElement>("#siva-menu")?.hidePopover();
    if (
      target.target ||
      target.origin !== location.origin ||
      target.hasAttribute("download") ||
      !target.pathname.startsWith(base + "/") ||
      event.button !== 0 ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      event.shiftKey
    )
      return;
    event.preventDefault();
    void go(target.pathname.slice(base.length) + target.search + target.hash);
  });
  root.addEventListener("change", (event) => {
    const el = event.target;
    if (el instanceof HTMLInputElement) {
      if (el.dataset.pref === "english") {
        state.prefs.english = el.id === "english";
        savePreferences(state);
        draw();
      }
      if (el.name === "work" && page.view === "search") {
        const selected = (state.draft ?? page).selected;
        refine({
          selected: el.checked
            ? [...selected, el.value]
            : selected.filter((s) => s !== el.value),
        });
      }
    }
    if (!(el instanceof HTMLSelectElement)) return;
    if (el.dataset.action === "go") void go(el.value);
    if (el.name === "script")
      refine({ script: el.value as SearchOptions["script"] });
    if (el.name === "field")
      refine({ field: el.value as SearchOptions["field"] });
    if (el.name === "match") refine({ exact: el.value === "exact" });
  });
  root.addEventListener("compositionstart", (event) => {
    if (
      event.target instanceof HTMLInputElement &&
      event.target.id === "phrase"
    ) {
      composing = true;
      cancel();
    }
  });
  function type(event: Event) {
    if (
      event.target instanceof HTMLInputElement &&
      event.target.id === "phrase"
    ) {
      if (event.type === "compositionend") composing = false;
      refine({ q: event.target.value }, "type");
    }
  }
  root.addEventListener("compositionend", type);
  root.addEventListener("input", type);
  root.addEventListener("submit", (event) => {
    if (
      event.target instanceof HTMLFormElement &&
      event.target.id === "verse-search"
    ) {
      event.preventDefault();
      if (!composing) refine({}, "submit");
    }
  });
  document.addEventListener("keydown", (event) => {
    if (!page || root.querySelector("#siva-menu:popover-open")) return;
    if (state.drawer) {
      if (event.key === "Escape") drawer(null);
      if (event.key === "Tab") {
        const controls = Array.from(
          root.querySelectorAll<HTMLElement>(
            ".rail.open :is(button:not(:disabled),a[href],summary,input,select:not(:disabled))",
          ),
        ).filter(
          (el) => el.checkVisibility?.() ?? el.getClientRects().length > 0,
        );
        const [first, last] = [controls[0], controls.at(-1)];
        if (document.activeElement === (event.shiftKey ? first : last)) {
          event.preventDefault();
          (event.shiftKey ? last : first)?.focus();
        }
      }
      return;
    }
    if (
      event.key === " " &&
      event.target instanceof HTMLElement &&
      event.target.matches(".mobile-strip a")
    ) {
      event.preventDefault();
      event.target.click();
      return;
    }
    if (
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.isComposing ||
      (event.target instanceof Element &&
        event.target.closest(
          "input,textarea,select,button,summary,[contenteditable]",
        ))
    )
      return;
    if (event.key === "/") {
      event.preventDefault();
      if (page.view === "search") document.getElementById("phrase")?.focus();
      else void go(page.view === "library" ? "/library#find" : findPath(page));
    }
    if (page.view !== "reader") return;
    const next = ["ArrowRight", "]"].includes(event.key)
      ? page.next
      : ["ArrowLeft", "["].includes(event.key)
        ? page.previous
        : null;
    if (next) {
      event.preventDefault();
      void go(next.path);
    }
  });
  matchMedia("(min-width:1216px)").addEventListener("change", (e) => {
    if (e.matches && state.drawer) drawer(null);
  });
  window.addEventListener("popstate", () => void go(current(), { pop: true }));
  if (initial) show(initial);
  else void go(current(), { pop: true });
}
