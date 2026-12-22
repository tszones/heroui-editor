import {
  $getSlot,
  $getSlotNames,
  $isElementNode,
  $isRangeSelection,
  $isTextNode,
  type BaseSelection,
  type ElementNode,
  type LexicalNode,
  type RangeSelection,
  type TextNode,
} from 'lexical';

interface TextPlan {
  node: TextNode;
  start: number;
  end: number;
}

function clamp(value: number, size: number) {
  return Math.max(0, Math.min(size, value));
}

function splitTextPlan({ node, start, end }: TextPlan): TextNode[] {
  const size = node.getTextContentSize();
  if (start >= end || size === 0) return [];
  if (start <= 0 && end >= size) return [node];
  if (start <= 0) return [node.splitText(end)[0]];
  if (end >= size) return [node.splitText(start)[1]];
  return [node.splitText(start, end)[1]];
}

function splitTextPlans(plans: TextPlan[]): TextNode[] {
  return plans
    .flatMap(splitTextPlan)
    .filter((node): node is TextNode => Boolean(node));
}

/** Selected text nodes, split so each returned node is fully inside the range. */
export function $selectedTextParts(
  selection: BaseSelection | null | undefined
): TextNode[] {
  if (!selection || !$isRangeSelection(selection) || selection.isCollapsed())
    return [];
  const [start, end] = selection.isBackward()
    ? [selection.focus, selection.anchor]
    : [selection.anchor, selection.focus];
  if (start.type !== 'text' || end.type !== 'text') {
    return $elementSelectionTextParts(selection);
  }
  const startKey = start.key;
  const endKey = end.key;
  const plans: TextPlan[] = [];
  for (const node of selection.getNodes()) {
    if (!$isTextNode(node)) continue;
    const size = node.getTextContentSize();
    const from = node.getKey() === startKey ? clamp(start.offset, size) : 0;
    const to = node.getKey() === endKey ? clamp(end.offset, size) : size;
    if (to > from) plans.push({ node, start: from, end: to });
  }
  return splitTextPlans(plans);
}

function $elementSelectionTextParts(selection: RangeSelection): TextNode[] {
  const plans: TextPlan[] = [];
  for (const node of selection.getNodes()) {
    if (!$isTextNode(node)) continue;
    const size = node.getTextContentSize();
    if (size > 0) plans.push({ node, start: 0, end: size });
  }
  return splitTextPlans(plans);
}

/** Split a block's text into the exact parts covering [start, end). */
export function $textPartsInOffsets(
  block: ElementNode,
  start: number,
  end: number
): TextNode[] {
  const plans: TextPlan[] = [];
  let offset = 0;
  for (const node of $textNodesIn(block)) {
    const size = node.getTextContentSize();
    const nodeStart = offset;
    const nodeEnd = offset + size;
    offset = nodeEnd;
    const from = Math.max(start, nodeStart);
    const to = Math.min(end, nodeEnd);
    if (to > from) {
      plans.push({ node, start: from - nodeStart, end: to - nodeStart });
    }
  }
  return splitTextPlans(plans);
}

/** Children of a node, and what it keeps beside them, such as a caption. */
export function $innerNodes(node: LexicalNode): LexicalNode[] {
  const beside = $getSlotNames(node).flatMap(
    (name) => $getSlot(node, name) ?? []
  );
  return $isElementNode(node) ? [...beside, ...node.getChildren()] : beside;
}

/** All text nodes below a node in document order. */
export function $textNodesIn(node: LexicalNode): TextNode[] {
  return $isTextNode(node) ? [node] : $innerNodes(node).flatMap($textNodesIn);
}

/** Wrap each part in a fresh element node, keeping sibling order. */
export function $wrapTextParts<T extends ElementNode>(
  parts: TextNode[],
  create: (part: TextNode) => T
): T[] {
  return parts.map((part) => {
    const wrapper = create(part);
    part.replace(wrapper);
    wrapper.append(part);
    return wrapper;
  });
}

/** Move an element's children into its parent and remove the empty shell. */
export function $unwrapElement(node: ElementNode): void {
  for (const child of node.getChildren()) node.insertBefore(child);
  node.remove(true);
}

/** Depth-first walk across attached nodes. */
export function $walkNodes(
  node: LexicalNode,
  visit: (node: LexicalNode) => void
): void {
  visit(node);
  for (const child of $innerNodes(node)) $walkNodes(child, visit);
}

/** Restore a saved range when its nodes still belong to the document. */
export function $restoreRangeSelection(
  selection: BaseSelection | null | undefined
): RangeSelection | null {
  if (!$isRangeSelection(selection)) return null;
  const current = selection.clone();
  if (!current.anchor.getNode().isAttached()) return null;
  if (!current.focus.getNode().isAttached()) return null;
  return current;
}
