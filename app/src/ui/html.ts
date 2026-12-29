/** Only this tag creates markup. All interpolated strings, including snapshot
 * fields, query text and browser storage, are escaped for text and quoted attributes. */
class Markup {
  constructor(readonly value: string) {}
}
export type Html = Markup;
type Part =
  Html | string | number | boolean | null | undefined | readonly Part[];

export function escapeText(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function encode(value: Part): string {
  if (value instanceof Markup) return value.value;
  if (value == null || value === false) return "";
  if (Array.isArray(value)) return value.map(encode).join("");
  return escapeText(String(value));
}

export function html(parts: TemplateStringsArray, ...values: Part[]): Html {
  let result = parts[0] ?? "";
  for (const [i, value] of values.entries())
    result += encode(value) + parts[i + 1];
  return new Markup(result);
}

// Routes in state, bookmarks, and the data always remain relative to the library.
export function render(markup: Html, base = "") {
  return base
    ? markup.value.replace(
        /(\s(?:href|action|src|srcset)=")\/(?!\/)/g,
        `$1${base}/`,
      )
    : markup.value;
}
