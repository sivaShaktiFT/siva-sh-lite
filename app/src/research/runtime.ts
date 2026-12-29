// Sarvagya's Node distribution measures Sanskrit spans in UTF-8 bytes.
// These are the three Buffer operations used by the local edition.
const encoder = new TextEncoder();
const decoder = new TextDecoder("utf-8", { ignoreBOM: true });

class Utf8 extends Uint8Array {
  toString(_encoding = "utf8", start = 0, end = this.length) {
    return decoder.decode(this.subarray(start, end));
  }
}

export const bytes = {
  from(text: string) {
    return new Utf8(encoder.encode(text).buffer);
  },
  byteLength(text: string) {
    return encoder.encode(text).length;
  },
  compare(a: Uint8Array, b: Uint8Array) {
    for (let i = 0; i < Math.min(a.length, b.length); i++) {
      const difference = a[i]! - b[i]!;
      if (difference) return difference;
    }
    return a.length - b.length;
  },
};

// The engine compares plain analysis records, including arrays of spans.
export function isDeepStrictEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (
    !a ||
    !b ||
    typeof a !== "object" ||
    typeof b !== "object" ||
    Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)
  )
    return false;
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length &&
    keys.every(
      (key) =>
        Object.hasOwn(b, key) &&
        isDeepStrictEqual(
          (a as Record<string, unknown>)[key],
          (b as Record<string, unknown>)[key],
        ),
    )
  );
}

// Only the edition tables travel with the worker. The full dictionary is
// fetched one verified range at a time when a reader opens a definition.
declare const EDITION_TABLES: Record<string, string>;
const tables = EDITION_TABLES;
export function readFileSync(url: URL) {
  const name = url.pathname.slice(url.pathname.lastIndexOf("/") + 1);
  if (!Object.hasOwn(tables, name)) throw Error("Missing Sarvagya table");
  return tables[name];
}
