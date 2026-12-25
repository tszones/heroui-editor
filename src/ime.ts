/**
 * A Korean keyboard keeps the last syllable open until the next key, and shows
 * nothing to choose from. What it has written so far is already the word.
 */
export const isWrittenKorean = (text: string): boolean =>
  /\p{Script=Hangul}$/u.test(text);

/** True when a keyboard event belongs to an active IME composition. */
export function isComposingKey(event: {
  isComposing?: boolean;
  nativeEvent?: { isComposing?: boolean; keyCode?: number };
  keyCode?: number;
}): boolean {
  return Boolean(
    event.isComposing ||
    event.nativeEvent?.isComposing ||
    event.nativeEvent?.keyCode === 229 ||
    event.keyCode === 229
  );
}
