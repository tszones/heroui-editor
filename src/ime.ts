import { IS_ANDROID } from 'lexical';
import { isAndroidDesktopSite } from './platform.ts';

/**
 * Android keyboards compose every word, also English ones, so a menu that
 * waits for the composition to end never follows what is typed.
 */
export function composesEveryWord(): boolean {
  return IS_ANDROID || isAndroidDesktopSite();
}

/** True when a keyboard event belongs to an active IME composition. */
export function isComposingKey(event: {
  nativeEvent?: { isComposing?: boolean; keyCode?: number };
  keyCode?: number;
}): boolean {
  return Boolean(
    event.nativeEvent?.isComposing ||
      event.nativeEvent?.keyCode === 229 ||
      event.keyCode === 229
  );
}
