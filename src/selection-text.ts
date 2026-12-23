import {
  $getNodeByKey,
  $getSlot,
  $getSlotNames,
  $isDecoratorNode,
  $isElementNode,
  $isLineBreakNode,
  $isRangeSelection,
  $isTextNode,
  type BaseSelection,
  type ElementNode,
  type LexicalNode,
  type PointType,
  type RangeSelection,
  type TextNode,
} from 'lexical';

interface TextPlan {
  node: TextNode;
  start: number;
  end: number;
}

/** A line break or a formula: part of a line, and never cut in two. */
export const $isWholeLeaf = (node: LexicalNode): boolean =>
  $isLineBreakNode(node) || ($isDecoratorNode(node) && node.isInline());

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

const splitPlans = (plans: (TextPlan | LexicalNode)[]): LexicalNode[] =>
  plans
    .flatMap((plan): LexicalNode[] =>
      'node' in plan ? splitTextPlan(plan) : [plan]
    )
    .filter(Boolean);

/**
 * What a range holds of its lines, split so that each returned node is fully
 * inside: text, line breaks and formulas.
 */
export function $selectedParts(
  selection: BaseSelection | null | undefined
): LexicalNode[] {
  if (!selection || !$isRangeSelection(selection) || selection.isCollapsed())
    return [];
  const [start, end] = selection.isBackward()
    ? [selection.focus, selection.anchor]
    : [selection.anchor, selection.focus];
  const plans: (TextPlan | LexicalNode)[] = [];
  for (const node of selection.getNodes()) {
    if ($isWholeLeaf(node)) plans.push(node);
    if (!$isTextNode(node)) continue;
    const size = node.getTextContentSize();
    // An end that is not in a text covers all of the text it reaches.
    const isEdge = (point: PointType) =>
      point.type === 'text' && point.key === node.getKey();
    const from = isEdge(start) ? clamp(start.offset, size) : 0;
    const to = isEdge(end) ? clamp(end.offset, size) : size;
    if (to > from) plans.push({ node, start: from, end: to });
  }
  return splitPlans(plans);
}

/** Selected text nodes, split so each returned node is fully inside the range. */
export const $selectedTextParts = (
  selection: BaseSelection | null | undefined
): TextNode[] => $selectedParts(selection).filter($isTextNode);

/** The leaves of a block with their place in its `getTextContent()`. */
export function $leavesOf(
  block: ElementNode
): { node: LexicalNode; start: number; end: number }[] {
  const leaves: { node: LexicalNode; start: number; end: number }[] = [];
  let offset = 0;
  const visit = (parent: ElementNode) => {
    const children = parent.getChildren();
    for (const [index, node] of children.entries()) {
      if ($isElementNode(node)) {
        visit(node);
        // Lexical puts an empty line between two blocks.
        if (!node.isInline() && index < children.length - 1) offset += 2;
        continue;
      }
      const start = offset;
      offset += node.getTextContentSize();
      leaves.push({ node, start, end: offset });
    }
  };
  visit(block);
  return leaves;
}

/** Split a block's text into the exact parts covering [start, end). */
export function $partsInOffsets(
  block: ElementNode,
  start: number,
  end: number
): LexicalNode[] {
  const plans: (TextPlan | LexicalNode)[] = [];
  for (const leaf of $leavesOf(block)) {
    const from = Math.max(start, leaf.start);
    const to = Math.min(end, leaf.end);
    if (to <= from) continue;
    const { node } = leaf;
    if ($isTextNode(node))
      plans.push({ node, start: from - leaf.start, end: to - leaf.start });
    else if ($isWholeLeaf(node)) plans.push(node);
  }
  return splitPlans(plans);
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
  parts: LexicalNode[],
  create: (part: LexicalNode) => T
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
  // `getNode` throws for a node that is gone.
  const isThere = ({ key }: PointType) =>
    $getNodeByKey(key)?.isAttached() === true;
  return isThere(current.anchor) && isThere(current.focus) ? current : null;
}
