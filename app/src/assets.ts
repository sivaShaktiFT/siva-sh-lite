import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { app } from "./ui/app";
import { metadata, pageHead, siteName, siteOrigin } from "./ui/metadata";
import { preview } from "./static/preview";
import { escapeText, render } from "./ui/html";
import { researchWorker } from "./research/build";
import type { Page } from "./model";

export function documentHtml(page?: Page, base = "", site?: string) {
  const publicSite = site ?? siteOrigin;
  const meta = metadata(page);
  const image = escapeText(publicSite + "/opengraph-image.png");
  const snapshot =
    page && !site
      ? `<script type="application/json" id="page">${JSON.stringify(page).replaceAll("<", "\\u003c")}</script>`
      : "";
  // Only strip formatting between generated tags. Text in verses is significant.
  const body =
    page && !site
      ? render(app(page), base)
      : render(preview(page, meta), base).replace(/>\n +</g, "><");
  const prefix = escapeText(base);
  const mount = base ? ` data-base="${prefix}"` : "";
  const origin =
    publicSite === siteOrigin ? "" : ` data-site="${escapeText(publicSite)}"`;
  const head = `<!doctype html>
<html lang="en"${mount}${origin}>
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    ${pageHead(meta, publicSite)}
    <meta name="application-name" content="${siteName}">
    <meta property="og:site_name" content="${siteName}">
    <meta property="og:type" content="website">
    <meta property="og:image" content="${image}">
    <meta property="og:image:type" content="image/png">
    <meta property="og:image:width" content="1140">
    <meta property="og:image:height" content="642">
    <meta property="og:image:alt" content="siva.sh">
    <meta name="twitter:card" content="summary">
    <meta name="twitter:site" content="@sivaShaktiFT">
    <meta name="twitter:image" content="${image}">
    <link rel="icon" href="${prefix}/favicon.ico">
    <link rel="icon" href="${prefix}/icon.svg" type="image/svg+xml" sizes="any">
    <link rel="apple-touch-icon" href="${prefix}/apple-touch-icon.png" sizes="180x180">
    <link rel="stylesheet" href="${prefix}/_lite/style.css">
    <script defer src="${prefix}/_lite/client.js"></script>
  </head>`.replace(/\n */g, "");
  return `${head}<body><div id="app">${body}</div>${snapshot}</body></html>`;
}

export async function browserFiles(
  client: "local/client.ts" | "static/client.ts",
  base = "",
  standalone = false,
) {
  const result = await Bun.build({
    entrypoints: [
      join(import.meta.dir, client),
      join(import.meta.dir, "ui/style.css"),
    ],
    target: "browser",
    format: "iife",
    minify: true,
    define: { STANDALONE: String(standalone) },
    external: ["/_lite/*"],
  });
  assert(
    result.success && result.outputs.length === 2,
    "Unable to build the local reader",
  );
  const files = new Map<
    string,
    { data: Uint8Array<ArrayBuffer>; type: string }
  >();
  for (const artifact of result.outputs) {
    const js = artifact.path.endsWith(".js");
    files.set(js ? "/_lite/client.js" : "/_lite/style.css", {
      data: js
        ? new Uint8Array(await artifact.arrayBuffer())
        : new TextEncoder().encode(
            (await artifact.text()).replaceAll("/_lite/", base + "/_lite/"),
          ),
      type: js ? "text/javascript" : "text/css",
    });
  }
  files.set("/_lite/research-worker.js", {
    data: await researchWorker(),
    type: "text/javascript",
  });
  files.set("/LICENSE.txt", {
    data: new Uint8Array(
      await readFile(join(import.meta.dir, "../../LICENSE")),
    ),
    type: "text/plain; charset=utf-8",
  });
  for (const name of [
    "AdishilaN.woff2",
    "Overpass-Variable.ttf",
    "OverpassMono-Variable.ttf",
  ]) {
    files.set(`/_lite/${name}`, {
      data: new Uint8Array(
        await readFile(join(import.meta.dir, "../fonts", name)),
      ),
      type: name.endsWith(".ttf") ? "font/ttf" : "font/woff2",
    });
  }
  for (const [url, type] of [
    ["/_lite/temple.svg", "image/svg+xml"],
    ["/_lite/Tabler-LICENSE.txt", "text/plain; charset=utf-8"],
    ["/favicon.ico", "image/x-icon"],
    ["/icon.svg", "image/svg+xml"],
    ["/apple-touch-icon.png", "image/png"],
    ["/opengraph-image.png", "image/png"],
    ["/sivagpt-emblem.svg", "image/svg+xml"],
  ] as const) {
    files.set(url, {
      data: new Uint8Array(
        await readFile(join(import.meta.dir, "../assets", basename(url))),
      ),
      type,
    });
  }
  return files;
}
