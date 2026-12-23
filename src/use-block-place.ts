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
import { $isBlankItem } from './block-blank.ts';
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

function $read(key: NodeKey, forReaders: boolean): BlockPlaceState {
  const block = $getNodeByKey(key);
  const place = $placeOf(block, forReaders);
  const isHidden = forReaders && $isBlankItem(block);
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
  return { focus, hasToolbar, isHidden, ...place };
}

export interface BlockPlaceState extends ItemPlace {
  focus: Focus;
  hasToolbar: boolean;
  /** Nobody wrote this item, so readers do not see it. */
  isHidden: boolean;
}

type Fields = Readonly<Record<string, unknown>>;

const isSameData = (a: Fields, b: Fields) =>
  a === b ||
  (Object.keys(a).length === Object.keys(b).length &&
    Object.keys(a).every((name) => a[name] === b[name]));

/** Fields can hold whole pictures, so they are not turned into text for this. */
function isSamePlace(a: BlockPlaceState, b: BlockPlaceState): boolean {
  return (
    a.focus === b.focus &&
    a.hasToolbar === b.hasToolbar &&
    a.isHidden === b.isHidden &&
    a.index === b.index &&
    a.count === b.count &&
    a.itemsData.length === b.itemsData.length &&
    isSameData(a.parentData, b.parentData) &&
    a.itemsData.every((data, index) => isSameData(data, b.itemsData[index]))
  );
}

/** Gives the same object until something in it changes, as React needs. */
export function placeReader(editor: LexicalEditor, key: NodeKey) {
  let last: BlockPlaceState | undefined;
  return (): BlockPlaceState => {
    const next = editor
      .getEditorState()
      .read(() => $read(key, !editor.isEditable()));
    if (!last || !isSamePlace(last, next)) last = next;
    return last;
  };
}

/** Where the caret is in relation to a block, and where the block is. */
export function useBlockPlace(
  editor: LexicalEditor,
  key: NodeKey
): BlockPlaceState {
  const read = useMemo(() => placeReader(editor, key), [editor, key]);
  return useSyncExternalStore(
    useCallback((notify) => editor.registerUpdateListener(notify), [editor]),
    read,
    read
  );
}
