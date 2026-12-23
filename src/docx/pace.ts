/** How long the page may wait before it can answer a click, in ms. */
const slice = 12;

/** Lets the page breathe while a long document is read. */
export interface Pace {
  /** Cheap enough to ask in every round of a loop. */
  due(): boolean;
  rest(): Promise<void>;
}

export function makePace(signal?: AbortSignal): Pace {
  let started = performance.now();
  return {
    due: () => performance.now() - started > slice,
    async rest() {
      signal?.throwIfAborted();
      await new Promise((resolve) => setTimeout(resolve, 0));
      signal?.throwIfAborted();
      started = performance.now();
    },
  };
}
