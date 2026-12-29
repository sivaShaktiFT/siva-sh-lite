import { html, type Html } from "./html";
import { type Heading, title } from "../model";
import { icon } from "./icons";
import { sourceSizes, type Preferences } from "./preferences";

export function group(name: string, children: Html, open = true) {
  return html`<details class="group" data-group="${name}" ${open && "open"}>
    <summary data-slot="accordion-trigger">
      <span class="dot" aria-hidden="true"></span>${name}${icon("up", 16)}
    </summary>
    ${children}
  </details>`;
}
const modes = [
  ["focus", "focus"],
  ["mono", "monochrome"],
  ["wide", "expand"],
] as const;

function sourceTextSize(pixels: number) {
  const step = sourceSizes.indexOf(pixels);
  const last = sourceSizes.length - 1;
  return html`<div class="source-size">
    <label for="source-size">text size:<strong>${pixels}</strong></label>
    <div class="size-track">
      <progress value="${step}" max="${last}" aria-hidden="true"></progress>
      <input
        type="range"
        id="source-size"
        aria-label="text size"
        aria-valuetext="${pixels} pixels"
        min="0"
        max="${last}"
        step="1"
        value="${step}"
      />
    </div>
  </div>`;
}

export function settings(prefs: Preferences, literature: boolean) {
  return group(
    "settings",
    html`<div class="display-settings">
      ${literature && sourceTextSize(prefs.sourceSize)}
      ${modes.map(
        ([key, label]) =>
          html`<label class="setting"
            >${label}
            <input
              type="checkbox"
              role="switch"
              data-pref="${key}"
              ${prefs[key] && "checked"}
          /></label>`,
      )}
    </div>`,
    prefs.settingsOpen,
  );
}

// Keep the active slider, keyboard focus and open verse studies mounted.
export function bindSettings(
  root: HTMLElement,
  prefs: Preferences,
  save: () => void,
) {
  root.addEventListener(
    "toggle",
    (event) => {
      const panel = event.target;
      if (
        panel instanceof HTMLDetailsElement &&
        panel.dataset.group === "settings" &&
        panel.open !== prefs.settingsOpen
      ) {
        prefs.settingsOpen = panel.open;
        save();
      }
    },
    true,
  );

  root.addEventListener("input", (event) => {
    const slider = event.target;
    if (!(slider instanceof HTMLInputElement) || slider.id !== "source-size")
      return;
    const control = slider.closest(".source-size")!;
    const pixels = sourceSizes[slider.valueAsNumber]!;
    control.querySelector("strong")!.textContent = String(pixels);
    control.querySelector("progress")!.value = slider.valueAsNumber;
    slider.setAttribute("aria-valuetext", `${pixels} pixels`);
  });

  root.addEventListener("change", (event) => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) return;
    const key = input.dataset.pref;
    const shell = input.closest<HTMLElement>(".shell")!;
    if (input.id === "source-size") {
      prefs.sourceSize = sourceSizes[input.valueAsNumber]!;
      shell.dataset.sourceSize = String(prefs.sourceSize);
    } else if (key === "focus" || key === "mono" || key === "wide") {
      prefs[key] = input.checked;
      shell.classList.toggle(key, input.checked);
    } else return;
    save();
  });
}

export function names(h: Heading) {
  const original = h.original?.trim() || h.fallback;
  return html`${original && html`<span class="original" ${h.language === "sanskrit" && html`lang="sa"`}>${original}</span>`}
    <span
      >${h.english?.trim() || h.fallbackEnglish?.trim() || h.label?.trim() || (!original ? title(h) : "")}</span
    >`;
}
export function details(h: Heading) {
  const items: [string, string | number | undefined][] = [
    ["Path", h.path],
    ["Language", h.language],
    ["Book count", h.totalBooks],
    ["Chapter count", h.totalChapters],
    ["Section count", h.totalSections],
    ["Edition verses", h.totalVerses],
    ["Verses loaded", h.available],
    ["Chapter label", h.chapterLabel],
    ["Verse label", h.verseLabel],
    ["Review", h.issue],
  ];
  return html`<dl class="metadata">
    ${items.map(
      ([label, value]) =>
        value !== undefined &&
        html`<div>
          <dt>${label}</dt>
          <dd>${value}</dd>
        </div>`,
    )}
  </dl>`;
}
