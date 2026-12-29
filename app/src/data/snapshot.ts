import assert from "node:assert/strict";
import { readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { createLibrary } from "./library";
import { type Entry, readerOrigin } from "../model";

const schema = {
  epic: "BookSeries",
  hymn: "Book",
  book: "Book",
  chapter: "Chapter",
  section: "Chapter",
};
type Unit = keyof typeof schema;
type Reference = { "@id": string; "@type": string; "lite:sha256": string };
type Quotation = {
  "@id": string;
  "@type": "Quotation";
  url: string;
  position: number;
  inLanguage: string;
  text: string;
  workTranslation: { "@type": string; inLanguage: string; text: string };
  isPartOf: { "@id": string };
};
type Document = {
  "@id": string;
  "@type": string;
  url: string;
  name?: string;
  alternativeHeadline?: string;
  position?: number;
  isPartOf?: { "@id": string };
  hasPart: (Reference | Quotation)[];
  "lite:kind": Unit;
  "lite:chapterType"?: string;
  "lite:chapterLabel"?: string;
  "lite:verseLabel"?: string;
  "lite:totalVerses"?: number;
  "lite:totalChapters"?: number;
  "lite:totalSections"?: number;
  "lite:totalBooks"?: number;
};
const digest = (bytes: Buffer) => Bun.SHA256.hash(bytes, "hex");
const decode = (bytes: Buffer) =>
  JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
const id = (path: string) => path.slice(1).replaceAll("/", "_");
export function readLibrary(directory: string) {
  const root = realpathSync(directory);
  const read = (path: string) => {
    const file = join(root, path, "index.jsonld");
    assert.equal(realpathSync(file), file, "Unexpected link in snapshot");
    return readFileSync(file);
  };
  const bytes = read("");
  const catalog = decode(bytes);
  assert(
    catalog["@type"] === "Collection" &&
      catalog["lite:version"] === 1 &&
      Array.isArray(catalog.hasPart) &&
      catalog.hasPart.length,
    "Invalid library",
  );
  const entries: Entry[] = [];
  function visit(ref: Reference, parent = "") {
    const url = ref["@id"];
    const path = url.slice(readerOrigin.length);
    const segment = path.slice(parent.length + 1);
    assert(
      url === readerOrigin + parent + "/" + segment &&
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(segment) &&
        path.split("/").length <= 5,
      "Invalid literature path",
    );
    const bytes = read(path);
    assert.equal(digest(bytes), ref["lite:sha256"], "Changed unit " + path);
    const doc: Document = decode(bytes);
    const kind = doc["lite:kind"];
    assert(
      Object.hasOwn(schema, kind) &&
        doc["@type"] === schema[kind] &&
        doc["@type"] === ref["@type"] &&
        doc["@id"] === url &&
        doc.url === url,
    );
    assert.equal(
      doc.isPartOf?.["@id"],
      parent ? readerOrigin + parent : undefined,
    );
    entries.push({
      kind,
      id: id(path),
      parent: parent ? id(parent) : null,
      sourcePath: path,
      slug: segment,
      number: doc.position,
      english: doc.name,
      original: doc.alternativeHeadline,
      language: "sanskrit",
      chapterType: doc["lite:chapterType"],
      chapterLabel: doc["lite:chapterLabel"],
      verseLabel: doc["lite:verseLabel"],
      totalBooks: doc["lite:totalBooks"],
      totalChapters: doc["lite:totalChapters"],
      totalSections: doc["lite:totalSections"],
      totalVerses: doc["lite:totalVerses"],
    });
    assert(Array.isArray(doc.hasPart) && doc.hasPart.length);
    for (const child of doc.hasPart) {
      if ("lite:sha256" in child) {
        visit(child, path);
        continue;
      }
      const p = path + "/" + child.position;
      assert(
        child["@type"] === "Quotation" &&
          child["@id"] === readerOrigin + p &&
          child.url === child["@id"] &&
          child.isPartOf["@id"] === url &&
          Number.isSafeInteger(child.position) &&
          child.position > 0,
      );
      const translation = child.workTranslation;
      assert(
        child.inLanguage === "sa" &&
          child.text.trim() &&
          translation["@type"] === "Quotation" &&
          translation.inLanguage === "en" &&
          translation.text.trim(),
      );
      entries.push({
        kind: "verse",
        id: id(p),
        parent: id(path),
        number: child.position,
        sourcePath: p,
        language: "sanskrit",
        original: child.text,
        english: translation.text,
      });
    }
  }
  for (const ref of catalog.hasPart) visit(ref);
  const library = createLibrary(entries, {
    mode: "snapshot",
    scope: "reader",
    revision: digest(bytes),
    label: "Sanskrit & English",
  });
  assert.equal(library.info.records, catalog["lite:pairs"]);
  assert.equal(library.info.works, catalog.hasPart.length);
  assert.equal(
    library.info.unplaced,
    0,
    "Invalid hierarchy or ambiguous address",
  );
  return library;
}
