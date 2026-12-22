import { $isListItemNode, $isListNode } from '@lexical/list';
import { $isHeadingNode, $isQuoteNode } from '@lexical/rich-text';
import {
  $getRoot,
  $isElementNode,
  $isParagraphNode,
  $isRootNode,
  type ElementNode,
  type LexicalNode,
} from 'lexical';
import {
  $isSuggestionBlockNode,
  $isSuggestionMarkNode,
} from './suggestion-nodes.tsx';
import type { SuggestedBlockType } from './suggestion-types.ts';

export interface BlockTarget {
  block: ElementNode;
  kind: SuggestedBlockType;
}

export interface TextTarget extends BlockTarget {
  start: number;
  end: number;
}

function listItemKind(node: LexicalNode): SuggestedBlockType | null {
  if (!$isListItemNode(node)) return null;
  const list = node.getParent();
  if (!$isListNode(list)) return null;
  const type = list.getListType();
  return type === 'bullet' || type === 'number' || type === 'check'
    ? type
    : null;
}

export function $blockKind(node: LexicalNode): SuggestedBlockType | null {
  if ($isParagraphNode(node)) return 'paragraph';
  if ($isHeadingNode(node)) {
    const tag = node.getTag();
    return tag === 'h5' || tag === 'h6' ? null : tag;
  }
  if ($isQuoteNode(node)) return 'quote';
  return listItemKind(node);
}

/** Top-level text blocks and list items in document order. */
export function $blockCandidates(): BlockTarget[] {
  const result: BlockTarget[] = [];
  for (const child of $getRoot().getChildren()) {
    const kind = $blockKind(child);
    if (kind && $isElementNode(child)) {
      result.push({ block: child, kind });
      continue;
    }
    if (!$isListNode(child)) continue;
    for (const item of child.getChildren()) {
      const itemKind = listItemKind(item);
      if (itemKind && $isElementNode(item))
        result.push({ block: item, kind: itemKind });
    }
  }
  return result;
}

export function $findTextTarget(targetText: string): TextTarget | null {
  if (!targetText) return null;
  for (const candidate of $blockCandidates()) {
    const start = candidate.block.getTextContent().indexOf(targetText);
    if (start === -1) continue;
    return { ...candidate, start, end: start + targetText.length };
  }
  return null;
}

export function $findBlockTarget(targetText: string): BlockTarget | null {
  for (const candidate of $blockCandidates()) {
    if (candidate.block.getTextContent() === targetText) return candidate;
  }
  return null;
}

export function $isInsideSuggestion(node: LexicalNode): boolean {
  let current: LexicalNode | null = node;
  while (current && !$isRootNode(current)) {
    if ($isSuggestionMarkNode(current)) return true;
    current = current.getParent();
  }
  return false;
}

/** True when any text in [start, end) is already inside a pending marker. */
export function $textOverlapsSuggestion(
  block: ElementNode,
  start: number,
  end: number
): boolean {
  let offset = 0;
  for (const node of block.getAllTextNodes()) {
    const size = node.getTextContentSize();
    const nodeStart = offset;
    const nodeEnd = offset + size;
    offset = nodeEnd;
    if (nodeEnd <= start || nodeStart >= end) continue;
    if ($isInsideSuggestion(node)) return true;
  }
  return false;
}

export function $nodeHasSuggestion(node: LexicalNode): boolean {
  if ($isSuggestionBlockNode(node) || $isSuggestionMarkNode(node)) return true;
  if (!$isElementNode(node)) return false;
  return node.getChildren().some((child) => $nodeHasSuggestion(child));
}

/** The root-level block that owns a candidate (a list owns its items). */
export function $topLevelAncestor(node: LexicalNode): LexicalNode {
  let current: LexicalNode = node;
  while (current.getParent() && !$isRootNode(current.getParent())) {
    const parent = current.getParent();
    if (!parent) break;
    current = parent;
  }
  return current;
}
