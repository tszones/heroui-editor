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
