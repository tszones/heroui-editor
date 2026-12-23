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

/**
 * Command on Apple devices, where Control moves the caret, and Control
 * everywhere else.
 */
export function hasCommandKey({
  ctrlKey,
  metaKey,
}: Pick<KeyboardEvent, 'ctrlKey' | 'metaKey'>): boolean {
  return isApplePlatform() ? metaKey && !ctrlKey : ctrlKey && !metaKey;
}

/**
 * The main pointer is a finger. Older Chrome calls a screen that also takes a
 * pen `pointer: fine`, but still knows that nothing can hover. A computer
 * without a mouse cannot hover either, and has no pointer at all.
 */
export function isTouchScreen(): boolean {
  return window.matchMedia(
    '(pointer: coarse), (pointer: fine) and (hover: none)'
  ).matches;
}
