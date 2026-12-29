import { operations, type Operation, type Input } from "./operations";

type Request = { id: number; op: Operation; input: Input<Operation> };
self.onmessage = async ({ data: { id, op, input } }: MessageEvent<Request>) => {
  try {
    const run = operations[op] as (arg: typeof input) => unknown;
    self.postMessage({ id, value: await run(input) });
  } catch {
    self.postMessage({ id, failed: true });
  }
};
