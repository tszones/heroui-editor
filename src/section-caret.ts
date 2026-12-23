import { mergeRegister } from '@lexical/utils';
import {
  $getPreviousSelection,
  $getSelection,
  $hasUpdateTag,
  $isElementNode,
  $isRangeSelection,
  COLLABORATION_TAG,
  COMMAND_PRIORITY_LOW,
  type LexicalEditor,
  type LexicalNode,
  RootNode,
  SELECTION_CHANGE_COMMAND,
} from 'lexical';
import { registerLateTransform } from './late-transform.ts';
import { $isSplitBlockNode, type SplitBlockNode } from './split-block.ts';

/** Closed sections whose hidden text holds this node, innermost first. */
export function $closedAround(node: LexicalNode): SplitBlockNode[] {
  const closed: SplitBlockNode[] = [];
  let child = node;
  for (const parent of node.getParents()) {
    const hidden =
      $isSplitBlockNode(parent) &&
      !parent.isOpen() &&
      !child.is(parent.getFirstChild());
    if (hidden) closed.push(parent);
    child = parent;
  }
  return closed;
}

function $closedAtCaret(): SplitBlockNode[] {
  const selection = $getSelection();
  if (!$isRangeSelection(selection) || !selection.isCollapsed()) return [];
  return $closedAround(selection.anchor.getNode());
}

/** Moves a caret out of a closed section, onwards when it left the title. */
function $leaveClosedText(): boolean {
  const section = $closedAtCaret().at(-1);
  if (!section) return false;
  const title = section.getFirstChild();
  const previous = $getPreviousSelection();
  const from = $isRangeSelection(previous) ? previous.anchor.getNode() : null;
  const next = section.getNextSibling();
  if (from && title?.isParentOf(from) && $isElementNode(next))
    next.selectStart();
  else title?.selectEnd();
  return false;
}

/**
 * Keeps the caret in text the writer can see. Browsers step into the hidden
 * text of a closed section: Firefox with Ctrl+End, all of them with the arrow
 * keys. An edit that ends there, such as joining the line below, opens it.
 */
export function registerSectionCaret(editor: LexicalEditor): () => void {
  return mergeRegister(
    editor.registerCommand(
      SELECTION_CHANGE_COMMAND,
      $leaveClosedText,
      COMMAND_PRIORITY_LOW
    ),
    // The root is transformed after every edit, and not when a caret moves.
    registerLateTransform(editor, RootNode, () => {
      if ($hasUpdateTag(COLLABORATION_TAG)) return;
      for (const section of $closedAtCaret()) section.setOpen(true);
    })
  );
}
