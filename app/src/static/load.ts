// JSON columns and reading units are compressed individually so opening one
// chapter never requires downloading a whole work or the search index.
export async function loadData<T>(
  base: string | URL,
  file: string,
): Promise<T> {
  const response = await fetch(new URL("data/" + file, base));
  if (!response.ok || !response.body) throw Error("Unavailable library data");
  if (!file.endsWith(".bin")) return response.json();
  const body = response.body.pipeThrough(new DecompressionStream("gzip"));
  return new Response(body).json();
}
