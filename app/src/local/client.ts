import { start } from "../ui/client";
import type { Page } from "../model";
import { type Delivery, outlineKey, receive } from "./transport";

const initial = JSON.parse(
  document.getElementById("page")!.textContent!,
) as Page;
start(async (url, signal, refresh, previous) => {
  const headers: Record<string, string> = { Accept: "application/json" };
  const key = previous && outlineKey(previous);
  if (refresh) headers["X-Lite-Refresh"] = "1";
  else if (key) headers["X-Lite-Outline"] = key;
  const response = await fetch(url.pathname + url.search, { headers, signal });
  return receive((await response.json()) as Delivery, previous ?? initial);
}, initial);
