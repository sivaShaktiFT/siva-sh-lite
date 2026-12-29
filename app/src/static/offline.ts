/// <reference lib="webworker" />
// Every build has a separate cache, also scoped by project path so two
// libraries on the same github.io origin cannot evict one another.
declare const self: ServiceWorkerGlobalScope;
declare const REVISION: string;
declare const SHELL_FILES: string[];
const scope = self.registration.scope;
const prefix = "siva-lite:" + scope + ":";
const version = prefix + REVISION;
const shell = new URL("index.html", scope).href;

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(version);
      await cache.addAll(
        SHELL_FILES.map(
          (file) => new Request(new URL(file, scope), { cache: "reload" }),
        ),
      );
      await self.skipWaiting();
    })(),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys())
        if (name.startsWith(prefix) && name !== version)
          await caches.delete(name);
      await self.clients.claim();
    })(),
  );
});
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || !request.url.startsWith(scope)) return;
  const path = request.url.slice(scope.length);
  if (
    /^(?:robots\.txt|sitemap(?:-\d+)?\.xml(?:\.gz)?|opengraph-image\.png)(?:\?|$)/.test(
      path,
    )
  )
    return;
  const navigation =
    request.mode === "navigate" &&
    !path.startsWith("data/") &&
    !path.startsWith("_lite/") &&
    !SHELL_FILES.includes(path);
  // Keep the analysis engine and dictionary off the initial download.
  if (
    !navigation &&
    !SHELL_FILES.includes(path) &&
    !path.startsWith("data/") &&
    path !== "_lite/research-worker.js"
  )
    return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(version);
      const cached = await cache.match(navigation ? shell : request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok && !navigation) {
        // Quota limits must not prevent reading a successful response.
        await cache.put(request, response.clone()).catch(() => {});
      }
      return response;
    })(),
  );
});
export {};
