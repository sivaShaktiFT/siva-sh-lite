import type { Path, Tool, Word } from "../research/engine";
import type { Result } from "../research/operations";
import { html, type Html } from "./html";
import { loading } from "./loading";
import { studies, sarvagyaCredit } from "./research-tools";

export type Reading = {
  report?: Result<"study">;
  path: number;
  word: number;
  sound: number;
  script: string;
  scriptText?: string;
  meanings?: Result<"meanings">;
  lookup?: { term: string; entries: Result<"lookup">; row?: number };
  table?: { index: number; rows: Result<"paradigm"> };
  requests?: ReadonlyMap<Tool, { pending: boolean }>;
};

export function selectedPath(state: Reading) {
  return state.meanings?.reading ?? state.report?.paths?.[state.path];
}

function choice(
  key: string,
  value: number,
  pressed: boolean,
  label: Html | string,
) {
  return html`<button
    type="button"
    name="${key}"
    value="${value}"
    aria-pressed="${String(pressed)}"
    class="study-choice"
  >
    ${label}
  </button>`;
}

const quiet = (value: string) => html`<span class="study-note">${value}</span>`;

function rhythm(metre: NonNullable<Result<"study">["metre"]>) {
  const name = metre.names.join(" / ");
  const count = `${metre.count} ${metre.count === 1 ? "syllable" : "syllables"}`;
  return html`<p>${name || "No exact metre match"} ${quiet(count)}</p>
    ${metre.lines.map(
      (line, i) =>
        html`<div class="syllables" role="group" aria-label="Line ${i + 1}">
          ${line.map(({ sound, heavy }) => html`<span><span lang="sa-Latn">${sound}</span><span aria-hidden="true">${heavy ? "–" : "⏑"}</span><span class="sr-only">${heavy ? "heavy" : "light"}</span></span>`)}
          ${quiet(`${line.reduce((sum, s) => sum + s.matras, 0)} mātrās`)}
        </div>`,
    )}
    ${quiet("– heavy (guru)　⏑ light (laghu)")}`;
}

function sounds(items: NonNullable<Result<"study">["sounds"]>, index: number) {
  if (!items.length) return quiet("No repeated sounds found");
  const label = (s: (typeof items)[number]) =>
    html`${s.sound} ${quiet(`×${s.count}`)}`;
  return html`<div class="study-row">
      ${items.map((s, i) => choice("sound", i, i === index, label(s)))}
    </div>
    <p lang="sa-Latn" class="study-text">
      ${items[index]?.fragments.map((f) => (f.hit ? html`<mark>${f.text}</mark>` : f.text))}
    </p>`;
}

function sandhi(path: Path, word: number) {
  const joins = path.words.flatMap((part, i) => {
    const left = path.words[i - 1];
    if (!left || !part.joined) return [];
    const printed =
      left.printed === part.printed
        ? part.printed
        : `${left.printed} ${part.printed}`;
    const pair = `${left.form} + ${part.form}`;
    const selected = i === word || i - 1 === word;
    return [
      html`<div class="study-row">
        ${quiet(printed + " →")} ${choice("join", i, selected, pair)}
        ${
          part.rule &&
          html`<details class="study-note">
            <summary>Rule</summary>
            ${part.rule}
          </details>`
        }
      </div>`,
    ];
  });
  return joins.length
    ? joins
    : quiet("No joined words identified in this reading.");
}

const roleLabels: Record<string, string> = {
  kartṛ: "agent",
  karman: "object",
  karaṇa: "instrument",
  sampradāna: "recipient",
  adhikaraṇa: "location",
};

function relations(path: Path, word: number) {
  const part = (i: number) =>
    choice("relation", i, i === word, path.words[i]!.form);
  const links = path.relations.filter(
    (r) => path.words[r.dependent] && path.words[r.head],
  );
  if (!links.length)
    return quiet("No grammatical relation identified in this reading.");
  return links.map(
    ({ dependent, role, head }) =>
      html`<div class="study-row">
        ${part(dependent)} ${quiet((roleLabels[role] ?? role) + " →")}
        ${part(head)}
      </div>`,
  );
}

function forms(table: NonNullable<Reading["table"]>, word: Word) {
  if (!table.rows.length)
    return quiet("No matching forms in the local dictionary.");
  return html`<table>
    <thead>
      <tr>
        <th scope="col">${word.readings[table.index]?.lemma}</th>
        ${["singular", "dual", "plural"].map((name) => html`<th scope="col">${name}</th>`)}
      </tr>
    </thead>
    <tbody>
      ${table.rows.map(
        (row) =>
          html`<tr>
            <th scope="row">${row.label}</th>
            ${row.forms.map((form) => html`<td>${form === word.form ? html`<mark>${form}</mark>` : form}</td>`)}
          </tr>`,
      )}
    </tbody>
  </table>`;
}

function dictionary(state: Reading, word: Word) {
  const terms = new Set([
    word.form,
    ...word.readings.map((r) => r.lemma).filter(Boolean),
  ]);
  const selected = state.lookup?.row === undefined ? state.lookup : undefined;
  return html`<div class="study-row">
      ${quiet("Look up")}
      ${Array.from(terms, (term) => html`<button type="button" class="study-action" name="lookup" value="${term}" aria-expanded="${String(term === selected?.term)}">${term}</button>`)}
    </div>
    ${selected && definition(selected)}`;
}

function definition(selected: NonNullable<Reading["lookup"]>) {
  return html`<section class="definitions" aria-label="Monier-Williams">
    <p>${selected.term} ${quiet("Monier-Williams")}</p>
    ${selected.entries.length ? selected.entries.map((e) => html`<p>${e.text} ${quiet(e.page)}</p>`) : quiet(`No local entry for ${selected.term} as a single word.`)}
  </section>`;
}

function glossary({ meanings, lookup }: Reading) {
  if (!meanings) return;
  return html`<dl class="study-glosses" aria-label="Verse meanings">
    <div class="study-note">
      <dt>Word</dt>
      <dd>Dictionary form and possible meanings</dd>
    </div>
    ${meanings.reading.words.map(({ form }, i) => {
      const match = meanings.glosses.get(form);
      const expanded = lookup?.row === i;
      return html`<div>
        <dt lang="sa-Latn">${form}</dt>
        <dd>
          ${match ? html`<button type="button" name="entry" class="study-action" value="${i}" aria-expanded="${String(expanded)}">${match.lemma}</button> ${match.text}` : quiet("Unresolved")}
        </dd>
        ${expanded && html`<dd class="gloss-entries">${definition(lookup)}</dd>`}
      </div>`;
    })}
  </dl>`;
}

function words(state: Reading, tool: Tool) {
  const path = selectedPath(state);
  const selected = path?.words[state.word];
  const paths = state.report?.paths ?? [];
  if (!path || !selected) return quiet("No Sanskrit words found");
  return html` ${
      paths.length > 1 &&
      html`<label
        >Reading
        <select name="path">
          ${paths.map((p, i) => html`<option value="${i}" ${i === state.path && "selected"}>${i + 1} of ${paths.length} (${p.words.length} words)</option>`)}
        </select></label
      >`
    }
    ${tool === "dictionary" && html`<button type="button" class="study-action" name="meanings" aria-expanded="${String(!!state.meanings)}">${state.meanings ? "Hide verse meanings" : "Find verse meanings"}</button>`}
    ${tool === "dictionary" && glossary(state)}
    <div class="study-row" role="group" aria-label="Sanskrit words">
      ${path.words.map((w, i) => choice("word", i, i === state.word, html`<span lang="sa-Deva">${w.devanagari}</span>${quiet(w.form)}`))}
    </div>
    ${tool === "sandhi" && sandhi(path, state.word)}
    ${tool === "nyaya" && relations(path, state.word)}
    <section aria-label="Selected study word" aria-live="polite">
      ${selected.printed !== selected.form && quiet("In the verse " + selected.printed)}
      ${selected.readings.map(
        (r, i) =>
          html`<div class="word-reading">
            <p>${r.lemma} ${r.gloss}</p>
            ${quiet(r.grammar)}
            ${
              tool === "grammar" &&
              r.series &&
              html`<button
                  class="study-action"
                  type="button"
                  name="paradigm"
                  value="${i}"
                  aria-expanded="${String(state.table?.index === i)}"
                >
                  ${state.table?.index === i ? "Hide forms" : `Forms of ${r.lemma}`}
                </button>
                ${state.table?.index === i && forms(state.table, selected)}`
            }
          </div>`,
      )}
      ${!selected.readings.length && quiet(`No local entry for ${selected.form} as a single word.`)}
    </section>
    ${tool === "dictionary" && dictionary(state, selected)}`;
}

function reading(state: Reading, tool: Tool) {
  const report = state.report;
  if (!report || report.unavailable.includes(tool))
    return quiet("Analysis unavailable");
  if (tool === "metre" && report.metre) return rhythm(report.metre);
  if (tool === "sounds" && report.sounds)
    return sounds(report.sounds, state.sound);
  if (tool === "transliteration") {
    const text = state.scriptText ?? report.transliteration;
    return html`<label
        >Read in
        <select name="script">
          ${report.scripts.map((s) => html`<option value="${s.value}" ${state.script === s.value && "selected"}>${s.label}</option>`)}
        </select></label
      >
      <p lang="sa" dir="auto" class="study-text">${text}</p>`;
  }
  return words(state, tool);
}

export function readings(state: Reading, enabled: ReadonlySet<Tool>) {
  return html`${studies.map(({ key, credit }) => {
    if (!enabled.has(key)) return;
    const caption = credit + " by Sarvagya";
    const request = state.requests?.get(key);
    return html`<div
      class="study"
      data-verse-layer="${key}"
      role="group"
      aria-label="${caption}"
    >
      <div class="study-detail">
        ${reading(state, key)} ${request?.pending && loading("Analysing…")}
        ${request && !request.pending && html`<p role="alert">Analysis unavailable <button type="button" class="study-action" name="retry" value="${key}">retry analysis</button></p>`}
      </div>
      <div class="study-credit">${sarvagyaCredit(caption)}</div>
    </div>`;
  })}`;
}
