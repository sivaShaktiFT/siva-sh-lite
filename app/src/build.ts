import assert from "node:assert/strict";
import { chmod, mkdtemp, rename, rm } from "node:fs/promises";
import { join } from "node:path";
import { readLibrary } from "./data/snapshot";
import { buildBundle } from "./static/bundle";
import { siteOrigin } from "./ui/metadata";

const args = process.argv.slice(2).filter((arg) => arg !== "--");
const base = (args[0] ?? "--base=/").slice("--base=".length).replace(/\/$/, "");
assert(
  !args.length ||
    (args.length === 1 &&
      args[0]?.startsWith("--base=/") &&
      /^(\/[\w-]+)*$/.test(base)),
  "Usage: bun run build --base=/siva-sh-lite/",
);
const root = join(import.meta.dir, "../..");
const origin = new URL(
  process.env.SITE_ORIGIN ||
    (base ? "https://sivashaktift.github.io" : siteOrigin),
);
const site = "https://" + origin.host + base;
const out = await mkdtemp(join(root, ".lite-build-"));
const dist = join(root, "dist");
try {
  const library = readLibrary(join(root, "sangrah"));
  await buildBundle(library, out, { base, site });
  await chmod(out, 0o755);
  await rm(dist, { recursive: true, force: true });
  await rename(out, dist);
  console.log(
    `Static site · ${library.info.works} works · ${library.info.records} verses · dist/ mounted at ${base}/`,
  );
} finally {
  await rm(out, { recursive: true, force: true });
}
