import {
  $getNodeByKey,
  $isElementNode,
  type ElementNode,
  type LexicalEditor,
  type LexicalNode,
  type NodeKey,
} from 'lexical';
import { awaited } from './block-focus-new.ts';
import { definitionOf } from './block-node.ts';

export function focusOnceShown(editor: LexicalEditor, key: NodeKey): void {
  const node = $getNodeByKey(key);
  // A block with items shows its first item, and that is where writing starts.
  const item = definitionOf(node)?.item && $isElementNode(node);
  awaited.set(editor, (item && node.getFirstChild()?.getKey()) || key);
}

/** Puts the caret where writing goes on: an empty line, or the end. */
export function $enterText(node: ElementNode): void {
  const line = $emptyLine(node);
  if (line) line.selectStart();
  else node.selectEnd();
}

/** Puts the caret into a new block: its text, or a field drawn before that. */
export function $enterNewBlock(editor: LexicalEditor, node: LexicalNode): void {
  if ($isElementNode(node)) ($emptyLine(node) ?? node).selectStart();
  focusOnceShown(editor, node.getKey());
}

/** The first line where nothing is written yet. */
function $emptyLine(node: ElementNode): ElementNode | null {
  if (node.isEmpty()) return node;
  for (const child of node.getChildren()) {
    const line = $isElementNode(child) && $emptyLine(child);
    if (line) return line;
  }
  return null;
}
