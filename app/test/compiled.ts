// Run the native binary in isolation, including both of its actual browser workers.
import assert from "node:assert/strict";
import { copyFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import type { SearchPage } from "../src/model";
import { loadData } from "../src/static/load";
import { staticReader } from "../src/static/reader";
import { executable, nativeTarget } from "../src/targets";

const dir = await mkdtemp(join(tmpdir(), "lite-standalone-"));
const file = executable(nativeTarget);
const path = join(dir, file);

async function verify(base: string) {
  async function get(name: string) {
    const response = await fetch(base + name, {
      headers: { Accept: "text/html" },
    });
    assert.equal(response.status, 200, name);
    return response.text();
  }

  const verse = "bhagavad-gita/2/47";
  const home = await get("");
  assert(home.includes('src="/_lite/client.js"'));
  assert.equal(await get(verse), home);
  assert.equal((await fetch(base + "sw.js")).status, 404);
  assert.equal((await fetch(base + "data/missing.bin")).status, 404);
  assert(!(await get("_lite/client.js")).includes("serviceWorker"));
  assert((await get("_lite/style.css")).includes("Adishila"));
  const read = staticReader((name) => loadData(base, name));
  const page = await read("/" + verse);
  assert(page.view === "reader");
  assert.match(page.verses[0]!.original!, /कर्मण्येवाधिकारस्ते/u);
  assert.match(page.verses[0]!.english!, /Your right is for action alone/);

  async function run<T>(name: string, request: object) {
    // Supply the browser's WorkerLocation when running a worker under Bun.
    const script = join(dir, basename(name));
    await Bun.write(
      script,
      `self.location = { href: ${JSON.stringify(base + name)} };\n` +
        (await get(name)),
    );
    const worker = new Worker(script);
    try {
      return await new Promise<T>((resolve, reject) => {
        worker.onerror = reject;
        worker.onmessage = ({ data }) => resolve(data);
        worker.postMessage({ id: 1, ...request });
      });
    } finally {
      worker.terminate();
    }
  }

  const results = await run<{ page: SearchPage }>("search-worker.js", {
    query: "?q=Arjuna&field=english",
    exact: false,
  });
  assert(
    results.page.results.some((hit) => hit.english.text.includes("Arjuna")),
  );
  const lookup = await run<{ value: { page: string }[] }>(
    "_lite/research-worker.js",
    {
      op: "lookup",
      input: "rāma",
    },
  );
  assert.equal(lookup.value[0]?.page, "877,1");
}

try {
  await copyFile(join(import.meta.dir, "../../bin", file), path);
  const server = Bun.spawn([path, "--port=0"], {
    cwd: dir,
    stdout: "pipe",
    stderr: "inherit",
  });
  try {
    const { value } = await server.stdout.getReader().read();
    const address = new TextDecoder()
      .decode(value)
      .match(/http:\/\/127\.0\.0\.1:\d+\//)?.[0];
    assert(address, "The standalone server did not start");
    await verify(address);
    console.log("Verified", file);
  } finally {
    server.kill();
    await server.exited;
  }
} finally {
  await rm(dir, { recursive: true, force: true });
}
