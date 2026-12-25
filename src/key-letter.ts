import { isComposingKey } from './ime.ts';

type KeyPress = Pick<KeyboardEvent, 'key'> & { code?: string };

/**
 * The letter a shortcut goes by. Where a key types no Latin letter, as on Arabic,
 * Russian and Greek keyboards or with Option on a Mac, its place counts. Where
 * it types one, that one counts, also in another place, as on French keyboards.
 */
export function letterOf({ key, code = '' }: KeyPress): string {
  const place = /^Key([A-Z])$/.exec(code)?.[1].toLowerCase();
  // An Arabic keyboard has these signs on letters, with Shift.
  const isPlace = /^[[\]{}~]$/.test(key) || !/^[\x20-\x7e]$/.test(key);
  return place && isPlace ? place : key.toLowerCase();
}

/** Alt, Shift and a letter, for the few shortcuts that have no Control. */
export const isAltShift = (
  event: Pick<
    KeyboardEvent,
    'altKey' | 'code' | 'ctrlKey' | 'key' | 'metaKey' | 'shiftKey'
  > &
    Partial<Pick<KeyboardEvent, 'isComposing' | 'keyCode'>>,
  letter: string
): boolean =>
  event.altKey &&
  event.shiftKey &&
  !isComposingKey(event) &&
  !event.ctrlKey &&
  !event.metaKey &&
  letterOf(event) === letter;
