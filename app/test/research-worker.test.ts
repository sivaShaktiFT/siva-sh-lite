import { expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildDictionary, researchWorker } from "../src/research/build";
import {
  operations,
  type Input,
  type Operation,
  type Result,
} from "../src/research/operations";

test("browser research matches the local engine and verifies dictionary ranges under a project path", async () => {
  const dir = await mkdtemp(join(tmpdir(), "lite-research-"));
  const requests: string[] = [];
  let corrupt = false;
  const server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    async fetch(request) {
      const path = new URL(request.url).pathname;
      requests.push(path);
      if (!/^\/lite\/data\/sarvagya\/[a-f0-9]{64}\.bin$/.test(path))
        return new Response(null, { status: 404 });
      const bytes = await Bun.file(join(dir, path)).bytes();
      if (corrupt) bytes.fill(0);
      return new Response(bytes);
    },
  });
  try {
    const href = new URL("lite/_lite/research-worker.js", server.url).href;
    const file = join(dir, "worker.js");
    await buildDictionary(join(dir, "lite"));
    // Bun's worker has a Node Buffer but no browser WorkerLocation.
    await Bun.write(
      file,
      new Blob([
        `self.location = { href: ${JSON.stringify(href)} }; self.Buffer = undefined;\n`,
        await researchWorker(),
      ]),
    );
    const worker = new Worker(file);
    try {
      let id = 0;
      function run<K extends Operation>(op: K, input: Input<K>) {
        return new Promise<Result<K>>((resolve, reject) => {
          worker.onmessage = ({ data }) => {
            if (data.failed) reject(Error("Analysis unavailable"));
            else resolve(data.value);
          };
          worker.onerror = reject;
          worker.postMessage({ id: ++id, op, input });
        });
      }
      const input: Input<"study"> = {
        text: "कर्मण्येवाधिकारस्ते मा फलेषु कदाचन ।\nमा कर्मफलहेतुर्भूर्मा ते सङ्गोऽस्त्वकर्मणि ॥",
        tools: [
          "metre",
          "transliteration",
          "dictionary",
          "grammar",
          "sandhi",
          "sounds",
          "nyaya",
        ],
      };
      const study = await run("study", input);
      expect(study).toEqual(operations.study(input));
      expect(await run("lookup", "rAma")).toEqual([]);
      expect(requests).toHaveLength(0);

      corrupt = true;
      await expect(run("lookup", "rāma")).rejects.toThrow(
        "Analysis unavailable",
      );
      corrupt = false;
      const records = await run("lookup", "rāma");
      expect(records).toHaveLength(17);
      expect(records[0]?.page).toBe("877,1");
      expect(await run("lookup", "rāma")).toEqual(records);
      expect(requests).toHaveLength(2);
      expect(requests[0]).toBe(requests[1]);

      const { reading, glosses } = await run("meanings", study.paths![0]!);
      expect(glosses.get("saṅgaḥ")?.text).toContain("clinging");
      expect(glosses.get("adhikāraḥ")).toEqual({
        lemma: "adhikāra",
        text: "authority",
      });
      expect([...glosses.values()].every(({ text }) => text.length <= 96)).toBe(
        true,
      );
      const entries = await run("lookup", "saṅga");
      expect(entries.some((entry) => entry.text.includes("association"))).toBe(
        true,
      );
      expect(
        entries.every((entry) => entry.text && !entry.text.includes("{{Lbody")),
      ).toBe(true);
      expect(reading.words.slice(0, 4).map((word) => word.form)).toEqual([
        "karmaṇi",
        "eva",
        "adhikāraḥ",
        "te",
      ]);
    } finally {
      worker.terminate();
    }
  } finally {
    await server.stop(true);
    await rm(dir, { recursive: true, force: true });
  }
});
