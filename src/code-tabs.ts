import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import {
  $getNodeByKey,
  $getSelection,
  $isRangeSelection,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
  type NodeKey,
  SKIP_DOM_SELECTION_TAG,
} from 'lexical';
import { useCallback, useRef, useSyncExternalStore } from 'react';
import { $readBlockLook } from './block-style-state.ts';
import {
  $addCodePart,
  $codeParts,
  $isCodeGroupNode,
  type CodeGroupNode,
} from './code-group-node.ts';

/** Shown part by group. A reading state, so it is not saved. */
const shownParts = new WeakMap<LexicalEditor, Map<NodeKey, NodeKey>>();
const listeners = new WeakMap<LexicalEditor, Set<() => void>>();

function shownIn(editor: LexicalEditor): Map<NodeKey, NodeKey> {
  const current = shownParts.get(editor) ?? new Map<NodeKey, NodeKey>();
  shownParts.set(editor, current);
  return current;
}

function $shownPart(editor: LexicalEditor, group: CodeGroupNode): NodeKey {
  const keys = $codeParts(group).map((part) => part.getKey());
  const shown = shownIn(editor).get(group.getKey());
  return shown && keys.includes(shown) ? shown : (keys[0] ?? '');
}

/** Marks the part to show. Without tabs every part is visible. */
export function $renderCodeTabs(
  editor: LexicalEditor,
  group: CodeGroupNode,
  element: HTMLElement,
  tabs: boolean
): void {
  element.toggleAttribute('data-code-tabs', tabs);
  const shown = $shownPart(editor, group);
  for (const part of $codeParts(group)) {
    const code = editor.getElementByKey(part.getKey());
    if (tabs && part.getKey() === shown)
      code?.setAttribute('data-code-tab', 'active');
    else code?.removeAttribute('data-code-tab');
  }
}

function showPart(editor: LexicalEditor, group: NodeKey, part: NodeKey) {
  shownIn(editor).set(group, part);
  editor.getEditorState().read(() => {
    const node = $getNodeByKey(group);
    const element = editor.getElementByKey(group);
    if ($isCodeGroupNode(node) && element?.hasAttribute('data-code-tabs'))
      $renderCodeTabs(editor, node, element, true);
  });
  for (const listener of listeners.get(editor) ?? []) listener();
}

/** Undo, search and the arrow keys can put the caret in a hidden part. */
export function registerCodeTabs(editor: LexicalEditor): () => void {
  return editor.registerUpdateListener(({ editorState }) => {
    const hidden = editorState.read(() => {
      const selection = $getSelection();
      if (!$isRangeSelection(selection)) return null;
      const node = selection.anchor.getNode();
      const part = [node, ...node.getParents()].find((item) =>
        $isCodeGroupNode(item.getParent())
      );
      const group = part?.getParent();
      if (!part || !$isCodeGroupNode(group)) return null;
      if ($shownPart(editor, group) === part.getKey()) return null;
      return { group: group.getKey(), part: part.getKey() };
    });
    if (hidden) showPart(editor, hidden.group, hidden.part);
  });
}

export interface CodeTab {
  key: NodeKey;
  caption: string;
  language: string | null;
  isActive: boolean;
}

function $tabs(editor: LexicalEditor, key: NodeKey): CodeTab[] {
  const group = $getNodeByKey(key);
  if (!$isCodeGroupNode(group)) return [];
  const shown = $shownPart(editor, group);
  return $codeParts(group).map((part) => ({
    key: part.getKey(),
    caption: $readBlockLook(part).caption,
    language: part.getLanguage() ?? null,
    isActive: part.getKey() === shown,
  }));
}

/** The code blocks of a group, for a header that switches between them. */
export function useCodeTabs(groupKey: NodeKey) {
  const [editor] = useLexicalComposerContext();
  const cache = useRef<{ id: string; tabs: CodeTab[] }>({ id: '', tabs: [] });
  const read = useCallback(() => {
    const tabs = editor.getEditorState().read(() => $tabs(editor, groupKey));
    const id = JSON.stringify(tabs);
    if (cache.current.id !== id) cache.current = { id, tabs };
    return cache.current.tabs;
  }, [editor, groupKey]);
  const subscribe = useCallback(
    (notify: () => void) => {
      const own = listeners.get(editor) ?? new Set();
      listeners.set(editor, own.add(notify));
      const stop = editor.registerUpdateListener(notify);
      return () => {
        own.delete(notify);
        stop();
      };
    },
    [editor]
  );
  const tabs = useSyncExternalStore(subscribe, read, read);
  const select = (key: NodeKey) => {
    showPart(editor, groupKey, key);
    if (!editor.isEditable()) return;
    editor.update(
      () => {
        const part = $getNodeByKey(key);
        if (part) part.selectStart();
      },
      { tag: SKIP_DOM_SELECTION_TAG }
    );
  };
  const add = () =>
    editor.update(
      () => {
        const group = $getNodeByKey(groupKey);
        if ($isCodeGroupNode(group)) $addCodePart(group).selectStart();
      },
      { tag: HISTORY_PUSH_TAG }
    );
  const remove = (key: NodeKey) =>
    editor.update(
      () => {
        const group = $getNodeByKey(groupKey);
        if (!$isCodeGroupNode(group)) return;
        const parts = $codeParts(group);
        const index = parts.findIndex((part) => part.getKey() === key);
        const next = parts[index + 1] ?? parts[index - 1];
        if (index < 0 || !next) return;
        next.selectStart();
        parts[index].remove();
      },
      { tag: HISTORY_PUSH_TAG }
    );
  return { tabs, select, add, remove };
}
