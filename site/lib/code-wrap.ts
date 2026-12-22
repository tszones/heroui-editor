import { useSyncExternalStore } from 'react';

const storageKey = 'heroui-editor-wrap-code';
const listeners = new Set<() => void>();
let wrapped: boolean | undefined;

function read(): boolean {
  if (wrapped === undefined) {
    try {
      wrapped = localStorage.getItem(storageKey) === 'true';
    } catch {
      wrapped = false;
    }
  }
  return wrapped;
}

function setCodeWrap(next: boolean) {
  wrapped = next;
  try {
    localStorage.setItem(storageKey, String(next));
  } catch {
    // The choice still applies to this visit.
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** One choice for every code block, kept for the next visit. */
export function useCodeWrap() {
  const isWrapped = useSyncExternalStore(subscribe, read, () => false);
  return [isWrapped, setCodeWrap] as const;
}
