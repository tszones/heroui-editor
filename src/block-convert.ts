import { $isCodeNode, type CodeNode } from '@lexical/code';
import {
  $createListItemNode,
  $createListNode,
  $isListItemNode,
  $isListNode,
  type ListType,
} from '@lexical/list';
import { $isQuoteNode } from '@lexical/rich-text';
import {
  $createLineBreakNode,
  $createParagraphNode,
  $isDecoratorNode,
  $isElementNode,
  type ElementNode,
  type LexicalNode,
} from 'lexical';
import { $changeItemType, $replaceItem } from './block-lists.ts';
import { $tidyHolder } from './block-place.ts';
import { blockSpec, textBlockSpecs } from './block-registry.ts';
import {
  $isBlockContainer,
  $isTitledBlock,
  $listBlocks,
  type BlockNode,
} from './block-tree.ts';
import type { BlockType } from './blocks.ts';
import { $isCodeGroupNode } from './code-group-node.ts';
import {
  $createSplitBlockNode,
  $isSplitBlockNode,
  $splitLanes,
  type SplitBlockNode,
} from './split-block.ts';

const listTypes: Record<string, ListType> = {
  bullet: 'bullet',
  number: 'number',
  check: 'check',
};

/** Holds one run of text, so it can become any other text block. */
export function $isTextBlock(node: LexicalNode): node is ElementNode {
  if ($isListItemNode(node)) return true;
  return (
    $isElementNode(node) &&
    !$isCodeGroupNode(node) &&
    !$isBlockContainer(node) &&
    textBlockSpecs.some((spec) => spec.matches(node))
  );
}

export const $isConvertible = (node: LexicalNode) =>
  $isTextBlock(node) ||
  $isTitledBlock(node) ||
  $isCodeGroupNode(node) ||
  ($isQuoteNode(node) && node.isShadowRoot());

/** Id of the block type, as in the menus. Lists count per item. */
export function $blockTypeOf(node: LexicalNode): BlockType | null {
  const subject = $isListItemNode(node) ? node.getParent() : node;
  if (!subject) return null;
  return textBlockSpecs.find((spec) => spec.matches(subject))?.id ?? null;
}

/** Dissolves a title-and-body block, code tabs or a quote into its blocks. */
function $openUp(node: LexicalNode): BlockNode[] | null {
  const titled = $isTitledBlock(node);
  let blocks: LexicalNode[];
  if ($isTitledBlock(node)) {
    const [title, ...bodies] = $splitLanes(node);
    const kept = bodies
      .flatMap((lane) => lane.getChildren())
      .filter((child) => !($isElementNode(child) && child.isEmpty()));
    blocks = [...title.getChildren(), ...kept];
  } else if ($isQuoteNode(node) && node.isShadowRoot())
    blocks = node.getChildren();
  else if ($isCodeGroupNode(node)) {
    const [first, ...others] = node.getChildren();
    blocks = [first, ...others.filter((code) => code.getTextContentSize() > 0)];
  } else return null;
  for (const block of blocks) node.insertBefore(block, false);
  node.remove(true);
  const parts = titled ? blocks.slice(0, 1) : blocks;
  return parts.filter(
    (block): block is BlockNode =>
      $isElementNode(block) || $isDecoratorNode(block)
  );
}

function $replaceText(block: ElementNode, next: ElementNode): void {
  const title = $isSplitBlockNode(next)
    ? $splitLanes(next)[0].getFirstChild()
    : null;
  const content = $isElementNode(title) ? title : next;
  content.setFormat(block.getFormatType());
  content.append(...block.getChildren());
  if ($isListItemNode(block)) {
    $replaceItem(block, next);
    return;
  }
  content.setIndent(block.getIndent());
  block.insertBefore(next, false);
  block.remove(true);
}

function $toList(block: ElementNode, type: ListType): BlockNode {
  if ($isListItemNode(block)) {
    $changeItemType(block, type);
    return block;
  }
  const item = $createListItemNode().setFormat(block.getFormatType());
  block.insertBefore($createListNode(type).append(item), false);
  item.append(...block.getChildren());
  block.remove(true);
  return item;
}

/** What came out of a quote. A list stays one, but can change its type. */
function $convertPart(part: BlockNode, type: BlockType): BlockNode[] {
  if ($isListNode(part))
    return type in listTypes
      ? $listBlocks(part).map((item) => $convertText(item, type))
      : [part];
  return [$isTextBlock(part) ? $convertText(part, type) : part];
}

function $convertText(block: ElementNode, type: BlockType): BlockNode {
  if (type in listTypes) return $toList(block, listTypes[type]);
  if ($blockTypeOf(block) === type) return block;
  const next =
    type === 'collapsible'
      ? $createSplitBlockNode('collapsible')
      : (blockSpec(type)?.create() ?? $createParagraphNode());
  if (!$isElementNode(next)) return block;
  $replaceText(block, next);
  return next;
}

/** Neighbouring blocks that became code are one block, line by line. */
function $joinCode(blocks: BlockNode[], before: BlockNode[]): BlockNode[] {
  const joined: BlockNode[] = [];
  let last: CodeNode | null = null;
  for (const block of blocks) {
    // A block that was code already keeps its language and file name.
    const isNew = !before.some((known) => known.is(block));
    if (
      last &&
      isNew &&
      $isCodeNode(block) &&
      last.is(block.getPreviousSibling())
    ) {
      last.append($createLineBreakNode(), ...block.getChildren());
      block.remove(true);
      continue;
    }
    last = $isCodeNode(block) ? block : null;
    joined.push(block);
  }
  return joined;
}

/** A card with the look of a section. A section stays as it is. */
function $toSection(block: SplitBlockNode): BlockNode {
  if (block.getLayout() === 'collapsible') return block;
  const section = $createSplitBlockNode('collapsible');
  const lanes = $splitLanes(section);
  for (const [index, lane] of $splitLanes(block).entries())
    lanes[index]?.splice(0, lanes[index].getChildrenSize(), lane.getChildren());
  block.insertBefore(section, false);
  block.remove(true);
  return section;
}

/** Turns every block that holds text into `type`. Others stay as they are. */
export function $convertBlocks(
  blocks: BlockNode[],
  type: BlockType
): BlockNode[] {
  const converted = blocks.flatMap((block): BlockNode[] => {
    const holder = block.getParent();
    if ($isTextBlock(block)) {
      const next = $convertText(block, type);
      $tidyHolder(holder);
      // A quote with only one line of text is that line.
      return [holder && !next.isAttached() ? holder : next];
    }
    if (type === 'collapsible' && $isTitledBlock(block))
      return [$toSection(block)];
    const parts = $blockTypeOf(block) === type ? null : $openUp(block);
    if (!parts) return [block];
    return parts.flatMap((part) => $convertPart(part, type));
  });
  return type === 'code' && blocks.length > 1
    ? $joinCode(converted, blocks)
    : converted;
}
