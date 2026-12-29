import manifest from "../../../sarvagya/data/manifest.json";
import { transliterate } from "../../../sarvagya/typescript/dist/capabilities/transliteration/index.js";

// Same two indexes as sarvagya/dictionary.ts. Only the headword index ships
// in the worker. The much larger form index starts with a compressed directory.
type Range = [
  first: string,
  last: string,
  words: number,
  records: number,
  bytes: number,
  decodedBytes: number,
  sha256: string,
];
type Chunk = Pick<
  typeof manifest.readings,
  "sha256" | "bytes" | "decodedBytes"
>;
type Definition = { id: string; page: string; source: string };
type Form = { lemma: string; tag: string; evidence: "bundled" | "generated" };
const decoder = new TextDecoder("utf-8", { fatal: true });

function key(text: string) {
  if (
    text.length > 512 ||
    !/^[aāiīuūṛṝḷḹeokgṅcjñṭḍṇtdnpbmyrlvśṣshṃḥ'’-]+$/u.test(text)
  )
    return "";
  return transliterate({
    text: text.replaceAll("’", "'"),
    from: "IAST",
    to: "SLP1",
  }).text;
}

async function exactBytes(stream: ReadableStream<Uint8Array>, size: number) {
  const reader = stream.getReader();
  const result = new Uint8Array(size);
  let offset = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value.length > size - offset)
        throw Error("Oversized dictionary chunk");
      result.set(value, offset);
      offset += value.length;
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
  if (offset !== size) throw Error("Incomplete dictionary chunk");
  return result;
}

async function unpack({ bytes, decodedBytes, sha256 }: Chunk) {
  if (
    !/^[a-f0-9]{64}$/.test(sha256) ||
    ![bytes, decodedBytes].every(
      (n) => Number.isSafeInteger(n) && n > 0 && n <= 512 * 1024,
    )
  )
    throw Error("Invalid dictionary index");
  const url = new URL(
    "../data/sarvagya/" + sha256 + ".bin",
    self.location.href,
  );
  // The service worker forwards the integrity check before caching a response.
  // Check the exact bytes here too on hosts that ignore Fetch integrity.
  const expected = Uint8Array.from(sha256.match(/../g)!, (pair) =>
    Number.parseInt(pair, 16),
  );
  const response = await fetch(url, {
    redirect: "error",
    signal: AbortSignal.timeout(15_000),
    integrity: "sha256-" + btoa(String.fromCharCode(...expected)),
  });
  if (!response.ok || !response.body) throw Error("Missing dictionary chunk");
  const compressed = await exactBytes(response.body, bytes);
  const digest = await crypto.subtle.digest("SHA-256", compressed);
  if (!new Uint8Array(digest).every((byte, i) => byte === expected[i]))
    throw Error("Dictionary checksum mismatch");
  const stream = new Blob([compressed])
    .stream()
    .pipeThrough(new DecompressionStream("deflate-raw"));
  return decoder.decode(await exactBytes(stream, decodedBytes));
}

const recent = new Map<string, Promise<string>>();
function lookup(index: Range[], word: string) {
  const row = index.find(([first, last]) => first <= word && word <= last);
  if (!row) return;
  const [, , , , bytes, decodedBytes, sha256] = row;
  const hit = recent.get(sha256);
  if (hit) return hit;
  const pending = unpack({ bytes, decodedBytes, sha256 }).catch((error) => {
    if (recent.get(sha256) === pending) recent.delete(sha256);
    throw error;
  });
  if (recent.size >= 8) recent.delete(recent.keys().next().value!);
  recent.set(sha256, pending);
  return pending;
}

export async function definitions(text: string): Promise<Definition[]> {
  const word = key(text);
  const chunk = await lookup(manifest.chunks as Range[], word);
  if (!chunk) return [];
  const entries: { headword: string; records: Definition[] }[] =
    JSON.parse(chunk);
  return entries.find((entry) => entry.headword === word)?.records ?? [];
}

let inflections: Promise<Range[]> | undefined;
export async function forms(text: string): Promise<Form[]> {
  const word = key(text);
  if (!word) return [];
  inflections ??= unpack(manifest.readings)
    .then((text) => JSON.parse(text) as Range[])
    .catch((error) => {
      inflections = undefined;
      throw error;
    });
  const chunk = await lookup(await inflections, word);
  if (!chunk) return [];
  const results: Form[] = [];
  for (const line of chunk.split("\n")) {
    if (!line.startsWith(word + "\t")) continue;
    const [, lemma, tag, evidence, extra] = line.split("\t");
    if (
      !lemma ||
      !tag ||
      extra !== undefined ||
      (evidence !== "bundled" && evidence !== "generated")
    )
      throw Error("Invalid dictionary reading");
    results.push({
      lemma: transliterate({ text: lemma, from: "SLP1", to: "IAST" }).text,
      tag,
      evidence,
    });
  }
  return results;
}
