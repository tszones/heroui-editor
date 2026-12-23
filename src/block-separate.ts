import { $isLinkNode } from '@lexical/link';
import {
  $createListItemNode,
  $isListItemNode,
  $isListNode,
  type ListNode,
} from '@lexical/list';
import { $isHeadingNode, $isQuoteNode } from '@lexical/rich-text';
import {
  $copyNode,
  $createLineBreakNode,
  $createParagraphNode,
  $isElementNode,
  $isLineBreakNode,
  $isParagraphNode,
  $isRootOrShadowRoot,
  $isTextNode,
  type ElementNode,
  type LexicalNode,
} from 'lexical';
import { $isBlock } from './is-block.ts';
import { $setListNumbering } from './list-numbering-set.ts';
import { $wrapLooseText } from './root-blocks.ts';

const visibleText = /[^\s\u00a0\u200b\ufeff]/;

/** Nothing to read: spacing paragraphs, and what is left around an image. */
function $isBlank(node: LexicalNode): boolean {
  if ($isTextNode(node)) return !visibleText.test(node.getTextContent());
  if ($isLineBreakNode(node)) return true;
  return (
    ($isParagraphNode(node) || $isLinkNode(node) || $isListItemNode(node)) &&
    node.getChildren().every($isBlank)
  );
}

/** Tables, regions and host blocks hold blocks. These hold text. */
export const $holdsText = (node: ElementNode) =>
  node.isInline() ||
  $isParagraphNode(node) ||
  $isHeadingNode(node) ||
  $isQuoteNode(node) ||
  $isListItemNode(node);

/** What the parent cannot hold and has to stand next to it. */
function $isDisplaced(parent: ElementNode, child: LexicalNode): boolean {
  if ($isListNode(parent)) return !$isListItemNode(child);
  return (
    $holdsText(parent) &&
    $isBlock(child) &&
    !($isListItemNode(parent) && $isListNode(child))
  );
}

/** Joins the paragraphs of a quote, which holds one run of text here. */
function $joinQuote(quote: ElementNode) {
  let open = false;
  for (const child of quote.getChildren()) {
    if ($isParagraphNode(child)) {
      if (!$isBlank(child)) {
        if (open) child.insertBefore($createLineBreakNode());
        for (const inline of child.getChildren()) child.insertBefore(inline);
        open = true;
      }
      child.remove(true);
    } else open = !$isBlock(child);
  }
}

/** Counts on from the entries already placed, so a split list keeps its numbers. */
function $nextValue(list: ListNode, placed: LexicalNode[]): number {
  const entries = placed.filter(
    (item) => $isListItemNode(item) && !$isListNode(item.getFirstChild())
  );
  return list.getStart() + entries.length;
}

function $regroupList(list: ListNode, pieces: LexicalNode[]): LexicalNode[] {
  const result: LexicalNode[] = [];
  const placed: LexicalNode[] = [];
  let current: ListNode | null = null;
  for (const piece of pieces) {
    if (!$isListItemNode(piece)) {
      result.push(piece);
      current = null;
      continue;
    }
    if (!current) {
      current = $copyNode(list);
      if (placed.length > 0)
        $setListNumbering(current, { start: $nextValue(list, placed) });
      result.push(current);
    }
    current.append(piece);
    placed.push(piece);
  }
  return result;
}

function $continueBlock(block: ElementNode, next: LexicalNode): ElementNode {
  if (!$isListItemNode(block)) return $copyNode(block);
  // Text after an image in a list entry is not a new entry.
  return $isListNode(next) ? $createListItemNode() : $createParagraphNode();
}

function $regroupText(block: ElementNode, pieces: LexicalNode[]) {
  const result: LexicalNode[] = [];
  let current: ElementNode | null = null;
  let started = false;
  for (const piece of pieces) {
    if ($isDisplaced(block, piece)) {
      result.push(piece);
      current = null;
      continue;
    }
    if (!current) {
      current = started ? $continueBlock(block, piece) : block;
      started = true;
      result.push(current);
    }
    current.append(piece);
  }
  return result.filter((part) => !$isBlank(part));
}

/**
 * Images, dividers, code and tables are blocks. HTML allows them inside a
 * paragraph, a link or a list entry, so split the surrounding text there.
 */
export function $splitBlock(node: LexicalNode): LexicalNode[] {
  if (!$isElementNode(node)) return [node];
  if ($isRootOrShadowRoot(node)) {
    const children = $tidyBlocks(node.getChildren());
    node.clear().append(...children);
    return [node];
  }
  if ($isQuoteNode(node)) $joinQuote(node);
  const children = node.getChildren();
  const pieces = children.flatMap($splitBlock);
  const intact =
    pieces.length === children.length &&
    pieces.every(
      (piece, index) => piece === children[index] && !$isDisplaced(node, piece)
    );
  if (intact) return [node];
  node.clear();
  return $isListNode(node)
    ? $regroupList(node, pieces)
    : $regroupText(node, pieces);
}

/** Separates blocks from text and drops paragraphs that only add space. */
export function $tidyBlocks(nodes: LexicalNode[]): LexicalNode[] {
  const pieces = nodes.flatMap($splitBlock);
  if (!pieces.some($isBlock)) return pieces;
  // Text beside them gets a paragraph, before its spaces are taken for blanks.
  const blocks = $wrapLooseText(pieces);
  const filled = blocks.filter((block) => !$isBlank(block));
  return filled.length > 0 ? filled : blocks.slice(0, 1);
}
