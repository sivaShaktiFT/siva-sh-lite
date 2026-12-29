import type { Page } from "../model";
import { ResearchWorker } from "../research/client";
import type { Tool } from "../research/engine";
import { html, render } from "./html";
import { loading } from "./loading";
import { studies } from "./research-tools";
import { type Reading, readings, selectedPath } from "./verse-study";

const storageKey = "siva-lite.sarvagya.1";
export function readTools(value: unknown): Set<Tool> {
  if (!Array.isArray(value)) return new Set(["metre"]);
  return new Set(
    studies.map(({ key }) => key).filter((key) => value.includes(key)),
  );
}

function restore() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? "null");
    return { enabled: readTools(saved?.tools), open: saved?.open !== false };
  } catch {
    return { enabled: readTools(null), open: true };
  }
}

type Control = HTMLButtonElement | HTMLSelectElement;

/** Word choice belongs to the verse. All four word studies share its division. */
class VerseResearch {
  private node?: HTMLElement;
  private loaded = new Set<Tool>();
  private loading = false;
  private failure = false;
  private revision = 0;
  private requests = new Map<Tool, { pending: boolean; retry: () => void }>();
  private state: Reading = {
    requests: this.requests,
    path: 0,
    word: 0,
    sound: 0,
    script: "IAST_EXTENDED",
  };

  constructor(
    private text: string,
    private worker: ResearchWorker,
    private enabled: Set<Tool>,
  ) {}

  mount(node: HTMLElement) {
    this.node = node;
    node.onclick = (event) => {
      if (!(event.target instanceof Element)) return;
      const button = event.target.closest("button");
      if (button) this.select(button);
    };
    node.onchange = (event) => {
      if (event.target instanceof HTMLSelectElement) this.select(event.target);
    };
    this.show();
  }

  change(key: Tool, checked: boolean) {
    if (!checked) this.requests.delete(key);
    if (!this.enabled.size) {
      this.failure = false;
      this.loading = false;
      this.revision++;
    }
    this.show();
  }

  private chooseWord(index: number) {
    this.requests.delete("dictionary");
    this.requests.delete("grammar");
    this.state.word = index;
    this.state.lookup = undefined;
    this.state.table = undefined;
  }

  private select({ name, value }: Control) {
    const state = this.state;
    const index = Number(value);
    const reading = selectedPath(state);
    switch (name) {
      case "path":
        state.meanings = undefined;
        state.path = index;
        this.chooseWord(0);
        break;
      case "word":
      case "join":
      case "relation":
        this.chooseWord(index);
        break;
      case "sound":
        state.sound = index;
        break;
      case "script":
        return this.detail("transliteration", async () => {
          const text = await this.worker.request("script", {
            text: this.text,
            script: value,
          });
          return () => {
            state.script = value;
            state.scriptText = text;
          };
        });
      case "entry":
      case "lookup": {
        const row = name === "entry" ? index : undefined;
        const form = reading?.words[index]?.form;
        const term =
          row === undefined
            ? value
            : form && state.meanings?.glosses.get(form)?.lemma;
        if (!term) return;
        if (state.lookup?.term === term && state.lookup.row === row) {
          this.requests.delete("dictionary");
          state.lookup = undefined;
          break;
        }
        state.lookup = undefined;
        return this.detail("dictionary", async () => {
          const entries = await this.worker.request("lookup", term);
          return () => {
            state.lookup = { term, entries, row };
          };
        });
      }
      case "meanings":
        if (state.meanings) {
          state.meanings = undefined;
          this.chooseWord(0);
          break;
        }
        if (!reading || this.requests.get("dictionary")?.pending) return;
        return this.detail("dictionary", async () => {
          const result = await this.worker.request("meanings", reading);
          return () => {
            state.meanings = result;
            this.chooseWord(0);
          };
        });
      case "paradigm": {
        if (state.table?.index === index) {
          this.requests.delete("grammar");
          state.table = undefined;
          break;
        }
        const item = reading?.words[state.word]?.readings[index];
        if (!item?.series) return;
        const { lemma, series } = item;
        return this.detail("grammar", async () => {
          const rows = await this.worker.request("paradigm", { lemma, series });
          return () => {
            state.table = { index, rows };
          };
        });
      }
      case "retry":
        if (value) this.requests.get(value as Tool)?.retry();
        else {
          this.failure = false;
          void this.load();
        }
        return;
    }
    this.show();
  }

  // Studies can load together. Only a newer choice for the same study supersedes it.
  private async detail(tool: Tool, request: () => Promise<() => void>) {
    const job = {
      pending: true,
      retry: () => {
        void this.detail(tool, request);
      },
    };
    this.requests.set(tool, job);
    this.show();
    try {
      const apply = await request();
      if (this.requests.get(tool) !== job) return;
      this.requests.delete(tool);
      apply();
    } catch {
      if (this.requests.get(tool) !== job) return;
      job.pending = false;
    }
    this.show();
  }

  async load() {
    const tools = [...this.enabled].filter((key) => !this.loaded.has(key));
    if (this.loading || this.failure || !tools.length) return;
    this.loading = true;
    this.show();
    const revision = this.revision;
    try {
      const report = await this.worker.request("study", {
        text: this.text,
        tools,
      });
      if (this.revision !== revision) return;
      const prior = this.state.report;
      this.state.report = {
        ...prior,
        ...report,
        unavailable: [...(prior?.unavailable ?? []), ...report.unavailable],
      };
      for (const key of tools) this.loaded.add(key);
      if (report.paths) {
        for (const key of ["dictionary", "sandhi", "grammar", "nyaya"] as const)
          this.loaded.add(key);
        const words = report.paths[0]?.words ?? [];
        const known = words.findIndex((w) =>
          w.readings.some((r) => r.gloss && r.series),
        );
        this.state.word = words[0]?.readings.length
          ? 0
          : known >= 0
            ? known
            : Math.max(
                0,
                words.findIndex((w) => w.readings.length),
              );
      }
    } catch {
      if (this.revision !== revision) return;
      this.failure = true;
    }
    this.loading = false;
    this.show();
    void this.load();
  }

  private show() {
    const node = this.node;
    if (!node?.isConnected) return;
    node.hidden = !this.enabled.size;
    const active = document.activeElement;
    const focused =
      (active instanceof HTMLButtonElement ||
        active instanceof HTMLSelectElement) &&
      node.contains(active)
        ? active
        : null;
    const layer =
      focused?.closest<HTMLElement>("[data-verse-layer]")?.dataset.verseLayer;
    const visible = new Set(
      [...this.enabled].filter((key) => this.loaded.has(key)),
    );
    node.innerHTML = render(
      html`
        ${readings(this.state, visible)}
        ${this.enabled.size > 0 && this.loading && loading("Analysing…")}
        ${this.enabled.size > 0 && this.failure && html`<p role="alert">Analysis unavailable <button type="button" class="study-action" name="retry">retry analysis</button></p>`}
      `,
      document.documentElement.dataset.base,
    );
    if (focused) {
      const match = Array.from(
        node.querySelectorAll<Control>("button,select"),
      ).find(
        (el) =>
          el.name === focused.name &&
          el.closest<HTMLElement>("[data-verse-layer]")?.dataset.verseLayer ===
            layer &&
          (el instanceof HTMLSelectElement || el.value === focused.value),
      );
      match?.focus({ preventScroll: true });
    }
  }
}

export function bindResearch(root: HTMLElement) {
  const settings = restore();
  const { enabled } = settings;
  function save() {
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({ tools: [...enabled], open: settings.open }),
      );
    } catch {
      // The current session keeps its switches when the browser blocks storage.
    }
  }
  const worker = new ResearchWorker();
  const cards = new Map<string, VerseResearch>();
  let current: Page | undefined;
  let observer: IntersectionObserver | undefined;
  const visible = new Set<VerseResearch>();
  return (page: Page) => {
    observer?.disconnect();
    visible.clear();
    if (page !== current) {
      worker.stop();
      cards.clear();
      current = page;
    }
    if (page.view !== "reader") return;
    const panel = root.querySelector<HTMLDetailsElement>(
      '[data-group="sarvagya"]',
    )!;
    panel.open = settings.open;
    panel.ontoggle = () => {
      if (!panel.isConnected || settings.open === panel.open) return;
      settings.open = panel.open;
      save();
    };
    for (const input of panel.querySelectorAll<HTMLInputElement>(
      "input[data-research]",
    )) {
      const key = input.dataset.research as Tool;
      input.checked = enabled.has(key);
      input.onchange = () => {
        if (input.checked) enabled.add(key);
        else enabled.delete(key);
        save();
        for (const card of cards.values()) card.change(key, input.checked);
        if (!enabled.size) worker.stop();
        for (const card of visible) void card.load();
      };
    }
    observer =
      typeof IntersectionObserver === "undefined"
        ? undefined
        : new IntersectionObserver(
            (entries) => {
              for (const entry of entries) {
                if (!entry.target.isConnected) continue;
                const card = cards.get(
                  (entry.target as HTMLElement).dataset.study!,
                )!;
                if (entry.isIntersecting) {
                  visible.add(card);
                  void card.load();
                } else visible.delete(card);
              }
            },
            { rootMargin: "200px 0px" },
          );
    const texts = new Map(
      page.verses.map((verse) => [verse.id, verse.original!]),
    );
    for (const node of root.querySelectorAll<HTMLElement>("[data-study]")) {
      const id = node.dataset.study!;
      const card =
        cards.get(id) ?? new VerseResearch(texts.get(id)!, worker, enabled);
      cards.set(id, card);
      card.mount(node);
      if (observer) observer.observe(node);
      else {
        visible.add(card);
        void card.load();
      }
    }
  };
}
