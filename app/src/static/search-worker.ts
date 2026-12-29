import { openSearch } from "./search";

let engine: ReturnType<typeof openSearch> | undefined;
type Query = { id: number; query: string; exact: boolean };

self.onmessage = async ({
  data: { id, query, exact },
}: MessageEvent<Query>) => {
  try {
    engine ??= openSearch(self.location.href).catch((error) => {
      engine = undefined;
      throw error;
    });
    const search = await engine;
    const page = await search(new URLSearchParams(query), exact);
    self.postMessage({ id, page });
  } catch {
    self.postMessage({
      id,
      error: "Unable to load the local search index. Please try again.",
    });
  }
};
