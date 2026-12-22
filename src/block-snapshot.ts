import { $isListItemNode, $isListNode } from '@lexical/list';
import { $isQuoteNode } from '@lexical/rich-text';
import {
  $getNodeByKey,
  $getRoot,
  $isParagraphNode,
  type LexicalEditor,
  type NodeKey,
} from 'lexical';
import { type Box, blockBox, contentOffset } from './block-boxes.ts';
import { $isColumns, mostColumns } from './block-columns.ts';
import { definitionOf } from './block-node.ts';
import { ownerOf } from './block-owner.ts';
import {
  $childBlocks,
  $heldBlocks,
  $isBlockContainer,
  $isTitledBlock,
  type BlockNode,
} from './block-tree.ts';
import type { ImageNode } from './image-node.tsx';
import { $isImageNode } from './image-query.ts';
import { $rowOf } from './image-row.ts';
import { $isSplitBlockNode, $splitLanes } from './split-block.ts';

/** How a block takes others in. `line` is an empty line of text. */
export type MeasuredKind =
  | 'item'
  | 'columns'
  | 'section'
  | 'quote'
  | 'line'
  | 'other';

/** A block and where it was when the gesture started. */
export interface MeasuredBlock {
  key: NodeKey;
  kind: MeasuredKind;
  box: Box;
  /** Where the title of a section ends, or its first block starts. */
  head: number;
  /** The outer list an item belongs to. */
  list: NodeKey | null;
  /** Null for other blocks. */
  image: MeasuredImage | null;
  /** All images on the line, once they are taken as one block. */
  images?: MeasuredBlock[];
  /** Another column fits in. */
  hasRoom: boolean;
  /** Columns of the block, each with its blocks. */
  lanes: MeasuredLane[];
  /** Blocks nested under a list item, or held by a quote or a section. */
  inner: MeasuredBlock[];
}

export interface MeasuredImage {
  /** The first image on the same line. */
  line: NodeKey;
  /** Without the space beside a narrow picture. */
  picture: Box;
}

export interface MeasuredLane {
  key: NodeKey;
  box: Box;
  blocks: MeasuredBlock[];
}

const shift = (box: Box, { x, y }: { x: number; y: number }): Box => ({
  top: box.top + y,
  bottom: box.bottom + y,
  left: box.left + x,
  right: box.right + x,
});

function $kindOf(block: BlockNode, isColumns: boolean): MeasuredKind {
  if (isColumns) return 'columns';
  if ($isListItemNode(block)) return 'item';
  if ($isQuoteNode(block)) return 'quote';
  if ($isTitledBlock(block) || $isBlockContainer(block)) return 'section';
  return $isParagraphNode(block) && block.isEmpty() ? 'line' : 'other';
}

function $outerList(item: BlockNode): NodeKey | null {
  let key: NodeKey | null = null;
  for (const parent of item.getParents()) {
    if ($isListNode(parent)) key = parent.getKey();
    else if (!$isListItemNode(parent)) break;
  }
  return key;
}

/** On a phone the images of a row stand below each other: each has its line. */
function $measureImage(
  editor: LexicalEditor,
  image: ImageNode,
  element: HTMLElement,
  offset: { x: number; y: number }
): MeasuredImage {
  const first = $rowOf(image)[0].getKey();
  const top = editor.getElementByKey(first)?.getBoundingClientRect().top;
  const isBeside = top === element.getBoundingClientRect().top;
  const frame = element.querySelector<HTMLElement>('[data-image-frame]');
  return {
    line: isBeside ? first : image.getKey(),
    picture: shift(blockBox(frame ?? element), offset),
  };
}

/**
 * Measures `blocks` with everything in them, from the start of the scrolled
 * content. Nothing moves during a gesture, so once is enough.
 */
export function $measureBlocks(
  editor: LexicalEditor,
  container: HTMLElement,
  blocks: BlockNode[],
  $isClosed: (block: BlockNode) => boolean = () => false
): MeasuredBlock[] {
  const offset = contentOffset(container);
  const measure = (block: BlockNode): MeasuredBlock[] => {
    const element = editor.getElementByKey(block.getKey());
    if (!element) return [];
    const box = shift(blockBox(element), offset);
    // Nothing to see in a closed section.
    if (box.bottom <= box.top) return [];
    const isColumns =
      $isSplitBlockNode(block) &&
      $splitLanes(block).filter($isBlockContainer).length > 1;
    const title =
      $isTitledBlock(block) &&
      editor.getElementByKey($splitLanes(block)[0].getKey());
    const isClosed = $isClosed(block);
    const inner =
      isColumns || isClosed ? [] : $childBlocks(block).flatMap(measure);
    return [
      {
        key: block.getKey(),
        kind: isClosed ? 'other' : $kindOf(block, isColumns),
        box,
        head: title
          ? shift(blockBox(title), offset).bottom
          : (inner[0]?.box.top ?? box.top),
        list: $isListItemNode(block) ? $outerList(block) : null,
        image: $isImageNode(block)
          ? $measureImage(editor, block, element, offset)
          : null,
        hasRoom: $isColumns(block) && $splitLanes(block).length < mostColumns,
        lanes: isColumns
          ? $splitLanes(block).flatMap((lane): MeasuredLane[] => {
              const column = editor.getElementByKey(lane.getKey());
              if (!column) return [];
              return [
                {
                  key: lane.getKey(),
                  box: shift(blockBox(column), offset),
                  blocks: $heldBlocks(lane).flatMap(measure),
                },
              ];
            })
          : [],
        inner,
      },
    ];
  };
  return blocks.flatMap(measure);
}

/** Steps go between steps, not into the text of one. */
function $isLike(keys: NodeKey[]): (block: BlockNode) => boolean {
  const [item, ...others] = new Set(
    keys.map((key) => definitionOf($getNodeByKey(key)))
  );
  const isItem = others.length === 0 && ownerOf(item) !== undefined;
  return (block) => isItem && definitionOf(block) === item;
}

/** The whole document, for dragging the blocks behind `keys` over it. */
export const $measureDocument = (
  editor: LexicalEditor,
  container: HTMLElement,
  keys: NodeKey[]
): MeasuredBlock[] =>
  $measureBlocks(editor, container, $heldBlocks($getRoot()), $isLike(keys));

const touches = (a: Box, b: Box) =>
  a.top < b.bottom && a.bottom > b.top && a.left < b.right && a.right > b.left;

/**
 * Blocks a rectangle touches. Reaching into one column picks blocks in there,
 * reaching over several picks the whole set.
 */
export function blocksInBox(blocks: MeasuredBlock[], area: Box): NodeKey[] {
  return blocks.flatMap(({ key, box, lanes, inner }) => {
    const columns = lanes.filter((lane) => touches(lane.box, area));
    if (columns.length === 1) return blocksInBox(columns[0].blocks, area);
    if (touches(box, area)) return [key];
    // What is nested under a list item lies below the item.
    return blocksInBox(inner, area);
  });
}
