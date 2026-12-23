import {
  $getNodeByKey,
  $getRoot,
  $getSelection,
  $isRangeSelection,
  $isRootNode,
  type LexicalEditor,
  type LexicalNode,
} from 'lexical';
import { $isCommentMarkNode, type CommentMarkNode } from './comment-node.tsx';
import { $closedAround } from './section-caret.ts';
import { showSectionsAround } from './section-open.ts';
import { $walkNodes } from './selection-text.ts';

interface ActiveCommentState {
  id: string | null;
  listeners: Set<() => void>;
}

const states = new WeakMap<LexicalEditor, ActiveCommentState>();

function stateOf(editor: LexicalEditor): ActiveCommentState {
  let state = states.get(editor);
  if (!state) {
    state = { id: null, listeners: new Set() };
    states.set(editor, state);
  }
  return state;
}

export function getActiveComment(editor: LexicalEditor): string | null {
  return stateOf(editor).id;
}

export function subscribeActiveComment(
  editor: LexicalEditor,
  listener: () => void
): () => void {
  const state = stateOf(editor);
  state.listeners.add(listener);
  return () => {
    state.listeners.delete(listener);
  };
}

function paintActiveComment(editor: LexicalEditor, activeId: string | null) {
  if (typeof document === 'undefined') return;
  const root = editor.getRootElement();
  if (!root) return;
  for (const element of root.querySelectorAll<HTMLElement>(
    '[data-heroui-comment-id]'
  )) {
    if (activeId && element.dataset.herouiCommentId === activeId) {
      element.dataset.active = 'true';
    } else {
      delete element.dataset.active;
    }
  }
}

export function setActiveComment(
  editor: LexicalEditor,
  activeId: string | null
): void {
  const state = stateOf(editor);
  if (state.id === activeId) {
    paintActiveComment(editor, activeId);
    return;
  }
  state.id = activeId;
  paintActiveComment(editor, activeId);
  for (const listener of state.listeners) listener();
}

/** Must run inside a read: the thread under the current caret/selection. */
export function $activeCommentId(): string | null {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return null;
  for (const point of [selection.anchor, selection.focus]) {
    let node: LexicalNode | null = point.getNode();
    while (node && !$isRootNode(node)) {
      if ($isCommentMarkNode(node)) return node.getThread().id || null;
      node = node.getParent();
    }
  }
  return null;
}

function $findCommentMark(threadId: string): CommentMarkNode | null {
  let found: CommentMarkNode | null = null;
  $walkNodes($getRoot(), (node) => {
    if (found || !$isCommentMarkNode(node)) return;
    if (node.getThread().id === threadId) found = node;
  });
  return found;
}

/** Selects the first anchor of a thread, scrolls it into view and activates it. */
export function focusCommentThread(
  editor: LexicalEditor,
  threadId: string
): boolean {
  const key = editor
    .getEditorState()
    .read(() => $findCommentMark(threadId)?.getKey() ?? null);
  if (!key) return false;
  showSectionsAround(editor, key);
  editor.update(
    () => {
      const node = $getNodeByKey(key);
      if (!$isCommentMarkNode(node)) return;
      if (editor.isEditable())
        for (const section of $closedAround(node)) section.setOpen(true);
      node.selectStart();
    },
    { tag: 'heroui-editor:comment-focus' }
  );
  editor.getElementByKey(key)?.scrollIntoView({ block: 'center' });
  setActiveComment(editor, threadId);
  editor.focus();
  return true;
}
