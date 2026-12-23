import {
  $getSelection,
  $isRangeSelection,
  $isTextNode,
  COMMAND_PRIORITY_LOW,
  DELETE_CHARACTER_COMMAND,
  DELETE_LINE_COMMAND,
  DELETE_WORD_COMMAND,
  KEY_BACKSPACE_COMMAND,
  KEY_TAB_COMMAND,
  type LexicalEditor,
  type LexicalNode,
} from 'lexical';

import { laneIds } from './region-dom.ts';
import { registerSectionCaret } from './section-caret.ts';
import { registerSectionKeys } from './section-keys.ts';
import {
  $createSplitLaneNode,
  $isSplitBlockNode,
  $isSplitLaneNode,
  $splitLanes,
  SplitBlockNode,
  type SplitLaneNode,
} from './split-block.ts';
import { registerLaneLines } from './split-lane-lines.ts';

function $laneAt(node: LexicalNode | null): SplitLaneNode | null {
  for (
    let current: LexicalNode | null = node;
    current;
    current = current.getParent()
  ) {
    if ($isSplitLaneNode(current)) return current;
  }
  return null;
}

function $moveToLane(lane: SplitLaneNode, toEnd: boolean): boolean {
  const target = toEnd ? lane.getLastDescendant() : lane.getFirstDescendant();
  if (!target) return false;
  if ($isTextNode(target)) {
    const offset = toEnd ? target.getTextContentSize() : 0;
    target.select(offset, offset);
    return true;
  }
  if (toEnd) target.selectEnd();
  else target.selectStart();
  return true;
}

function $laneContext(): { lane: SplitLaneNode; block: SplitBlockNode } | null {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return null;
  const lane = $laneAt(selection.anchor.getNode());
  const block = lane?.getParent();
  if (!lane || !$isSplitBlockNode(block)) return null;
  return { lane, block };
}

/** True when the caret sits inside a split block's lane. */
export function $insideSplitLane(): boolean {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return false;
  return $laneAt(selection.anchor.getNode()) !== null;
}

/** Moves the caret into the next or previous lane. Must run inside an update. */
export function $moveBetweenLanes(direction: 'next' | 'previous'): boolean {
  const context = $laneContext();
  if (!context) return false;
  const lanes = $splitLanes(context.block);
  const index = lanes.indexOf(context.lane);
  const target = direction === 'next' ? lanes[index + 1] : lanes[index - 1];
  if (!target) return false;
  if (!context.block.isOpen()) context.block.setOpen(true);
  return $moveToLane(target, direction === 'previous');
}

/**
 * Backspace at the very start of a lane would merge the whole block away, so it
 * moves to the previous lane instead. Must run inside an update.
 */
export function $escapeLaneStart(): boolean {
  const selection = $getSelection();
  if (!$isRangeSelection(selection) || !selection.isCollapsed()) return false;
  if (selection.anchor.offset !== 0) return false;

  const context = $laneContext();
  if (!context) return false;
  if (context.lane.getFirstDescendant() !== selection.anchor.getNode()) {
    return false;
  }

  const lanes = $splitLanes(context.block);
  const previous = lanes[lanes.indexOf(context.lane) - 1];
  if (previous) $moveToLane(previous, true);
  return true;
}

/** True when the caret sits at the end of the lane's last text node. */
function $atLaneEnd(lane: SplitLaneNode): boolean {
  const selection = $getSelection();
  if (!$isRangeSelection(selection) || !selection.isCollapsed()) return false;
  const anchor = selection.anchor.getNode();
  if (anchor !== lane.getLastDescendant()) return false;
  return $isTextNode(anchor)
    ? selection.anchor.offset === anchor.getTextContentSize()
    : true;
}

/** Deleting at the edge of a lane moves the caret, and joins no lanes. */
function $keepLanes(isBackward: boolean): boolean {
  if (isBackward) return $escapeLaneStart();
  const context = $laneContext();
  if (!context || !$atLaneEnd(context.lane)) return false;
  const lanes = $splitLanes(context.block);
  const next = lanes[lanes.indexOf(context.lane) + 1];
  if (next && context.block.isOpen()) $moveToLane(next, false);
  return true;
}

/** Keeps lanes intact and routes Tab and Backspace through the helpers above. */
export function registerSplitBlock(editor: LexicalEditor): () => void {
  const ensureLanes = editor.registerNodeTransform(SplitBlockNode, (block) => {
    const lanes = $splitLanes(block);
    const expected = laneIds.slice(0, block.getLaneCount());
    for (const [index, id] of expected.entries()) {
      if (lanes.some((lane) => lane.__lane === id)) continue;
      block.splice(index, 0, [$createSplitLaneNode(id)]);
    }
  });

  const lines = registerLaneLines(editor);

  const tab = editor.registerCommand(
    KEY_TAB_COMMAND,
    (event) => {
      if (!$moveBetweenLanes(event.shiftKey ? 'previous' : 'next'))
        return false;
      event.preventDefault();
      return true;
    },
    COMMAND_PRIORITY_LOW
  );

  const backspace = editor.registerCommand(
    KEY_BACKSPACE_COMMAND,
    (event) => {
      if (!$escapeLaneStart()) return false;
      event.preventDefault();
      return true;
    },
    COMMAND_PRIORITY_LOW
  );

  // Forward delete at the lane end would merge the next lane into this one.
  // Whole words and lines do too, and phones send no key for Backspace.
  const deletes = [
    DELETE_CHARACTER_COMMAND,
    DELETE_WORD_COMMAND,
    DELETE_LINE_COMMAND,
  ].map((command) =>
    editor.registerCommand(command, $keepLanes, COMMAND_PRIORITY_LOW)
  );

  const sectionCaret = registerSectionCaret(editor);
  const sectionKeys = registerSectionKeys(editor);

  return () => {
    sectionCaret();
    sectionKeys();
    ensureLanes();
    lines();
    tab();
    backspace();
    for (const stop of deletes) stop();
  };
}
