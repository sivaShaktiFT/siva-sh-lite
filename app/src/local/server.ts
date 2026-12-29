/** Loopback-only, read-only HTTP shell for a portable library. */
import { join } from "node:path";
import { dictionaryChunks } from "../research/build";
import { browserFiles, documentHtml } from "../assets";
import type { Library } from "../data/library";
import { delivery } from "./transport";

const common = {
  "Cache-Control": "private, no-store",
  "Content-Security-Policy":
    "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; connect-src 'self'; img-src 'self' data:; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
  "X-Content-Type-Options": "nosniff",
  "Cross-Origin-Resource-Policy": "same-origin",
  "Referrer-Policy": "no-referrer",
};
async function assets() {
  const files = await browserFiles("local/client.ts");
  const assets = new Map<
    string,
    {
      data: Uint8Array<ArrayBuffer>;
      type: string;
      etag: string;
      compressed?: Uint8Array<ArrayBuffer>;
    }
  >();
  for (const [url, file] of files) {
    const etag = `W/"${Bun.SHA256.hash(file.data, "hex")}"`;
    const compressed =
      file.type === "font/woff2" || file.type === "image/png"
        ? undefined
        : Bun.gzipSync(file.data, { level: 6 });
    assets.set(url, { ...file, etag, compressed });
  }
  return assets;
}

function gzip(request: Request) {
  return request.headers
    .get("accept-encoding")
    ?.toLowerCase()
    .split(",")
    .some((v) =>
      /^gzip(?:\s*;\s*q=(?:1(?:\.0*)?|0\.\d*[1-9]\d*))?$/u.test(v.trim()),
    );
}

export async function serveReader(load: () => Promise<Library>, port: number) {
  const [files, initial] = await Promise.all([assets(), load()]);
  let current = initial;
  let refresh: Promise<Library> | undefined;
  const host = "127.0.0.1";
  const server = Bun.serve({
    hostname: host,
    port,
    development: false,
    idleTimeout: 120,
    async fetch(request, server) {
      const url = new URL(request.url);
      const authority = request.headers.get("host");
      if (
        ![`${host}:${server.port}`, `localhost:${server.port}`].includes(
          authority ?? "",
        ) ||
        url.host !== authority ||
        (request.headers.has("origin") &&
          request.headers.get("origin") !== url.origin)
      )
        return new Response(null, { status: 403, headers: common });
      if (!["GET", "HEAD"].includes(request.method))
        return new Response(null, {
          status: 405,
          headers: { ...common, Allow: "GET, HEAD" },
        });
      const asset = files.get(url.pathname);
      if (asset) {
        const same = request.headers.get("if-none-match") === asset.etag;
        const zipped = gzip(request) ? asset.compressed : undefined;
        const headers = new Headers({
          ...common,
          "Cache-Control": "private, no-cache",
          "Content-Type": asset.type,
          ETag: asset.etag,
          Vary: "Accept-Encoding",
        });
        if (zipped) headers.set("Content-Encoding", "gzip");
        return new Response(
          same || request.method === "HEAD" ? null : (zipped ?? asset.data),
          { status: same ? 304 : 200, headers },
        );
      }
      // A dictionary lookup can request only a content-addressed chunk.
      const chunk = /^\/data\/sarvagya\/([a-f0-9]{64}\.bin)$/.exec(
        url.pathname,
      );
      if (chunk) {
        const file = Bun.file(join(dictionaryChunks, chunk[1]!));
        if (!(await file.exists()))
          return new Response(null, { status: 404, headers: common });
        return new Response(request.method === "HEAD" ? null : file, {
          headers: { ...common, "Content-Type": "application/octet-stream" },
        });
      }
      const json =
        url.searchParams.get("format") === "json" ||
        request.headers.get("accept") === "application/json";
      if (json && request.headers.get("sec-fetch-site") === "cross-site")
        return new Response(null, { status: 403, headers: common });
      try {
        if (
          request.headers.get("x-lite-refresh") === "1" &&
          request.method === "GET"
        ) {
          refresh ??= load()
            .then((index) => (current = index))
            .finally(() => {
              refresh = undefined;
            });
          await refresh;
        }
        const page = /^\/search(?:\/exact)?\/?$/u.test(url.pathname)
          ? await current.search(
              url.searchParams,
              url.pathname.startsWith("/search/exact"),
            )
          : await current.page(url.pathname);
        const status =
          page.view === "issue" && page.status !== 300 ? page.status : 200;
        const type = json ? "application/json" : "text/html";
        const payload =
          request.method === "HEAD"
            ? null
            : json
              ? JSON.stringify(
                  delivery(page, request.headers.get("x-lite-outline")),
                )
              : documentHtml(page);
        const headers = new Headers({
          ...common,
          "Content-Type": `${type}; charset=utf-8`,
          Vary: "Accept, Accept-Encoding, X-Lite-Outline",
        });
        const zipped =
          payload && payload.length > 1024 && gzip(request)
            ? Bun.gzipSync(payload, { level: 1 })
            : undefined;
        if (zipped) headers.set("Content-Encoding", "gzip");
        return new Response(zipped ?? payload, { status, headers });
      } catch {
        // Never surface transport errors, database settings or stack traces to the browser.
        const message =
          "Unable to verify this reading. Refresh the index or check the local source.";
        return new Response(
          json ? JSON.stringify({ error: message }) : message,
          {
            status: 503,
            headers: {
              ...common,
              "Content-Type": json ? "application/json" : "text/plain",
            },
          },
        );
      }
    },
    error() {
      return new Response("Reader unavailable", {
        status: 500,
        headers: common,
      });
    },
  });
  console.log(
    `siva.sh Lite · ${current.info.source.label} · ${current.info.works} works · ${current.info.records} verses\nhttp://${host}:${server.port}/library`,
  );
  return server;
}
