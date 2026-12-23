import { $patchStyleText } from '@lexical/selection';
import { $createNodeSelection, getStyleObjectFromCSS } from 'lexical';
import { $paintableText } from './block-paint.ts';
import type { BlockNode } from './block-tree.ts';
import { currentHighlight, type TextStyleState } from './text-style.ts';

export type BlockPaint = Partial<
  Pick<TextStyleState, 'color' | 'backgroundColor'>
>;

/** Text and background color, or an empty string where they differ. */
export function $readBlockPaint(blocks: BlockNode[]): Required<BlockPaint> {
  const text = $paintableText(blocks);
  const shared = (property: string) => {
    const values = text.map(
      (node) => getStyleObjectFromCSS(node.getStyle())[property] ?? ''
    );
    return values.every((value) => value === values[0])
      ? (values[0] ?? '')
      : '';
  };
  return {
    color: shared('color'),
    backgroundColor: currentHighlight(shared('background-color')),
  };
}

/** Colors all text in the blocks. An empty value goes back to the theme. */
export function $paintBlocks(blocks: BlockNode[], paint: BlockPaint): void {
  const selection = $createNodeSelection();
  for (const node of $paintableText(blocks)) selection.add(node.getKey());
  $patchStyleText(selection, {
    ...(paint.color === undefined ? {} : { color: paint.color || null }),
    ...(paint.backgroundColor === undefined
      ? {}
      : { 'background-color': paint.backgroundColor || null }),
  });
}
