import { $isLinkNode, type LinkNode } from '@lexical/link';
import {
  $createListItemNode,
  $createListNode,
  $isListItemNode,
  $isListNode,
  type ListNode,
} from '@lexical/list';
import { $isHeadingNode, $isQuoteNode } from '@lexical/rich-text';
import { $isTableNode } from '@lexical/table';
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
import { normalizeUrl } from './link-url.ts';
import { $cleanFormats } from './paste-formats.ts';
import { $isBlock } from './paste-insert.ts';
import { $walkNodes } from './selection-text.ts';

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
const $holdsText = (node: ElementNode) =>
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
      current = $createListNode(list.getListType(), $nextValue(list, placed));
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
function $splitBlock(node: LexicalNode): LexicalNode[] {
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
function $tidyBlocks(nodes: LexicalNode[]): LexicalNode[] {
  const pieces = nodes.flatMap($splitBlock);
  if (!pieces.some($isBlock)) return pieces;
  const filled = pieces.filter((piece) => !$isBlank(piece));
  return filled.length > 0 ? filled : pieces.slice(0, 1);
}

function $cleanLink(link: LinkNode): void {
  const url = normalizeUrl(link.getURL());
  if (url) link.setURL(url);
  else {
    for (const child of link.getChildren()) link.insertBefore(child);
    link.remove(true);
  }
}

/** One copied cell is its text, not a table. */
function $unwrapSingleCell(node: LexicalNode): LexicalNode[] {
  if (!$isTableNode(node) || node.getChildrenSize() !== 1) return [node];
  const row = node.getFirstChild();
  const cell = $isElementNode(row) ? row.getFirstChild() : null;
  if (!$isElementNode(cell) || cell.getNextSibling()) return [node];
  const children = cell.getChildren();
  // Numbers sit on the right in a sheet, which means nothing in a document.
  for (const child of children) if ($isElementNode(child)) child.setFormat('');
  return children;
}

/** Fits imported nodes to what this editor can show and edit. */
export function $cleanPastedNodes(nodes: LexicalNode[]): LexicalNode[] {
  const result = $tidyBlocks(nodes.flatMap($unwrapSingleCell));
  $cleanFormats(result);
  const links: LinkNode[] = [];
  for (const node of result)
    $walkNodes(node, (child) => {
      if ($isLinkNode(child)) links.push(child);
    });
  for (const link of links) if (link.getParent()) $cleanLink(link);
  return result;
}
