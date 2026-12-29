import { html, type Html } from "./html";
import {
  type ContentsPage,
  type IssuePage,
  type Link,
  type ReaderPage,
  title,
} from "../model";
import { type BrowseState, matching } from "./library";
import { brandArrow, brandCaret } from "./icons";
import { group, names } from "./controls";

function outlineLink(
  path: string,
  active: boolean,
  number: number | undefined,
  label: Html,
) {
  return html`
    <a class="pulse" href="${path}" ${active && html`aria-current="page"`}>
      <span class="route-marker">
        ${!active && number != null ? `${number}.` : brandCaret(active)}
      </span>
      ${active && number != null && html`<span class="sr-only">${number}.</span>`}
      ${label}
    </a>
  `;
}

function verses(page: ReaderPage, path: string) {
  if (!page.single && page.ranges.length)
    return html`
      <nav class="outline ranges" aria-label="Verses">
        ${page.ranges.map((range, index) =>
          outlineLink(
            `${path}/${range}`,
            range === page.range,
            index + 1,
            html`<span>Verses ${range}</span>`,
          ),
        )}
      </nav>
    `;
  return html`
    <nav class="numbers" aria-label="Verses">
      ${page.singles.map((n) => {
        const active = page.verses[0]?.number === n;
        return html`
          <a
            class="pulse"
            href="${path}/${n}"
            ${active && html`aria-current="page"`}
            >${active ? html`${brandCaret(true)}<span class="sr-only">${n}</span>` : n}</a
          >
        `;
      })}
    </nav>
  `;
}

export function outline(page: ReaderPage | ContentsPage) {
  const chapters =
    page.view === "reader" && page.chapters?.length ? page.chapters : undefined;
  const current = page.trail.at(chapters ? -2 : -1);
  const items =
    page.view === "contents" ? page.items : (chapters ?? page.siblings);
  if (!items.length && page.view === "reader" && current && page.singles.length)
    return group("verses", verses(page, current.path));
  if (!items.length)
    return group(
      "links",
      html`<a class="jump pulse" href="/library">${brandArrow()} Library</a>`,
    );
  return group(
    `${items[0]?.kind}s`,
    html`
      <nav class="outline" aria-label="Contents">
        ${items.map((item) =>
          outlineLink(
            item.path,
            page.view === "reader" && item.id === current?.id,
            item.number,
            html`<span class="titles">
              ${names(item)} ${item.issue && html`<small>${item.issue}</small>`}
            </span>`,
          ),
        )}
      </nav>
    `,
  );
}

export function contents(page: ContentsPage, state: BrowseState) {
  const node = page.trail.at(-1);
  const kind =
    page.items[0]?.kind ??
    (node?.kind === "epic"
      ? "book"
      : node?.kind === "chapter"
        ? "section"
        : "chapter");
  const noun = kind === "book" ? "chapters" : "verses";
  const size = (n: Link) => (kind === "book" ? n.totalChapters : n.totalVerses);
  const largest = Math.max(1, ...page.items.map((t) => size(t) ?? 0));
  const items = page.items.filter(matching(state.contentsQuery));
  return html`
    <div class="contents">
      ${
        node &&
        html`
          <h1 class="heading">${names(node)}</h1>
          ${node.issue && html`<p>${node.issue}</p>`}
        `
      }
      ${
        page.items.some((n) => size(n) != null) &&
        html`
          <figure>
            <figcaption>Distribution of ${noun} across ${kind}s</figcaption>
            <div class="chart">
              ${page.items.map((item) => {
                const label = `${title(item)}, ${size(item) ?? "Unspecified"} ${noun}`;
                const height = ((size(item) ?? 0) / largest) * 100;
                return html`
                  <a
                    class="pulse"
                    href="${item.path}"
                    title="${label}"
                    aria-label="${label}"
                  >
                    <svg
                      aria-hidden="true"
                      preserveAspectRatio="none"
                      viewBox="0 0 10 100"
                    >
                      <rect
                        width="9"
                        x="0.5"
                        y="${100 - height}"
                        height="${height}"
                      />
                    </svg>
                  </a>
                `;
              })}
            </div>
          </figure>
        `
      }
      <h2>${kind}s</h2>
      <div class="search">
        <label>
          <input
            id="contents-search"
            type="search"
            placeholder="Search ${kind}s by name..."
            aria-label="Search ${kind}s"
            value="${state.contentsQuery}"
          />
        </label>
      </div>
      <div class="tiles">
        ${items.map(
          (item) => html`
            <a class="pulse" href="${item.path}">
              <span class="sr-only">${item.kind} ${item.number}</span>
              <span class="titles">${names(item)}</span>
              <small
                >${size(item) != null ? `${size(item)} ${noun}` : "Edition extent unspecified"}</small
              >
              ${
                (item.available !== item.totalVerses || item.issue) &&
                html`<small
                  >${item.issue || `${item.available} available records`}</small
                >`
              }
            </a>
          `,
        )}
      </div>
      ${!items.length && html`<p class="empty" role="status">No results.</p>`}
    </div>
  `;
}

export function problem(page: IssuePage) {
  return html`
    <div class="library">
      <h1>${page.reason}</h1>
      <p>Check the source and number before citing a passage.</p>
      <a class="jump pulse" href="/library">${brandArrow()} Library</a>
      ${page.items.map(
        (item) => html`
          <a class="check-row pulse" href="${item.path}">
            <strong>${item.label || item.kind} ${item.number}</strong>
            <span>${item.issue}</span>
            <code>${item.position} ${item.id}</code>
          </a>
        `,
      )}
    </div>
  `;
}
