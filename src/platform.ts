import { useSyncExternalStore } from 'react';

const subscribe = () => () => undefined;

export function isApplePlatform(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    /Mac|iPhone|iPad|iPod/.test(navigator.platform)
  );
}

/** False on the server, so shortcut labels hydrate without a mismatch. */
export function useApplePlatform(): boolean {
  return useSyncExternalStore(subscribe, isApplePlatform, () => false);
}
