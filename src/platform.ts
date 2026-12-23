import { IS_ANDROID, IS_CHROME } from 'lexical';
import { useSyncExternalStore } from 'react';

const subscribe = () => () => undefined;

export function isApplePlatform(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    /Mac|iPhone|iPad|iPod/.test(navigator.platform)
  );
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

/**
 * Chrome on Android in "Desktop site" mode, the default on tablets. The user
 * agent says desktop Linux; the ARM platform and the finger give it away.
 */
export function isAndroidDesktopSite(): boolean {
  return (
    !IS_ANDROID &&
    IS_CHROME &&
    /Linux (arm|aarch)/.test(navigator.platform) &&
    isTouchScreen()
  );
}

/** False on the server, so shortcut labels hydrate without a mismatch. */
export function useApplePlatform(): boolean {
  return useSyncExternalStore(subscribe, isApplePlatform, () => false);
}

const phoneQuery = '(max-width: 639px)';

function watchPhone(notify: () => void) {
  const query = window.matchMedia(phoneQuery);
  query.addEventListener('change', notify);
  return () => query.removeEventListener('change', notify);
}

export const isPhoneLayout = (): boolean =>
  window.matchMedia(phoneQuery).matches;

/** True where menus come from the bottom edge instead of floating. */
export function usePhoneLayout(): boolean {
  return useSyncExternalStore(watchPhone, isPhoneLayout, () => false);
}

/** A context menu asked for by a finger. Older Firefox does not say, so guess. */
export function isLongPress(event: MouseEvent): boolean {
  if ('pointerType' in event && event.pointerType)
    return event.pointerType === 'touch';
  return isTouchScreen();
}
