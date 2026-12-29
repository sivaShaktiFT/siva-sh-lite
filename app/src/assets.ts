import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { app, documentTitle } from "./ui/app";
import { escapeText, render } from "./ui/html";
import { researchWorker } from "./research/build";
import type { Page } from "./model";

export function documentHtml(page?: Page, base = "") {
  const snapshot = page
    ? `<script type="application/json" id="page">${JSON.stringify(page).replaceAll("<", "\\u003c")}</script>`
    : "";
  const body = page
    ? render(app(page), base)
    : '<p class="empty" role="status">Opening library…</p><noscript>This static reader needs JavaScript.</noscript>';
  const prefix = escapeText(base);
  return `<!doctype html>
<html lang="en" data-base="${prefix}">
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex,nofollow">
    <title>${page ? escapeText(documentTitle(page)) : "siva.sh Lite"}</title>
    <link rel="icon" href="${prefix}/favicon.ico" type="image/x-icon">
    <link rel="icon" href="${prefix}/icon.svg" type="image/svg+xml" sizes="any">
    <link rel="apple-touch-icon" href="${prefix}/apple-touch-icon.png" sizes="180x180">
    <link rel="stylesheet" href="${prefix}/_lite/style.css">
    <script defer src="${prefix}/_lite/client.js"></script>
  </head>
  <body>
    <div id="app">${body}</div>
    ${snapshot}
  </body>
</html>`;
}

export async function browserFiles(
  client: "local/client.ts" | "static/client.ts",
  base = "",
) {
  const result = await Bun.build({
    entrypoints: [
      join(import.meta.dir, client),
      join(import.meta.dir, "ui/style.css"),
    ],
    target: "browser",
    format: "iife",
    minify: true,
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
