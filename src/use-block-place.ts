import {
  $getNodeByKey,
  $getSelection,
  $isNodeSelection,
  $isRangeSelection,
  type LexicalEditor,
  type LexicalNode,
  type NodeKey,
} from 'lexical';
import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { $isItem } from './block-items.ts';
import { definitionOf } from './block-node.ts';
import type { ItemPlace } from './block-owner.ts';
import { $placeOf } from './block-place-of.ts';

/** `block`: selected as a whole. `inside`: the caret is in its text. */
type Focus = '' | 'block' | 'inside';

/** The innermost block shows its toolbar, and so does an item in it. */
function $hasToolbar(from: LexicalNode, key: NodeKey): boolean {
  const isItem = $isItem($getNodeByKey(key));
  const nearest = [from, ...from.getParents()].find(
    (node) => definitionOf(node)?.Toolbar && $isItem(node) === isItem
  );
  return nearest?.getKey() === key;
}

function $read(key: NodeKey): string {
  const { index, count, parentData } = $placeOf($getNodeByKey(key));
  const selection = $getSelection();
  let focus: Focus = '';
  let hasToolbar = false;
  if ($isNodeSelection(selection)) {
    if (selection.has(key)) focus = 'block';
    hasToolbar = focus === 'block' && selection._nodes.size === 1;
  } else if ($isRangeSelection(selection)) {
    const node = selection.anchor.getNode();
    const isHere = node.getKey() === key || node.getParentKeys().includes(key);
    if (isHere) focus = 'inside';
    hasToolbar = isHere && $hasToolbar(node, key);
  }
  return JSON.stringify({ focus, hasToolbar, index, count, parentData });
}

export interface BlockPlaceState extends ItemPlace {
  focus: Focus;
  hasToolbar: boolean;
}

/** Where the caret is in relation to a block, and where the block is. */
export function useBlockPlace(
  editor: LexicalEditor,
  key: NodeKey
): BlockPlaceState {
  const read = () => editor.getEditorState().read(() => $read(key));
  const place = useSyncExternalStore(
    useCallback((notify) => editor.registerUpdateListener(notify), [editor]),
    read,
    read
  );
  return useMemo(() => JSON.parse(place), [place]);
}
