import { type Heading, type Page, readingPath, title } from "../model";
import { escapeText } from "./html";

export const siteName = "siva.sh Lite";
export const siteOrigin = "https://lite.siva.sh";
const about =
  "Read Sanskrit literature with English translations, search the collection offline and explore grammar, metre and dictionary entries with Sarvagya.";

function headingName(h: Heading) {
  // Some numbered volumes repeat an English label. The validated path and
  // position identify the volume even when the snapshot title is ambiguous.
  if (h.kind === "book" && h.number && h.path.endsWith("-" + h.number))
    return title(h).replace(/\s+\d+$/, " " + h.number);
  if (h.kind !== "chapter" && h.kind !== "section") return title(h);
  const label = h.kind === "chapter" ? "Chapter" : "Section";
  return `${label} ${h.number}`;
}

// The catalogue, heading pages and search use directory indexes. Individual
// citations have extensionless URLs and are served from adjacent .html files.
export function metadata(page?: Page, hash = "") {
  if (!page || page.view === "issue")
    return {
      name: siteName,
      description: about,
      path: "",
      type: "WebPage",
      noindex: true,
    };
  if (page.view === "library")
    return {
      name: hash === "#saved" ? "Bookmarks" : "Library",
      description: `Explore ${page.works} Sanskrit works and ${page.records.toLocaleString("en-US")} verses with English translations, offline search and grammatical analysis in siva.sh Lite.`,
      path: "/",
      type: "WebSite",
      noindex: hash === "#saved",
    };
  if (page.view === "search")
    return {
      name: page.exact ? "Exact search" : "Search",
      description: page.exact
        ? "Find an exact Sanskrit phrase or English translation in the siva.sh Lite library."
        : "Search Sanskrit verses and English translations by word, phrase or citation. Narrow the results by work or language.",
      path: page.path + "/",
      type: "WebPage",
      noindex: !!(
        page.q ||
        page.selected.length ||
        page.error ||
        page.page > 1
      ),
    };

  const path = readingPath(page);
  const unit = page.trail.at(-1)!;
  const citation = page.view === "reader" && path !== unit.path;
  const names = page.trail.map(headingName).reverse();
  if (citation)
    names.unshift(
      page.single ? `Verse ${page.verses[0]?.number}` : `Verses ${page.range}`,
    );
  else if (unit.kind === "chapter" || unit.kind === "section") {
    const heading = unit.english?.trim();
    if (
      heading &&
      heading !== names[0] &&
      heading.length + names.join(" · ").length <= 90
    )
      names.unshift(heading);
  }
  const name = names.join(" · ");
  const translation =
    page.view === "reader" &&
    page.verses[0]?.english?.trim().replace(/\s+/gu, " ");
  const description =
    translation ||
    `Read ${name} in Sanskrit with English translations. Explore ${unit.available.toLocaleString("en-US")} verses with dictionary and grammar tools.`;
  return {
    name,
    description:
      description.length > 160
        ? description.slice(0, 157).replace(/\s+\S*$/u, "") + "…"
        : description,
    path: path ? path + (citation ? "" : "/") : "",
    type: citation
      ? "Quotation"
      : unit.kind === "epic"
        ? "BookSeries"
        : unit.kind === "book" || unit.kind === "hymn"
          ? "Book"
          : "Chapter",
    noindex: !path || (citation && !page.single),
  };
}

export function pageHead(meta: ReturnType<typeof metadata>, site: string) {
  const { name, description, type, path, noindex } = meta;
  const url = path && site + path;
  const label = escapeText(name === siteName ? name : name + " · " + siteName);
  const text = escapeText(description);
  const address = escapeText(url);
  const tags = [
    `<title>${label}</title>`,
    `<meta name="description" content="${text}">`,
    `<meta property="og:title" content="${label}">`,
    `<meta property="og:description" content="${text}">`,
  ];
  // On the large set of verse pages X reads these fields from Open Graph.
  if (type !== "Quotation")
    tags.push(
      `<meta name="twitter:title" content="${label}">`,
      `<meta name="twitter:description" content="${text}">`,
    );
  if (noindex) tags.push('<meta name="robots" content="noindex,follow">');
  if (url) {
    tags.push(
      `<link rel="canonical" href="${address}">`,
      `<meta property="og:url" content="${address}">`,
    );
    if (!noindex && type !== "Quotation") {
      const schema = {
        "@context": "https://schema.org",
        "@type": type,
        url,
        name: type === "WebSite" ? siteName : name,
        description,
        inLanguage: ["sa", "en"],
        isPartOf:
          type !== "WebSite"
            ? { "@type": "WebSite", name: siteName, url: site + "/" }
            : undefined,
      };
      tags.push(
        `<script type="application/ld+json">${JSON.stringify(schema).replaceAll("<", "\\u003c")}</script>`,
      );
    }
  }
  return tags.join("");
}

export function updateHead(page: Page, hash: string) {
  // A controlled navigation can start with the service worker's cached home page.
  const site = document.documentElement.dataset.site ?? siteOrigin;
  const head = pageHead(metadata(page, hash), site);
  document.head
    .querySelectorAll(
      `title, link[rel="canonical"], script[type="application/ld+json"],
      meta[name="description"], meta[name="robots"],
      meta[name="twitter:title"], meta[name="twitter:description"],
      meta[property="og:title"], meta[property="og:description"], meta[property="og:url"]`,
    )
    .forEach((node) => node.remove());
  document.head.insertAdjacentHTML("beforeend", head);
}
