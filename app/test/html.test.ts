import { expect, test } from "bun:test";
import { documentHtml } from "../src/assets";
import { html, render } from "../src/ui/html";
import { loading } from "../src/ui/loading";
import { pageHead } from "../src/ui/metadata";

test("the wave loader scopes both sources, announces once and respects reduced motion", () => {
  const markup = render(loading("Opening…", { dark: true }), "/lite");
  expect(markup).toContain('class="loading screen dark"');
  expect(markup).toContain('role="status"');
  expect(markup).toContain('aria-busy="true"');
  expect(markup).toContain('media="(prefers-reduced-motion: reduce)"');
  expect(markup).toContain(
    'srcset="/lite/sivagpt-emblem.svg?motion=reduce#still"',
  );
  expect(markup).toContain('src="/lite/sivagpt-emblem.svg"');
  expect(markup.match(/Opening…/g)).toHaveLength(1);
});

test("titles and descriptions stay inert in HTML and structured data", () => {
  const text = 'A & B "quoted" </script><script>bad()</script>';
  const markup = pageHead(
    {
      name: text,
      description: text,
      type: "Book",
      path: "/book/",
      noindex: false,
    },
    "https://lite.siva.sh",
  );
  expect(markup.match(/<script/g)).toHaveLength(1);
  expect(markup).toContain("&lt;/script&gt;");
  const schema = JSON.parse(
    markup.match(/application\/ld\+json">(.*?)<\/script>/)![1]!,
  );
  expect(schema.name).toBe(text);
  expect(schema.description).toBe(text);
});

test("interpolated text and attributes remain data even inside nested templates", () => {
  const value = `'"&></script><a href="/x">`;
  const escaped = "&amp;"; // Keep entity-like text literal, too.
  const fragment = html`<span title="${value}"
    >${[html`<b>${value}</b>`, false, null, undefined, 0, escaped]}</span
  >`;
  const encoded =
    "&#39;&quot;&amp;&gt;&lt;/script&gt;&lt;a href=&quot;/x&quot;&gt;";
  const result = render(fragment, "/lite");
  expect(result).toContain(`title="${encoded}"`);
  expect(result).toContain(`<b>${encoded}</b>0&amp;amp;`);
  expect(result).not.toContain("</script>");
});

test("static mounts scope local links, form actions and assets only", () => {
  const links = html`
    <a href="${"/search?q=a&work=b"}">Search</a>
    <form action="/search/exact"></form>
    <a href="#saved">Saved</a>
    <a href="https://siva.sh/jyotish">Jyotish</a>
  `;
  const scoped = render(links, "/siva-sh-lite");
  expect(scoped).toContain('href="/siva-sh-lite/search?q=a&amp;work=b"');
  expect(scoped).toContain('action="/siva-sh-lite/search/exact"');
  expect(scoped).toContain('href="#saved"');
  expect(scoped).toContain('href="https://siva.sh/jyotish"');
  expect(render(links)).toContain('href="/search?q=a&amp;work=b"');
  const shell = documentHtml(undefined, "/siva-sh-lite");
  expect(shell).toContain('data-base="/siva-sh-lite"');
  expect(shell).toContain('src="/siva-sh-lite/_lite/client.js"');
  expect(shell).toContain('href="/siva-sh-lite/_lite/style.css"');
  expect(shell).toContain('href="/siva-sh-lite/icon.svg"');
});
