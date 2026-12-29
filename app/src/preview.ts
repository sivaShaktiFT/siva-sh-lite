// Serve only built files, with an HTML fallback for the reader's deep links.
import assert from "node:assert/strict";
import { join } from "node:path";
import { common } from "./local/headers";

const standalone = Bun.isStandaloneExecutable;
const dist = join(import.meta.dir, standalone ? "public" : "../../dist");
const html = await Bun.file(join(dist, "index.html")).text();
const base = html.match(/data-base="([^"]*)"/)?.[1] ?? "";
const args = process.argv.slice(2).filter((arg) => arg !== "--");
const port = args.length
  ? Number(args[0]?.match(/^--port=(\d+)$/)?.[1])
  : standalone
    ? 3210
    : 3280;
assert(
  args.length <= 1 && Number.isInteger(port) && port >= 0 && port <= 65535,
  standalone
    ? "Usage: siva-sh-lite [--port=3210]"
    : "Usage: bun run preview --port=3280",
);
const files = new Set<string>();
for (const name of new Bun.Glob("**/*").scanSync({
  cwd: dist,
  onlyFiles: true,
}))
  files.add(name.replaceAll("\\", "/"));
const headers = standalone
  ? common
  : {
      "Cache-Control": "no-cache",
      "X-Content-Type-Options": "nosniff",
    };
const server = Bun.serve({
  hostname: "127.0.0.1",
  port,
  development: false,
  fetch(request, server) {
    const url = new URL(request.url);
    if (
      ![`127.0.0.1:${server.port}`, `localhost:${server.port}`].includes(
        url.host,
      )
    )
      return new Response(null, { status: 403 });
    if (!["GET", "HEAD"].includes(request.method))
      return new Response(null, { status: 405 });
    if (url.pathname === base)
      return Response.redirect(new URL(base + "/", url));
    if (!url.pathname.startsWith(base + "/"))
      return new Response(null, { status: 404 });
    const path = url.pathname.slice(base.length + 1).replace(/\/$/, "");
    const index = path ? path + "/index.html" : "index.html";
    const name = [path, index, path + ".html"].find((file) => files.has(file));
    if (name) return new Response(Bun.file(join(dist, name)), { headers });
    if (
      !request.headers.get("accept")?.includes("text/html") ||
      /^(?:data|_lite)\//.test(path)
    )
      return new Response(null, { status: 404 });
    return new Response(
      Bun.file(join(dist, standalone ? "index.html" : "404.html")),
      { headers },
    );
  },
});
const address = `http://127.0.0.1:${server.port}${base}/`;
console.log(
  standalone
    ? `Open siva.sh Lite at ${address}`
    : `Serving dist/ at ${address}`,
);
