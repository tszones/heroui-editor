import { $isCodeNode } from '@lexical/code';
import { $getNodeByKey, type LexicalEditor, type NodeKey } from 'lexical';
import { $effectiveLook } from './block-style-dom.ts';

/** Keep the threshold here so line painting stays with the code highlighter. */
const foldAfterLines = 12;

export const foldListeners = new WeakMap<LexicalEditor, Set<() => void>>();

/** Folding is not an edit, so Lexical reports no mutation for it. */
function notifyCodeFold(editor: LexicalEditor): void {
  for (const listener of foldListeners.get(editor) ?? []) listener();
}

/** Unfolded blocks. A reading state, so it is not saved with the document. */
const unfolded = new WeakMap<LexicalEditor, Set<NodeKey>>();

function openBlocks(editor: LexicalEditor): Set<NodeKey> {
  const current = unfolded.get(editor) ?? new Set<NodeKey>();
  unfolded.set(editor, current);
  return current;
}

/** Folds the element when the switch is on, the code is long and not unfolded. */
export function $renderCodeFold(
  editor: LexicalEditor,
  key: NodeKey,
  code: HTMLElement
): void {
  const node = $getNodeByKey(key);
  const folds =
    $isCodeNode(node) &&
    $effectiveLook(node).options.fold === true &&
    node.getTextContent().split('\n').length > foldAfterLines;
  if (!folds) code.removeAttribute('data-code-fold');
  else
    code.setAttribute(
      'data-code-fold',
      openBlocks(editor).has(key) ? 'open' : 'closed'
    );
}

export function toggleCodeFold(
  editor: LexicalEditor,
  key: NodeKey,
  open: boolean
): void {
  const code = editor.getElementByKey(key);
  if (!code) return;
  if (open) openBlocks(editor).add(key);
  else openBlocks(editor).delete(key);
  if (code.hasAttribute('data-code-fold'))
    code.setAttribute('data-code-fold', open ? 'open' : 'closed');
  if (!open) code.scrollTop = 0;
  notifyCodeFold(editor);
}

/**
 * The browser scrolls a folded block when the caret or a search result goes
 * below the visible lines. Unfold it then, so nobody types in the dark.
 */
export function unfoldOnScroll(
  root: HTMLElement,
  unfold: (code: HTMLElement) => void
): () => void {
  const onScroll = ({ target }: Event) => {
    if (!(target instanceof HTMLElement) || target.scrollTop === 0) return;
    if (target.getAttribute('data-code-fold') === 'closed') unfold(target);
  };
  root.addEventListener('scroll', onScroll, { capture: true, passive: true });
  return () => root.removeEventListener('scroll', onScroll, { capture: true });
}
