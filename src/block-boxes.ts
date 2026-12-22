import type { LexicalEditor, NodeKey } from 'lexical';
import { $blockRuns } from './block-range.ts';
import { $blocksByKey, $nestingItems, type BlockNode } from './block-tree.ts';

/** Edges in px. On the screen, or from the start of the scrolled content. */
export interface Box {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export interface BlockArea extends Box {
  key: NodeKey;
}

export const middle = (a: number, b: number) => (a + b) / 2;

/** The smallest box that holds all of them. */
export const around = (boxes: Box[]): Box => ({
  top: Math.min(...boxes.map((box) => box.top)),
  bottom: Math.max(...boxes.map((box) => box.bottom)),
  left: Math.min(...boxes.map((box) => box.left)),
  right: Math.max(...boxes.map((box) => box.right)),
});

const edges = ({ top, bottom, left, right }: DOMRect): Box => ({
  top,
  bottom,
  left,
  right,
});

/** Where a block is on the screen, with its list marker. */
export function blockBox(element: HTMLElement): Box {
  const box = edges(element.getBoundingClientRect());
  if (element.tagName !== 'LI' || !element.parentElement) return box;
  const { left, right } = element.parentElement.getBoundingClientRect();
  return { ...box, left, right };
}

/** The bottom of a block together with everything nested under it. */
function $lowestEdge(editor: LexicalEditor, block: BlockNode): number {
  const last = $nestingItems(block).at(-1) ?? block;
  const element = editor.getElementByKey(last.getKey());
  return element?.getBoundingClientRect().bottom ?? 0;
}

/** From the screen to the content of a scroll container. */
export function contentOffset(container: HTMLElement) {
  const frame = container.getBoundingClientRect();
  return {
    x: container.scrollLeft - frame.left - container.clientLeft,
    y: container.scrollTop - frame.top - container.clientTop,
  };
}

/** One area for every group of neighboring blocks, inside the container. */
export function measureAreas(
  editor: LexicalEditor,
  container: HTMLElement,
  keys: Iterable<NodeKey>
): BlockArea[] {
  const { x, y } = contentOffset(container);
  return editor.getEditorState().read(() =>
    $blockRuns($blocksByKey(keys)).flatMap(([first, last]): BlockArea[] => {
      const start = editor.getElementByKey(first.getKey());
      const end = editor.getElementByKey(last.getKey());
      if (!start || !end) return [];
      const [from, to] = [blockBox(start), blockBox(end)];
      const bottom = $lowestEdge(editor, last);
      // A closed section takes no room.
      if (bottom <= from.top) return [];
      return [
        {
          key: first.getKey(),
          top: from.top + y,
          bottom: bottom + y,
          left: Math.min(from.left, to.left) + x,
          right: Math.max(from.right, to.right) + x,
        },
      ];
    })
  );
}
