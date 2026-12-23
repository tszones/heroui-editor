/**
 * Whether a download can only fail. A browser remembers a failed `import()`
 * until the page reloads, so one that is not tried is one that can still work.
 * A page with a service worker may have the file at hand all the same.
 */
export const isOffline = () =>
  typeof navigator !== 'undefined' &&
  navigator.onLine === false &&
  !navigator.serviceWorker?.controller;

const pause = (time: number) =>
  new Promise((resolve) => setTimeout(resolve, time));

/** A file of the page itself. */
const ownFile = () =>
  [...document.scripts].find(({ src }) => src.startsWith(location.origin))
    ?.src ?? location.href;

let asking: Promise<void> | null = null;

/**
 * Resolves once a request gets through. The browser says "online" before that,
 * and an `import()` that is too early stays failed. A page that forbids the
 * question gets its answer after a few seconds.
 */
export function connected(): Promise<void> {
  asking ??= (async () => {
    for (const time of [0, 500, 1500, 3000]) {
      await pause(time);
      if (isOffline()) break;
      const options = { method: 'HEAD', mode: 'no-cors', cache: 'no-store' };
      const answer = fetch(ownFile(), options as RequestInit);
      if (await answer.then(Boolean, () => false)) break;
    }
    if (isOffline()) throw new Error('No connection');
  })().finally(() => {
    asking = null;
  });
  return asking;
}
