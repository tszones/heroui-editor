import { connected, isOffline } from './online.ts';

/** Downloads now, or as soon as there is a connection. */
export function onceOnline<T>(load: () => Promise<T>): Promise<T> {
  if (!isOffline()) return load();
  return new Promise((resolve, reject) => {
    const online = () =>
      connected()
        .then(load, () => onceOnline(load))
        .then(resolve, reject);
    window.addEventListener('online', online, { once: true });
  });
}
