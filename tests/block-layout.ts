import { expect } from 'bun:test';
import { $isListItemNode, $isListNode } from '@lexical/list';
import { $isQuoteNode } from '@lexical/rich-text';
import {
  $getRoot,
  $isElementNode,
  type LexicalEditor,
  type LexicalNode,
} from 'lexical';
import type { Box } from '../src/block-boxes.ts';
import { dropBlocks, readDraggedBlocks } from '../src/block-drop.ts';
import { $measureBlocks, type MeasuredBlock } from '../src/block-snapshot.ts';
import { type DropSpot, findDropSpot } from '../src/block-spot.ts';
import { $heldBlocks, $isTitledBlock } from '../src/block-tree.ts';
import { $isCalloutNode } from '../src/callout-node.ts';
import type { ImageNode } from '../src/image-node.tsx';
import { $isImageNode } from '../src/image-query.ts';
import { $rowOf } from '../src/image-row.ts';
import { $isSplitBlockNode, $splitLanes } from '../src/split-block.ts';
import { editorWith, keysOf, read, text, undo } from './block-doc.ts';

export const LINE = 30;
export const GAP = 10;

const element = (box: Box) => ({
  getBoundingClientRect: () => box as DOMRect,
});

/** Images beside each other are equally wide. */
function $shareLine(image: ImageNode, { left, right, ...line }: Box) {
  const row = $rowOf(image);
  const width = (right - left + GAP) / row.length;
  return row.map((member, index): [ImageNode, Box] => {
    const start = left + index * width;
    return [member, { ...line, left: start, right: start + width - GAP }];
  });
}

const container = {
  ...element({ top: 0, left: 0, right: 0, bottom: 0 }),
  scrollLeft: 0,
  scrollTop: 0,
  clientLeft: 0,
  clientTop: 0,
};

/**
 * Lays a document out without a browser: 1000 px wide, 30 px for every line,
 * 10 px between blocks and around the content of columns and sections.
 */
export function layOut(editor: LexicalEditor): MeasuredBlock[] {
  const boxes = new Map<string, Box>();
  const put = (node: LexicalNode, box: Box) => boxes.set(node.getKey(), box);

  const $stack = (nodes: LexicalNode[], area: Omit<Box, 'bottom'>): number => {
    let { top } = area;
    for (const [index, node] of nodes.entries()) {
      if ($isImageNode(node) && node.isBeside()) {
        const line = { ...area, top: top - LINE, bottom: top };
        for (const [image, box] of $shareLine(node, line)) put(image, box);
        continue;
      }
      if (index > 0 && !$isListItemNode(node)) top += GAP;
      top = $place(node, { ...area, top });
    }
    return top;
  };
  const $place = (node: LexicalNode, area: Omit<Box, 'bottom'>): number => {
    const { left, right, top } = area;
    const inner = { left: left + GAP, right: right - GAP };
    let bottom = top + LINE;
    if ($isListNode(node)) bottom = $stack(node.getChildren(), area);
    else if ($isListItemNode(node) && $isListNode(node.getFirstChild()))
      bottom = $stack(node.getChildren(), { ...area, left: left + 20 });
    else if ($isSplitBlockNode(node)) {
      const lanes = $splitLanes(node);
      if ($isTitledBlock(node)) {
        put(lanes[0], { left, right, top, bottom });
        if (node.isOpen())
          bottom =
            $stack(lanes[1].getChildren(), { ...inner, top: bottom }) + GAP;
      } else {
        const width = (right - left) / lanes.length;
        const area = (index: number) => ({
          left: left + index * width,
          right: left + (index + 1) * width,
        });
        const ends = lanes.map((lane, index) =>
          $stack(lane.getChildren(), {
            left: area(index).left + GAP,
            right: area(index).right - GAP,
            top: top + GAP,
          })
        );
        bottom = Math.max(...ends) + GAP;
        lanes.forEach((lane, index) => {
          put(lane, { ...area(index), top, bottom });
        });
      }
    } else if ($isQuoteNode(node) && node.isShadowRoot())
      bottom = $stack(node.getChildren(), { ...area, left: left + 20 });
    else if ($isCalloutNode(node))
      bottom = $stack(node.getChildren(), { ...inner, top: top + GAP }) + GAP;
    if ($isElementNode(node) || !boxes.has(node.getKey()))
      put(node, { left, right, top, bottom });
    return bottom;
  };

  const page = {
    getElementByKey: (key: string) => {
      const box = boxes.get(key);
      const parts = { tagName: 'DIV', querySelector: () => null };
      return box
        ? ({ ...element(box), ...parts } as Partial<HTMLElement> as HTMLElement)
        : null;
    },
  };
  return editor.getEditorState().read(() => {
    $stack($getRoot().getChildren(), { left: 0, right: 1000, top: 0 });
    return $measureBlocks(
      page as Partial<LexicalEditor> as LexicalEditor,
      container as Partial<HTMLElement> as HTMLElement,
      $heldBlocks($getRoot())
    );
  });
}

const all = (blocks: MeasuredBlock[]): MeasuredBlock[] =>
  blocks.flatMap((block) => [
    block,
    ...all(block.inner),
    ...block.lanes.flatMap((lane) => all(lane.blocks)),
  ]);

export interface Aim {
  /** Share of the height and the width of the block below the pointer. */
  y: number;
  x?: number;
  /** Px between the starts of the dragged block and of the one it is over. */
  edge?: number;
}

/** Points at a block while dragging others. */
export function aim(
  editor: LexicalEditor,
  names: string[],
  over: string,
  { y, x = 0.4, edge = 0 }: Aim
): DropSpot | null {
  const blocks = layOut(editor);
  const [key] = keysOf(editor, over);
  const box = all(blocks).find((block) => block.key === key)?.box;
  if (!box) throw new Error(`Not laid out: ${over}`);
  return findDropSpot(
    blocks,
    {
      x: box.left + (box.right - box.left) * x,
      y: box.top + (box.bottom - box.top) * y,
      edge: box.left + edge,
      sides: true,
    },
    readDraggedBlocks(editor, keysOf(editor, ...names))
  );
}

/** Drags, drops, and checks that one undo brings everything back. */
export function drop(
  source: string,
  names: string[],
  over: string,
  at: Aim,
  expected: string
): void {
  const editor = editorWith(source);
  const before = JSON.stringify(editor.getEditorState());
  const spot = aim(editor, names, over, at);
  if (!spot) throw new Error('No place to drop');
  dropBlocks(editor, keysOf(editor, ...names), spot.place);
  expect(read(editor)).toBe(text(expected));
  undo(editor);
  expect(JSON.stringify(editor.getEditorState())).toBe(before);
}
