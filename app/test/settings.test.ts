import { expect, test } from "bun:test";
import { settings } from "../src/ui/controls";
import { render } from "../src/ui/html";
import {
  defaults,
  restorePreferences,
  sourceSizes,
} from "../src/ui/preferences";

test("reader text size restores a valid stop or falls back to 24px", () => {
  expect(sourceSizes).toEqual([14, 16, 18, 20, 24, 30, 36]);
  expect(restorePreferences({ large: true }, false).sourceSize).toBe(30);
  for (const sourceSize of [null, true, 21, "30", -1, 99])
    expect(restorePreferences({ sourceSize }, false).sourceSize).toBe(24);
  for (const [step, pixels] of sourceSizes.entries()) {
    const prefs = restorePreferences({ sourceSize: pixels, large: true }, true);
    const markup = render(settings(prefs, true));
    expect(markup).toContain(`aria-valuetext="${pixels} pixels"`);
    expect(markup).toContain(`value="${step}"`);
  }
});

test("closing settings keeps the switches and the system theme independent", () => {
  const saved = { settingsOpen: false, mono: true, focus: "false", wide: true };
  const prefs = restorePreferences(saved, true);
  expect(prefs).toEqual({
    ...defaults,
    settingsOpen: false,
    mono: true,
    wide: true,
    dark: true,
  });
  const markup = render(settings(prefs, false));
  expect(markup).not.toContain('type="range"');
  expect(markup).not.toContain(" open>");
  expect(render(settings(defaults, false))).toContain(" open>");
  const switches: (string | null | boolean)[][] = [];
  new HTMLRewriter()
    .on('input[role="switch"]', {
      element(el) {
        switches.push([
          el.getAttribute("data-pref"),
          el.hasAttribute("checked"),
        ]);
      },
    })
    .transform(markup);
  expect(switches).toEqual([
    ["focus", false],
    ["mono", true],
    ["wide", true],
  ]);
});
