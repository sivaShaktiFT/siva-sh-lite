import { start } from "../ui/client";
import type { SearchPage } from "../model";
import { staticReader } from "./reader";
import { loadData } from "./load";

declare const STANDALONE: boolean;

const base = document.documentElement.dataset.base ?? "";
const directory = new URL(base + "/", location.origin);
const pages = () => staticReader((file) => loadData(directory, file));
let page = pages();
let worker: Worker | undefined;
let serial = 0;
function search(url: URL, signal: AbortSignal) {
  worker ??= new Worker(new URL("search-worker.js", directory));
  const engine = worker;
  const id = ++serial;
  return new Promise<SearchPage>((resolve, reject) => {
    function done() {
      engine.removeEventListener("message", receive);
      engine.removeEventListener("error", failed);
      signal.removeEventListener("abort", cancel);
    }
    function receive({ data }: MessageEvent) {
      if (data.id !== id) return;
      done();
      if (data.error) reject(Error(data.error));
      else resolve(data.page);
    }
    function failed() {
      done();
      engine.terminate();
      worker = undefined;
      reject(Error("Search worker failed to load"));
    }
    function cancel() {
      done();
      reject(signal.reason);
    }
    signal.addEventListener("abort", cancel);
    engine.addEventListener("message", receive);
    engine.addEventListener("error", failed);
    engine.postMessage({
      id,
      query: url.search,
      exact: url.pathname.startsWith("/search/exact"),
    });
  });
}

async function enableOffline() {
  const service = navigator.serviceWorker;
  if (!service) return;
  let controlled = !!service.controller;
  const claimed = new Promise<void>((resolve) => {
    service.addEventListener("controllerchange", () => {
      if (!service.controller) return;
      // Keep the open reader and worker on the same snapshot after an update.
      if (controlled) location.reload();
      controlled = true;
      resolve();
    });
  });
  const registration = await service.register(new URL("sw.js", directory), {
    scope: directory.href,
  });
  if (registration && !controlled) await claimed;
}

// Give Pages a chance to cache the first deep link. The executable already
// has the full library and must not take over other readers on the same port.
const ready =
  !STANDALONE &&
  Promise.race([
    enableOffline().catch(() => {}),
    new Promise<void>((resolve) => setTimeout(resolve, 2000)),
  ]);

start(async (url, signal, refresh) => {
  // A downloaded copy of the site can also be opened through its file paths.
  url.pathname = url.pathname
    .replace(/\/index\.html$/, "/")
    .replace(/\.html$/, "");
  if (!/^\/(?:library\/?)?$/.test(url.pathname)) await ready;
  if (refresh && !STANDALONE) {
    const sw = await navigator.serviceWorker
      ?.getRegistration(directory.href)
      .catch(() => undefined);
    if (sw && navigator.onLine) await sw.update().catch(() => {});
  }
  if (refresh) {
    page = pages();
    worker?.terminate();
    worker = undefined;
  }
  signal.throwIfAborted();
  return /^\/search(?:\/exact)?\/?$/.test(url.pathname)
    ? search(url, signal)
    : page(url.pathname);
});
