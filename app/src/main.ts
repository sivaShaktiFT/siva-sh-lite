import assert from "node:assert/strict";
import { join } from "node:path";
import { serveReader } from "./local/server";
import { readLibrary } from "./data/snapshot";

const args = process.argv.slice(2).filter((s) => s !== "--");
const port =
  args.length === 0 ? 3210 : Number(args[0]?.match(/^--port=(\d{1,5})$/)?.[1]);
assert(
  args.length <= 1 && Number.isInteger(port) && port <= 65535,
  "Use --port=3210 or --port=0 for an available port",
);
await serveReader(
  async () => readLibrary(join(import.meta.dir, "../../sangrah")),
  port,
);
