/**
 * Whether a download can only fail. A browser remembers a failed `import()`
 * until the page reloads, so one that is not tried is one that can still work.
 * A page with a service worker may have the file at hand all the same.
 */
export const isOffline = () =>
  typeof navigator !== 'undefined' &&
  navigator.onLine === false &&
  !navigator.serviceWorker?.controller;

/** Downloads now, or as soon as there is a connection. */
export function onceOnline<T>(load: () => Promise<T>): Promise<T> {
  if (!isOffline()) return load();
  return new Promise((resolve, reject) => {
    const online = () => onceOnline(load).then(resolve, reject);
    window.addEventListener('online', online, { once: true });
  });
}
