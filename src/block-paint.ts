import { $isCodeNode } from '@lexical/code';
import { $patchStyleText } from '@lexical/selection';
import {
  $createNodeSelection,
  $isElementNode,
  $isTextNode,
  getStyleObjectFromCSS,
  type LexicalNode,
  type TextNode,
} from 'lexical';
import { $nestingItems, type BlockNode } from './block-tree.ts';
import { currentHighlight, type TextStyleState } from './text-style.ts';

export type BlockPaint = Partial<
  Pick<TextStyleState, 'color' | 'backgroundColor'>
>;

function $collectText(node: LexicalNode, found: TextNode[]): void {
  // Code takes its colors from the syntax.
  if ($isCodeNode(node)) return;
  if ($isTextNode(node)) found.push(node);
  else if ($isElementNode(node))
    for (const child of node.getChildren()) $collectText(child, found);
}

/** Text a block color applies to, including what is nested under an item. */
export function $paintableText(blocks: BlockNode[]): TextNode[] {
  const found: TextNode[] = [];
  for (const block of blocks)
    for (const node of [block, ...$nestingItems(block)])
      $collectText(node, found);
  return found;
}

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
