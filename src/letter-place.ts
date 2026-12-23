import {
  $getNodeByKey,
  $isElementNode,
  $isTextNode,
  type EditorState,
  type ElementNode,
  type LexicalNode,
  type NodeKey,
  type PointType,
} from 'lexical';

/**
 * A place counted in letters of its line. Unlike a node and an offset it
 * outlives colors in code, bold and other changes that write the text anew.
 */
export interface LetterPlace {
  line: NodeKey;
  text: string;
  offset: number;
  /** Nothing followed it at first, so what does now was written after it. */
  readonly isEnd: boolean;
}

/** The paragraph, heading, list entry or code block that holds a node. */
export const $lineOf = (node: LexicalNode | null): ElementNode | null =>
  !node || ($isElementNode(node) && !node.isInline())
    ? node
    : $lineOf(node.getParent());

const $leaves = (element: ElementNode): LexicalNode[] =>
  element
    .getChildren()
    .flatMap((child) =>
      !$isElementNode(child) ? child : child.isInline() ? $leaves(child) : []
    );

const lettersOf = (leaves: LexicalNode[]) =>
  leaves
    .map((leaf) => ($isTextNode(leaf) ? leaf.getTextContent() : '\n'))
    .join('');

/** Null where there is no text, as between two blocks. */
export function $letterPlace(point: PointType): LetterPlace | null {
  const node = point.getNode();
  const line = $lineOf(node);
  if (!line) return null;
  const leaves = $leaves(line);
  if (point.type === 'element') {
    const children = node.is(line) ? line.getChildren() : [];
    if (!node.is(line) || children.some((child) => $lineOf(child) !== line))
      return null;
  }
  const next =
    point.type === 'text' ? node : line.getChildAtIndex(point.offset);
  const [first] = $isElementNode(next) ? $leaves(next) : [next];
  const index = first ? leaves.indexOf(first) : leaves.length;
  const text = lettersOf(leaves);
  const offset =
    lettersOf(leaves.slice(0, index)).length +
    (point.type === 'text' ? point.offset : 0);
  return {
    line: line.getKey(),
    text,
    offset,
    isEnd: offset === text.length,
  };
}

type Spot = [key: NodeKey, offset: number, type: 'text' | 'element'];

/** The point at that letter, in the nodes there are now. */
export function $pointAt({ line, offset }: LetterPlace): Spot | null {
  const element = $getNodeByKey(line);
  if (!$isElementNode(element)) return null;
  let left = offset;
  for (const leaf of $leaves(element)) {
    const isText = $isTextNode(leaf);
    const size = isText ? leaf.getTextContentSize() : 1;
    if (isText && left <= size) return [leaf.getKey(), left, 'text'];
    if (left === 0) {
      const index = leaf.getIndexWithinParent();
      return [leaf.getParentOrThrow().getKey(), index, 'element'];
    }
    left -= size;
  }
  return [line, element.getChildrenSize(), 'element'];
}

/** Where the line went when it was joined with the one before, or converted. */
function $newLine({ line }: LetterPlace, before: EditorState) {
  const [leaf, previous] = before.read(() => {
    const old = $getNodeByKey(line);
    return $isElementNode(old)
      ? [$leaves(old)[0]?.getKey(), old.getPreviousSibling()?.getKey()]
      : [];
  });
  return (
    $lineOf($getNodeByKey(leaf ?? '')) ?? $lineOf($getNodeByKey(previous ?? ''))
  );
}

/** Keeps a place on its letter after a change. Read the new state around it. */
export function $follow(place: LetterPlace, before: EditorState): void {
  const line = $getNodeByKey(place.line) ?? $newLine(place, before);
  if (!$isElementNode(line)) return;
  place.line = line.getKey();
  const old = place.text;
  const now = lettersOf($leaves(line));
  place.text = now;
  let start = 0;
  while (start < now.length && old[start] === now[start]) start += 1;
  if (start >= place.offset) return;
  let next = line.getNextSibling();
  while (next && !$isElementNode(next)) next = next.getNextSibling();
  const rest = next ? lettersOf($leaves(next)) : '';
  if (next && rest && old === now + rest) {
    // Enter was pressed before it, or a picture went in there.
    place.line = next.getKey();
    place.text = rest;
    place.offset -= now.length;
    return;
  }
  let end = 0;
  const shared = Math.min(old.length, now.length) - start;
  while (end < shared && old.at(-1 - end) === now.at(-1 - end)) end += 1;
  place.offset =
    old.length - end <= place.offset
      ? place.offset + now.length - old.length
      : start;
}
