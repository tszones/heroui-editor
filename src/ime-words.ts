import { IS_ANDROID } from 'lexical';
import { isAndroidDesktopSite } from './phone.ts';

/**
 * Android keyboards compose every word, also English ones, so a menu that
 * waits for the composition to end never follows what is typed.
 */
export function composesEveryWord(): boolean {
  return IS_ANDROID || isAndroidDesktopSite();
}
