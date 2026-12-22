/** `slow` follows `loading` once a person would wonder whether it worked. */
export type DemandStatus = 'loading' | 'slow' | 'failed';
export type DemandState<T> = { module: T } | { status: DemandStatus };

const noticeDelay = 400;

/**
 * One module that is downloaded once somebody asks, as an external store React
 * can read during render. After a failure the next request tries again. Webpack
 * then downloads it again; a native `import()` stays failed until the page
 * reloads, in every browser, so the notice names that way out too.
 */
export function demandStore<T>(load: () => Promise<T>) {
  const listeners = new Set<() => void>();
  const waiting: DemandState<T> = { status: 'loading' };
  let state: DemandState<T> = waiting;
  let pending: Promise<void> | null = null;

  const set = (next: DemandState<T>) => {
    state = next;
    for (const listener of listeners) listener();
  };
  const start = (): Promise<void> => {
    if (pending) return pending;
    if ('module' in state) return Promise.resolve();
    if (state !== waiting) set(waiting);
    const timer = setTimeout(() => set({ status: 'slow' }), noticeDelay);
    pending = load()
      .then(
        (module) => set({ module }),
        () => set({ status: 'failed' })
      )
      .finally(() => {
        pending = null;
        clearTimeout(timer);
      });
    return pending;
  };
  const listen = (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };
  return {
    /** Waits without asking for the download. */
    listen,
    read: () => state,
    /** Nothing is downloaded while a page renders on the server. */
    readOnServer: () => waiting,
    start,
    /** Asks for the download because something wants to render it now. */
    subscribe: (listener: () => void) => {
      const stop = listen(listener);
      void start();
      return stop;
    },
    /**
     * Asks ahead of need. Never retries: the pointer reaching the failure notice
     * would otherwise replace the notice under it, again and again.
     */
    warm: () => {
      if (!('status' in state && state.status === 'failed')) void start();
    },
  };
}
