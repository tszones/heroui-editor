import {
  $isElementNode,
  type LexicalEditor,
  type LexicalNode,
  type NodeKey,
} from 'lexical';

/** A block just inserted from a menu. The caret goes into what comes first. */
const awaited = new WeakMap<LexicalEditor, NodeKey>();

export function focusOnceShown(editor: LexicalEditor, key: NodeKey): void {
  awaited.set(editor, key);
}

/** Puts the caret into a new block: its text, or a field drawn before that. */
export function $enterNewBlock(editor: LexicalEditor, node: LexicalNode): void {
  if ($isElementNode(node)) node.selectStart();
  focusOnceShown(editor, node.getKey());
}

export function focusIfNew(
  editor: LexicalEditor,
  key: NodeKey,
  element: HTMLElement
): void {
  if (awaited.get(editor) !== key) return;
  awaited.delete(editor);
  const field = element.querySelector<HTMLElement>(
    'input:not([type="hidden"]):not([disabled]), textarea:not([disabled])'
  );
  const text = element.querySelector('[data-block-content]');
  const isAfterText =
    field &&
    text &&
    text.compareDocumentPosition(field) & Node.DOCUMENT_POSITION_FOLLOWING;
  // The editor puts its caret back in this same task.
  if (field && !isAfterText) requestAnimationFrame(() => field.focus());
}
