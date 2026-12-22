import { $isListItemNode, $isListNode } from '@lexical/list';
import {
  $createParagraphNode,
  $getSelection,
  $isDecoratorNode,
  $isElementNode,
  $isParagraphNode,
  $isRangeSelection,
  COMMAND_PRIORITY_LOW,
  type ElementNode,
  INSERT_PARAGRAPH_COMMAND,
  KEY_BACKSPACE_COMMAND,
  type Klass,
  type LexicalEditor,
  type LexicalNode,
  mergeRegister,
  type RangeSelection,
} from 'lexical';

type Is = (node: LexicalNode | null | undefined) => node is ElementNode;

/** The caret with the block and the frame it is in. */
function $caretBlock(selection: RangeSelection, $is: Is) {
  let block: LexicalNode = selection.anchor.getNode();
  while (block.getParent() && !$is(block.getParent())) {
    const parent: LexicalNode | null = block.getParent();
    // A table cell or a block with text in between has the caret, not this one.
    if (!parent || ($isElementNode(parent) && parent.isShadowRoot()))
      return null;
    block = parent;
  }
  const frame = block.getParent();
  return $is(frame) ? { block, frame } : null;
}

/** Replaces a frame with the blocks inside it. */
function $unwrap(frame: ElementNode) {
  for (const child of frame.getChildren()) frame.insertBefore(child);
  frame.remove();
}

export function $isAtStart(
  selection: RangeSelection,
  block: LexicalNode
): boolean {
  if (selection.anchor.offset !== 0) return false;
  let node: LexicalNode | null = selection.anchor.getNode();
  while (node && !node.is(block)) {
    if (node.getPreviousSibling()) return false;
    node = node.getParent();
  }
  return true;
}

/** Backspace at the start takes the frame away and keeps the text. */
function $onBackspace($is: Is): boolean {
  const selection = $getSelection();
  if (!$isRangeSelection(selection) || !selection.isCollapsed()) return false;
  const found = $caretBlock(selection, $is);
  // A list first turns its item into a paragraph.
  if (!found || $isListNode(found.block) || found.block.getPreviousSibling())
    return false;
  if (!$isAtStart(selection, found.block)) return false;
  $unwrap(found.frame);
  return true;
}

/** Enter on an empty last line leaves the frame. */
function $onEnter($is: Is): boolean {
  const selection = $getSelection();
  if (!$isRangeSelection(selection) || !selection.isCollapsed()) return false;
  const found = $caretBlock(selection, $is);
  if (!found) return false;
  const { block, frame } = found;
  if (!$isParagraphNode(block) || !block.isEmpty()) return false;
  if (block.getNextSibling()) return false;
  if (!block.getPreviousSibling()) $unwrap(frame);
  else {
    frame.insertAfter(block);
    block.selectStart();
  }
  return true;
}

/** A frame always holds blocks: loose text gets a paragraph around it. */
export function $normalizeFrame(frame: ElementNode) {
  if (frame.isEmpty()) {
    frame.append($createParagraphNode());
    return;
  }
  let line = null;
  for (const child of frame.getChildren()) {
    const isBlock =
      ($isElementNode(child) || $isDecoratorNode(child)) && !child.isInline();
    if (isBlock && !$isListItemNode(child)) {
      line = null;
      continue;
    }
    if (!line) {
      line = $createParagraphNode();
      child.insertBefore(line);
    }
    line.append(child);
  }
}

/**
 * Keys of a block that frames other blocks, such as a callout. The caret stays
 * inside, and the same keys as in a list lead out of it.
 */
export function registerFrameKeys(
  editor: LexicalEditor,
  klass: Klass<LexicalNode>
): () => void {
  const $is: Is = (node): node is ElementNode =>
    $isElementNode(node) && node instanceof klass;
  return mergeRegister(
    editor.registerNodeTransform(klass, (node) => {
      if ($is(node)) $normalizeFrame(node);
    }),
    editor.registerCommand(
      KEY_BACKSPACE_COMMAND,
      (event) => {
        if (!$onBackspace($is)) return false;
        event.preventDefault();
        return true;
      },
      COMMAND_PRIORITY_LOW
    ),
    editor.registerCommand(
      INSERT_PARAGRAPH_COMMAND,
      () => $onEnter($is),
      COMMAND_PRIORITY_LOW
    )
  );
}
