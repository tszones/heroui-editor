/** A button or a field inside the text, such as the language of a code block. */
export function controlOf(
  root: HTMLElement | null,
  target: EventTarget | null
): HTMLElement | null {
  if (!root || !(target instanceof HTMLElement) || target === root) return null;
  // A nested editor has keys of its own.
  if (target.closest('[data-lexical-editor]') !== root) return null;
  return target.isContentEditable ? null : target;
}
