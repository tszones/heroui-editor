import {
  $getNodeByKey,
  $getSelection,
  $isRangeSelection,
  type LexicalEditor,
  type NodeKey,
} from 'lexical';
import { $readBlockLook } from './block-style-state.ts';
import {
  $codeParts,
  $isCodeGroupNode,
  type CodeGroupNode,
} from './code-group-node.ts';

/** Shown part by group. A reading state, so it is not saved. */
const shownParts = new WeakMap<LexicalEditor, Map<NodeKey, NodeKey>>();
export const listeners = new WeakMap<LexicalEditor, Set<() => void>>();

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

export function showPart(editor: LexicalEditor, group: NodeKey, part: NodeKey) {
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

export function $tabs(editor: LexicalEditor, key: NodeKey): CodeTab[] {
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
