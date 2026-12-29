import { type Page, title } from "../model";
import { html } from "../ui/html";
import type { metadata } from "../ui/metadata";

// A small, readable document for crawlers and readers without JavaScript.
// The interactive reader loads its existing, shared data files on startup.
export function preview(
  page: Page | undefined,
  meta: ReturnType<typeof metadata>,
) {
  const heading = html`<h1>${meta.name}</h1>`;
  if (page?.view === "reader") {
    const unit = page.trail.at(-1)!;
    if (meta.type === "Quotation") {
      const verse = page.verses[0]!;
      return html`<main itemscope itemtype="https://schema.org/Quotation">
        <h1><a href="./">${meta.name}</a></h1>
        <p itemprop="text" lang="sa">${verse.original}</p>
        <p>${verse.english}</p>
      </main>`;
    }
    return html`<main>
      ${heading}
      ${page.verses.map(
        (v) =>
          html`<article>
            <a href="${v.path}">Verse ${v.number}</a>
            <p lang="sa">${v.original}</p>
            <p>${v.english}</p>
          </article>`,
      )}
      <nav>
        ${page.singles.map((n) => html`<a href="${unit.path}/${n}">${n}</a> `)}
      </nav>
    </main>`;
  }
  return html`<main>
    ${heading}
    <p>${meta.description}</p>
    <nav><a href="/library/">Library</a> · <a href="/search/">Search</a></nav>
    ${
      (page?.view === "contents" || page?.view === "library") &&
      html`<ul>
        ${page.items.map((item) => html`<li><a href="${item.path}/">${title(item)}</a></li>`)}
      </ul>`
    }
  </main>`;
}
