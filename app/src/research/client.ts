import type { Input, Operation, Result } from "./operations";

/** A passage shares one lazy engine. Leaving it cancels pending work and releases the dictionary. */
export class ResearchWorker {
  private worker?: Worker;
  private nextId = 0;
  private pending = new Map<
    number,
    (reply: { failed?: boolean; value?: unknown }) => void
  >();

  stop = () => {
    this.worker?.terminate();
    this.worker = undefined;
    for (const settle of this.pending.values()) settle({ failed: true });
    this.pending.clear();
  };

  request<K extends Operation>(op: K, input: Input<K>): Promise<Result<K>> {
    return new Promise((resolve, reject) => {
      if (!this.worker) {
        const base = document.documentElement.dataset.base ?? "";
        this.worker = new Worker(base + "/_lite/research-worker.js");
        this.worker.onmessage = ({ data }) => {
          this.pending.get(data.id)?.(data);
          this.pending.delete(data.id);
        };
        this.worker.onerror = this.worker.onmessageerror = this.stop;
      }
      const id = ++this.nextId;
      this.pending.set(id, ({ failed, value }) =>
        failed
          ? reject(Error("Analysis unavailable"))
          : resolve(value as Result<K>),
      );
      this.worker.postMessage({ id, op, input });
    });
  }
}
