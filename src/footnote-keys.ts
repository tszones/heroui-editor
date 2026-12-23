import {
  $getSelection,
  $isNodeSelection,
  COMMAND_PRIORITY_LOW,
  DELETE_CHARACTER_COMMAND,
  KEY_DOWN_COMMAND,
  type LexicalEditor,
  type LexicalNode,
  mergeRegister,
} from 'lexical';
import { $isFootnoteNode, type FootnoteNode } from './footnote-node.tsx';
import { openFootnote } from './footnote-session.ts';
import { isComposingKey } from './ime.ts';

function $selectedFootnote(): FootnoteNode | null {
  const selection = $getSelection();
  const nodes: LexicalNode[] = $isNodeSelection(selection)
    ? selection.getNodes()
    : [];
  const [node] = nodes;
  return nodes.length === 1 && $isFootnoteNode(node) ? node : null;
}

function $onKey(editor: LexicalEditor, event: KeyboardEvent): boolean {
  const node = $selectedFootnote();
  if (!node) return false;
  if (event.key === 'Home' || event.key === 'End') node.selectNext(0, 0);
  if (event.ctrlKey || event.metaKey || event.altKey) return false;
  if (event.key === 'Enter' && !isComposingKey(event)) {
    event.preventDefault();
    openFootnote(editor, node.getKey());
    return true;
  }
  if (event.key.length === 1 || isComposingKey(event)) node.selectNext(0, 0);
  return false;
}

function $deleteSelected(): boolean {
  const node = $selectedFootnote();
  if (!node) return false;
  node.selectNext(0, 0);
  node.remove();
  return true;
}

/** Enter opens the panel of a selected footnote; Backspace removes it. */
export function registerFootnoteKeys(editor: LexicalEditor): () => void {
  return mergeRegister(
    editor.registerCommand(
      KEY_DOWN_COMMAND,
      (event) => editor.isEditable() && $onKey(editor, event),
      COMMAND_PRIORITY_LOW
    ),
    editor.registerCommand(
      DELETE_CHARACTER_COMMAND,
      () => editor.isEditable() && $deleteSelected(),
      COMMAND_PRIORITY_LOW
    )
  );
}
