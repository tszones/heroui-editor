import {
  $getNodeByKey,
  $isElementNode,
  type LexicalEditor,
  type LexicalNode,
  type NodeKey,
} from 'lexical';
import { definitionOf } from './block-node.ts';

/** A block just inserted from a menu. The caret goes into what comes first. */
const awaited = new WeakMap<LexicalEditor, NodeKey>();

export function focusOnceShown(editor: LexicalEditor, key: NodeKey): void {
  const node = $getNodeByKey(key);
  // A block with items shows its first item, and that is where writing starts.
  const item = definitionOf(node)?.item && $isElementNode(node);
  awaited.set(editor, (item && node.getFirstChild()?.getKey()) || key);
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
