import { type Html, html } from "./html";
import {
  type Heading,
  type ReaderPage,
  title,
  type Turn,
  type Verse,
} from "../model";
import { brand, brandArrow, brandCaret, icon } from "./icons";
import { type Mark, type Preferences } from "./preferences";
import { group } from "./controls";

function ancestor(heading: Heading, current: boolean) {
  const name = title(heading);
  const original = heading.original?.trim() || heading.fallback;
  return html`
    <details data-group="breadcrumb-${heading.id}">
      <summary>
        ${brandCaret(current)}<span>${name}</span>${icon("up", 16)}
      </summary>
      <div>
        <a
          class="pulse"
          ${current && html`aria-current="page"`}
          href="${heading.path}"
          aria-label="Read ${name}"
          >read ${brandArrow()}</a
        >
        ${original && original !== name && html`<p>${original}</p>`}
      </div>
    </details>
  `;
}

export function breadcrumb(
  trail: Heading[],
  currentPath: string,
  children?: Html,
) {
  return group(
    "navigation",
    html`
      <nav aria-label="Breadcrumb" class="crumbs">
        <a class="pulse" href="/library">${brandCaret(false)}Library</a>
        ${trail.map((h) => ancestor(h, h.path === currentPath))} ${children}
      </nav>
    `,
  );
}

function adjacentLink(
  turn: Turn | null,
  single: boolean,
  side: "next" | "previous",
) {
  if (!turn) return;
  const previous = side === "previous";
  const chapter = turn.chapter != null && `Chapter ${turn.chapter}`;
  const section = turn.section != null && `Section ${turn.section}`;
  const label = `${single ? "Verse" : "Verses"} ${turn.label}`;
  const description = [previous ? "Previous" : "Next", chapter, section, label]
    .filter(Boolean)
    .join(" ");
  return html`
    <a
      href="${turn.path}"
      class="pulse ${side}"
      data-slot="reader-${side}-verse-navigation"
      rel="${previous ? "prev" : "next"}"
      aria-label="${description}"
    >
      <div>
        ${chapter && html`<span>${chapter}</span>`}
        ${section && html`<span>${section}</span>`} ${label}
      </div>
      ${icon(previous ? "back" : "next", 24)}
    </a>
  `;
}

function adjacency(page: ReaderPage) {
  if (!page.previous && !page.next) return;
  return html`
    <nav aria-label="Adjacent passages" class="adjacent">
      ${adjacentLink(page.next, page.single, "next")}
      ${adjacentLink(page.previous, page.single, "previous")}
    </nav>
  `;
}

function verseCard(v: Verse, book: string, prefs: Preferences, marks: Mark[]) {
  const saved = marks.some((m) => m.id === v.id);
  const bookmarkLabel = saved ? "Remove bookmark" : "Bookmark verse";
  const sa = v.original?.trim() ? v.original : "Source text absent";
  const en = v.english?.trim() ? v.english : "English translation absent";
  const label = v.number ? `Verse ${v.number}` : "Unplaced reading";
  return html`
    <article
      class="verse-card"
      data-slot="verse-card"
      aria-label="${label}"
      itemscope
      itemtype="https://schema.org/Quotation"
    >
      <div class="card-top">
        <a class="citation pulse" href="${v.path}">
          <span class="dot accent" aria-hidden="true"></span>
          <span
            >${v.citation ? brand() : html`<strong>local</strong>`}<span
              >${v.path}</span
            ></span
          >
        </a>
        <button
          type="button"
          class="pulse"
          data-action="copy"
          data-id="${v.id}"
          aria-label="Copy reading and citation"
          title="Copy reading and citation"
        >
          ${icon("copy", 16)}
        </button>
        <button
          type="button"
          class="heart pulse"
          data-action="bookmark"
          data-id="${v.id}"
          data-name="${book} ${v.path}"
          aria-pressed="${String(saved)}"
          aria-label="${bookmarkLabel}"
          title="${bookmarkLabel}"
        >
          ${icon("heart", 24)}
        </button>
        ${
          v.citation &&
          html`
            <a
              class="source-link pulse"
              href="${v.citation}"
              target="_blank"
              rel="noopener noreferrer"
              title="Open on siva.sh"
              aria-label="Open on siva.sh"
              >${brandArrow(16)}</a
            >
          `
        }
      </div>
      <a href="${v.path}" class="verse-link original" lang="sa">
        <p data-slot="verse-source" class="verse" itemprop="text">${sa}</p>
      </a>
      <p class="caption source-caption">${v.language || "original"}</p>
      ${v.original?.trim() && v.language === "sanskrit" && html`<section data-study="${v.id}" aria-label="Verse research" hidden></section>`}
      ${
        prefs.english &&
        html`
          <div class="block">
            <p class="english" lang="en">${en}</p>
            <p class="caption">english translation</p>
          </div>
        `
      }
    </article>
  `;
}

function progress(page: ReaderPage) {
  const { through, available } = page.progress;
  if (!available) return;
  // A range opens at its first verse. The index counts through its last.
  const position = through - page.verses.length + 1;
  const percentage = (position / available) * 100;
  const unit = page.trail.at(-1);
  return html`
    <div class="progress">
      <div>
        Progress:<strong>${percentage.toFixed(1)}%</strong>
        <progress
          title="${position} of ${available} available positions in this volume"
          aria-label="Reading progress"
          value="${percentage}"
          max="100"
        ></progress>
      </div>
      ${
        unit &&
        page.single &&
        page.ranges.includes(page.range) &&
        html`
          <a
            class="pulse"
            href="${unit.path}/${page.range}"
            aria-label="Go to Reader view"
            title="Go to Reader view"
          >
            ${icon("list", 20)}
          </a>
        `
      }
    </div>
  `;
}

export function reading(page: ReaderPage, prefs: Preferences, marks: Mark[]) {
  const book = page.trail.find((h) => h.kind === "book" || h.kind === "hymn");
  const name = book ? title(book) : "Local reading";
  return html`
    <div class="reading">
      <h1 class="sr-only">${name} ${page.path}</h1>
      ${progress(page)}
      ${page.verses.map((v) => verseCard(v, name, prefs, marks))}
      ${adjacency(page)}
    </div>
  `;
}
