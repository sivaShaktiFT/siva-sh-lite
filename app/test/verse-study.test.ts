import { expect, test } from "bun:test";
import { operations } from "../src/research/operations";
import { render } from "../src/ui/html";
import { readTools } from "../src/ui/research";
import { studies } from "../src/ui/research-tools";
import { readings, type Reading } from "../src/ui/verse-study";

const tools = studies.map((t) => t.key);
const state: Reading = {
  path: 0,
  word: 0,
  sound: 0,
  script: "IAST_EXTENDED",
  report: operations.study({ text: "रामः फलम् खादति", tools }),
};

test("metre is the first-use default and an empty saved choice stays empty", () => {
  expect([...readTools(undefined)]).toEqual(["metre"]);
  expect([
    ...readTools(["dictionary", "retired", "dictionary", "metre"]),
  ]).toEqual(["metre", "dictionary"]);
  expect(render(readings(state, readTools([])))).toBe("");
});

test("the default metre reading includes the full scansion on first render", () => {
  const report = operations.study({
    text: "कर्मण्येवाधिकारस्ते मा फलेषु कदाचन । मा कर्मफलहेतुर्भूर्मा ते सङ्गोऽस्त्वकर्मणि ॥ २-४७ ॥",
    tools: ["metre"],
  });
  const markup = render(readings({ ...state, report }, readTools(undefined)));
  expect(markup).toContain("anuṣṭubh");
  expect(markup).toContain("32 syllables");
  expect(markup.match(/mātrās/g)).toHaveLength(4);
  expect(markup).toContain("metre analysis by Sarvagya");
  expect(markup).not.toMatch(/<button|<summary|aria-expanded/);
});

test("all enabled studies show their details and credits together without row toggles", () => {
  const markup = render(readings(state, new Set(tools)));
  const rows: string[] = [];
  const labels: string[] = [];
  const hiddenOrCollapsible: string[] = [];
  const credits: string[] = [];
  new HTMLRewriter()
    .on("[data-verse-layer]", {
      element(el) {
        rows.push(el.getAttribute("data-verse-layer")!);
        expect(el.getAttribute("role")).toBe("group");
        labels.push(el.getAttribute("aria-label")!);
      },
    })
    .on(".study > .study-credit a", {
      element(el) {
        expect(el.getAttribute("href")).toBe(
          "https://www.npmjs.com/package/@siva-sh/sarvagya",
        );
        expect(el.getAttribute("target")).toBe("_blank");
        expect(el.getAttribute("rel")?.split(/\s+/)).toContain("noopener");
        credits.push("");
      },
      text(chunk) {
        credits[credits.length - 1] += chunk.text;
      },
    })
    .on(
      ".study > button, .study > summary, .study[hidden], .study-detail[hidden]",
      {
        element(el) {
          hiddenOrCollapsible.push(el.tagName);
        },
      },
    )
    .transform(markup);
  expect(rows).toEqual(tools);
  expect(labels).toEqual(studies.map((t) => t.credit + " by Sarvagya"));
  expect(hiddenOrCollapsible).toEqual([]);
  expect(markup.match(/class="study-detail"/g)).toHaveLength(tools.length);
  expect(credits.map((text) => text.trim())).toEqual(labels);
  expect(markup).not.toMatch(
    />\s*(?:Metre|Scripts|Grammar|Dictionary|Relations|Sandhi|Sounds)\s*</,
  );
  expect(markup).toContain('name="script"');
  expect(markup).toContain("mātrās");
  expect(markup).toContain("Forms of rāma");
  expect(markup).toContain("Find verse meanings");
  expect(markup).toContain('name="sound"');
  expect(markup).toContain("agent →");
  expect(markup).toContain("object →");
});

test("the same word is selected in grammar and dictionary, and entries stay plain text", () => {
  const selected = {
    ...state,
    word: 2,
    lookup: {
      term: "khād",
      entries: [{ page: "3", text: "<script>unknown</script>" }],
    },
  };
  for (const tool of ["grammar", "dictionary"] as const) {
    const markup = render(readings(selected, new Set([tool])));
    expect(markup).toContain("eat");
    expect(markup).not.toContain("<script>");
    expect(markup.includes("&lt;script&gt;unknown")).toBe(
      tool === "dictionary",
    );
  }
});
