import type { LexicalNode } from 'lexical';
import { isColumnLayout, laneIds } from './region-dom.ts';
import {
  $createSplitLaneNode,
  $isSplitBlockNode,
  $isSplitLaneNode,
  $splitLanes,
  SplitBlockNode,
  SplitLaneNode,
} from './split-block.ts';

export const mostColumns = laneIds.length;

/** Columns that can be added and taken away, unlike the front and the back. */
export function $isColumns(
  node: LexicalNode | null | undefined
): node is SplitBlockNode {
  return $isSplitBlockNode(node) && isColumnLayout(node.getLayout());
}

/** Names the lanes after their order. */
function $settleLanes(columns: SplitBlockNode): void {
  const lanes = $splitLanes(columns);
  columns.setLaneCount(lanes.length);
  for (const [index, lane] of lanes.entries())
    if (lane.__lane !== laneIds[index])
      lane.getWritable().__lane = laneIds[index];
}

/**
 * An empty column beside `target`: a column of its set, or a block that starts
 * a new set. Null when the set is full.
 */
export function $addColumn(
  target: LexicalNode,
  side: 'start' | 'end'
): SplitLaneNode | null {
  const lane = $createSplitLaneNode('first');
  const set = $isSplitLaneNode(target) ? target.getParent() : null;
  if (!$isSplitLaneNode(target)) {
    const columns = new SplitBlockNode(undefined, 'sideBySide');
    const own = new SplitLaneNode();
    target.insertBefore(columns, false);
    own.append(target);
    columns.append(...(side === 'start' ? [lane, own] : [own, lane]));
    $settleLanes(columns);
    return lane;
  }
  if (!$isColumns(set) || $splitLanes(set).length >= mostColumns) return null;
  if (side === 'start') target.insertBefore(lane, false);
  else target.insertAfter(lane, false);
  $settleLanes(set);
  return lane;
}

/** Removes a column without blocks. A last one left over dissolves. */
export function $removeColumn(lane: SplitLaneNode): void {
  const columns = lane.getParent();
  if (!$isColumns(columns)) return;
  lane.remove(true);
  const rest = $splitLanes(columns);
  if (rest.length > 1) {
    $settleLanes(columns);
    return;
  }
  for (const block of rest.flatMap((last) => last.getChildren()))
    columns.insertBefore(block, false);
  columns.remove(true);
}
