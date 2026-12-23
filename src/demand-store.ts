import { connected, isOffline } from './online.ts';

/** `slow` follows `loading` once a person would wonder whether it worked. */
export type DemandStatus = 'loading' | 'slow' | 'failed';
export type DemandState<T> = { module: T } | { status: DemandStatus };

const noticeDelay = 400;

const stores = new Set<() => Promise<void>>();

/**
 * Downloads every part of the editor that otherwise arrives when it is needed,
 * for an app that has to work without a connection later. Resolves when all have
 * arrived or failed. Formulas and diagrams keep loading with the first one.
 */
export async function preloadEditor(): Promise<void> {
  await Promise.all([...stores].map((start) => start()));
}

/**
 * One module that is downloaded once somebody asks, as an external store React
 * can read during render. After a failure the next request tries again, and so
 * does the connection coming back. Webpack then downloads it again; a native
 * `import()` that broke off stays failed until the page reloads, in every
 * browser, so the notice names that way out too.
 */
export function demandStore<T>(load: () => Promise<T>) {
  const listeners = new Set<() => void>();
  const waiting: DemandState<T> = { status: 'loading' };
  let state: DemandState<T> = waiting;
  let pending: Promise<void> | null = null;
  let isWanted = false;

  const set = (next: DemandState<T>) => {
    state = next;
    for (const listener of listeners) listener();
  };
  const online = () => void start();
  const fail = () => {
    if (typeof window !== 'undefined')
      window.addEventListener('online', online, { once: true });
    set({ status: 'failed' });
  };
  const start = (): Promise<void> => {
    isWanted = true;
    if (pending) return pending;
    if ('module' in state) return Promise.resolve();
    if (isOffline()) {
      // Told afterwards: React may be reading the state right now.
      pending = Promise.resolve()
        .then(fail)
        .finally(() => {
          pending = null;
        });
      return pending;
    }
    const again = state !== waiting;
    if (again) set(waiting);
    const timer = setTimeout(() => set({ status: 'slow' }), noticeDelay);
    pending = (again ? connected().then(load) : load())
      .then((module) => set({ module }), fail)
      .finally(() => {
        pending = null;
        clearTimeout(timer);
      });
    return pending;
  };
  stores.add(start);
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
    isWanted: () => isWanted,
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

/** Once a part is there, however long that takes, or null when nobody waits. */
export function arrivalOf<T>(
  store: ReturnType<typeof demandStore<T>>
): Promise<void> | null {
  if (!store.isWanted() || 'module' in store.read()) return null;
  return new Promise((resolve) => {
    const stop = store.listen(() => {
      if (!('module' in store.read())) return;
      stop();
      resolve();
    });
  });
}
