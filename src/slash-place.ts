import { $isListItemNode, $isListNode } from '@lexical/list';
import {
  $createParagraphNode,
  type ElementNode,
  type RangeSelection,
} from 'lexical';
import { $convertBlocks } from './block-convert.ts';
import { $insertBlocks } from './block-split.ts';
import { $isBlockContainer, $isTitleLane } from './block-tree.ts';
import { $isTextBlock } from './block-type-of.ts';
import { slashMenuItem } from './slash-menu-groups.ts';
import type { SlashItem } from './slash-menu-items.ts';
import { $isSplitBlockNode, $isSplitLaneNode } from './split-block.ts';
import { $textLine } from './text-line.ts';

const listTypes = new Set(['bullet', 'number', 'check']);

/** What holds the line. A list stands in for its entries. */
function $holderOf(line: ElementNode): ElementNode | null {
  let holder = line.getParent();
  while ($isListNode(holder) || $isListItemNode(holder))
    holder = holder.getParent();
  return holder;
}

const $isTitle = (line: ElementNode): boolean => {
  const holder = line.getParent();
  return $isSplitLaneNode(holder) && $isTitleLane(holder);
};

/** Leaves out what cannot stand where the line is. */
export function $offeredIn(line: ElementNode): (item: SlashItem) => boolean {
  const holder = $holderOf(line);
  if ($isTextBlock(line)) {
    if (holder?.getType() === 'tablecell')
      return (item) =>
        item.id !== 'table' && slashMenuItem(item).group !== 'layout';
    if ($isBlockContainer(holder) || $isTitle(line)) return () => true;
  }
  return (item) => item.isInline === true;
}

/** An empty line below this one, at the same level, with the caret in it. */
function $openLineBelow(line: ElementNode, type: string): void {
  if ($isListItemNode(line) && listTypes.has(type)) {
    const entry = line.insertNewAfter(line.selectEnd());
    $convertBlocks([entry], type);
    entry.selectStart();
    return;
  }
  const block = line.getParent()?.getParent();
  if ($isTitle(line) && $isSplitBlockNode(block) && !block.isOpen())
    block.setOpen(true);
  const next = $createParagraphNode();
  $insertBlocks([next], line.selectEnd());
  next.selectStart();
}

/**
 * Sentences stay whole. With text before the caret a block goes below the
 * line, with none it takes the line or goes above it, as a mark such as `# `
 * would. Returns where an item that asks for something first will insert.
 */
export function $makeRoom(
  { id, place }: Pick<SlashItem, 'id' | 'place'>,
  selection: RangeSelection
): RangeSelection {
  const line = $textLine(selection.anchor.getNode());
  const caret = selection.clone();
  if (!line || !place) return caret;
  const start = selection.clone();
  start.anchor.set(line.getKey(), 0, 'element');
  const isTitle = $isTitle(line);
  if (!isTitle && !start.getTextContent().trim()) return caret;
  if (place === 'later') {
    const end = line.selectEnd().clone();
    selection.anchor.set(
      caret.anchor.key,
      caret.anchor.offset,
      caret.anchor.type
    );
    selection.focus.set(caret.focus.key, caret.focus.offset, caret.focus.type);
    return end;
  }
  if (place === 'line' || isTitle) $openLineBelow(line, id);
  else line.selectEnd();
  return caret;
}
