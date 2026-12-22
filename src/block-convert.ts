import { $isCodeNode, type CodeNode } from '@lexical/code';
import {
  $createListItemNode,
  $createListNode,
  $isListItemNode,
  type ListType,
} from '@lexical/list';
import { $isQuoteNode } from '@lexical/rich-text';
import {
  $createLineBreakNode,
  $createParagraphNode,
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
  type BlockNode,
} from './block-tree.ts';
import type { BlockType } from './blocks.ts';
import {
  $createSplitBlockNode,
  $isSplitBlockNode,
  $splitLanes,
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
    !$isBlockContainer(node) &&
    textBlockSpecs.some((spec) => spec.matches(node))
  );
}

export const $isConvertible = (node: LexicalNode) =>
  $isTextBlock(node) ||
  $isTitledBlock(node) ||
  ($isQuoteNode(node) && node.isShadowRoot());

/** Id of the block type, as in the menus. Lists count per item. */
export function $blockTypeOf(node: LexicalNode): BlockType | null {
  const subject = $isListItemNode(node) ? node.getParent() : node;
  if (!subject) return null;
  return textBlockSpecs.find((spec) => spec.matches(subject))?.id ?? null;
}

/** Dissolves a title-and-body block or a quote with blocks into its blocks. */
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
  else return null;
  for (const block of blocks) node.insertBefore(block, false);
  node.remove(true);
  const texts = titled ? blocks.slice(0, 1) : blocks;
  return texts.filter((block): block is BlockNode => $isTextBlock(block));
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

/** Neighbouring code blocks from one conversion become one, line by line. */
function $joinCode(blocks: BlockNode[]): BlockNode[] {
  const joined: BlockNode[] = [];
  let last: CodeNode | null = null;
  for (const block of blocks) {
    if (last && $isCodeNode(block) && last.is(block.getPreviousSibling())) {
      last.append($createLineBreakNode(), ...block.getChildren());
      block.remove(true);
      continue;
    }
    last = $isCodeNode(block) ? block : null;
    joined.push(block);
  }
  return joined;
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
      return [next];
    }
    const parts = $openUp(block);
    if (!parts) return [block];
    return parts.map((part) =>
      $isElementNode(part) ? $convertText(part, type) : part
    );
  });
  return type === 'code' && blocks.length > 1
    ? $joinCode(converted)
    : converted;
}
