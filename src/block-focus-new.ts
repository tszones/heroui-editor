import type { LexicalEditor, NodeKey } from 'lexical';

/** A block just inserted from a menu. The caret goes into what comes first. */
export const awaited = new WeakMap<LexicalEditor, NodeKey>();

export function focusIfNew(
  editor: LexicalEditor,
  key: NodeKey,
  element: HTMLElement
): void {
  if (awaited.get(editor) !== key) return;
  awaited.delete(editor);
  const fields = element.querySelectorAll<HTMLElement>(
    'input:not([type="hidden"], [type="checkbox"], [type="radio"], [disabled]), textarea:not([disabled])'
  );
  const field = Array.from(fields).find(
    (entry) => !entry.closest('[data-block-toolbar]')
  );
  const text = element.querySelector('[data-block-content]');
  const isAfterText =
    field &&
    text &&
    text.compareDocumentPosition(field) & Node.DOCUMENT_POSITION_FOLLOWING;
  // The editor puts its caret back in this same task.
  if (field && !isAfterText) requestAnimationFrame(() => field.focus());
}
