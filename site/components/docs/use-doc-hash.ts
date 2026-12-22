import { useSyncExternalStore } from 'react';

/**
 * The docs shell resolves fragments from `window.location.hash`. Plain anchor
 * links emit `hashchange`, history traversal emits `popstate`, and wouter's
 * patched `history.pushState`/`replaceState` emit matching window events. None
 * of those change wouter's pathname snapshot when only the hash differs, so the
 * shell subscribes to them directly.
 */
const HASH_EVENTS = [
  'hashchange',
  'popstate',
  'pushState',
  'replaceState',
] as const;

function subscribe(onChange: () => void) {
  for (const event of HASH_EVENTS) window.addEventListener(event, onChange);
  return () => {
    for (const event of HASH_EVENTS)
      window.removeEventListener(event, onChange);
  };
}

const getSnapshot = () => window.location.hash;
const getServerSnapshot = () => '';

export function useDocHash(): string {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
