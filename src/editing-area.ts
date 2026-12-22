/**
 * True for the element the writer types in. The caption of an image is an
 * editing area of its own inside the document, so it has focus instead of the
 * root. A text field inside a block is neither.
 */
export function isEditingArea(
  root: HTMLElement,
  target: EventTarget | null
): boolean {
  if (target === root) return true;
  return (
    target instanceof HTMLElement &&
    target.hasAttribute('data-lexical-slot') &&
    root.contains(target)
  );
}
