import {
  $createNodeSelection,
  $getSelection,
  $isElementNode,
  $isNodeSelection,
  $isRangeSelection,
  $isTextNode,
  $setSelection,
  COMMAND_PRIORITY_LOW,
  DELETE_CHARACTER_COMMAND,
  KEY_DOWN_COMMAND,
  type LexicalEditor,
  type LexicalNode,
  mergeRegister,
} from 'lexical';
import { announce } from './announce.ts';
import { localeOf } from './announcer.ts';
import { isComposingKey } from './ime.ts';
import { $isInlineNode, type InlineNode, inlineOf } from './inline-node.tsx';
import { inlineSession } from './inline-session.ts';
import { inlineName } from './inline-text.ts';
import { isApplePlatform } from './platform.ts';

function $selected(): InlineNode | null {
  const selection = $getSelection();
  const nodes = $isNodeSelection(selection) ? selection.getNodes() : [];
  const [node] = nodes;
  return nodes.length === 1 && $isInlineNode(node) ? node : null;
}

/** What the next Backspace or Delete would take away. */
function $besideCaret(isBackward: boolean): LexicalNode | null {
  const selection = $getSelection();
  if (!$isRangeSelection(selection) || !selection.isCollapsed()) return null;
  const { offset } = selection.anchor;
  const node = selection.anchor.getNode();
  if ($isElementNode(node))
    return node.getChildAtIndex(isBackward ? offset - 1 : offset);
  if (!$isTextNode(node)) return null;
  if (isBackward) return offset === 0 ? node.getPreviousSibling() : null;
  return offset === node.getTextContentSize() ? node.getNextSibling() : null;
}

/** The first press selects it, the second one deletes it. */
function $selectFirst(isBackward: boolean): boolean {
  const node = $besideCaret(isBackward);
  if (!$isInlineNode(node)) return false;
  const selection = $createNodeSelection();
  selection.add(node.getKey());
  $setSelection(selection);
  return true;
}

/** Enter opens the panel. Letters, Home and End go on from behind it. */
function $onKey(editor: LexicalEditor, event: KeyboardEvent): boolean {
  const node = $selected();
  if (!node) return false;
  const isMoving = event.key === 'Home' || event.key === 'End';
  if (isMoving) node.selectNext(0, 0);
  if (event.ctrlKey || event.metaKey) return false;
  if (event.altKey && !isApplePlatform()) return false;
  if (event.key === 'Enter' && !isComposingKey(event)) {
    event.preventDefault();
    const { Panel } = inlineOf(node) ?? {};
    if (Panel) inlineSession(editor).set({ open: node.getKey() });
    return true;
  }
  const isAccent = event.key === 'Dead';
  if (event.key.length === 1 || isAccent || isComposingKey(event))
    node.selectNext(0, 0);
  return false;
}

export function registerInlineKeys(editor: LexicalEditor): () => void {
  const session = inlineSession(editor);
  return mergeRegister(
    editor.registerCommand(
      DELETE_CHARACTER_COMMAND,
      $selectFirst,
      COMMAND_PRIORITY_LOW
    ),
    editor.registerCommand(
      KEY_DOWN_COMMAND,
      (event) => editor.isEditable() && $onKey(editor, event),
      COMMAND_PRIORITY_LOW
    ),
    editor.registerUpdateListener(({ editorState }) => {
      const node = editorState.read($selected);
      const key = node?.getKey() ?? null;
      const { open, selected } = session.read();
      const isGone = open !== null && !editorState._nodeMap.has(open);
      session.set({ selected: key, ...(isGone && { open: null }) });
      const definition = inlineOf(node);
      if (node && definition && key !== selected)
        announce(editor, inlineName(definition, node.__data, localeOf(editor)));
    })
  );
}
