/** Browser adapter: system color scheme and cross-tab storage events. */

import { THEME_STORAGE_KEY } from './theme.ts';
import { CUSTOM_THEME_STORAGE_KEY } from './theme-editor-state.ts';
import { listenStorage } from './theme-storage.ts';

export function systemPrefersDark(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  );
}

export function listenForSelectionChanges(
  onStorage: () => void,
  onScheme: () => void
): () => void {
  if (typeof window === 'undefined') return () => undefined;
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  const detachStorage = listenStorage(THEME_STORAGE_KEY, onStorage);
  const onMedia = () => onScheme();
  media.addEventListener('change', onMedia);
  return () => {
    detachStorage();
    media.removeEventListener('change', onMedia);
  };
}

export function listenForCustomChanges(onStorage: () => void): () => void {
  return listenStorage(CUSTOM_THEME_STORAGE_KEY, onStorage);
}

export function createListenerSet(attach: () => () => void) {
  const listeners = new Set<() => void>();
  let detach: (() => void) | undefined;
  return {
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      detach ??= attach();
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0 && detach) {
          detach();
          detach = undefined;
        }
      };
    },
    notify(): void {
      for (const listener of listeners) listener();
    },
  };
}
