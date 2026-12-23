import { $isCodeNode, type CodeNode } from '@lexical/code';
import {
  $getEditor,
  $getNodeByKey,
  $getSelection,
  $isRangeSelection,
  $isTextNode,
  type LexicalEditor,
  type NodeKey,
  type PointType,
} from 'lexical';

type Place = { code: NodeKey; anchor: number; focus: number };

const $codeOf = (point: PointType): CodeNode | null => {
  const node = point.getNode();
  const code = $isCodeNode(node) ? node : node.getParent();
  return $isCodeNode(code) ? code : null;
};

/** How many characters of the block are before the point. */
function $offsetOf(code: CodeNode, { type, key, offset }: PointType): number {
  const children = code.getChildren();
  const index =
    type === 'element'
      ? offset
      : children.findIndex((child) => child.getKey() === key);
  const before = children
    .slice(0, index)
    .reduce((size, child) => size + child.getTextContentSize(), 0);
  return type === 'element' ? before : before + offset;
}

function $setPoint(point: PointType, code: CodeNode, offset: number) {
  let rest = offset;
  const children = code.getChildren();
  for (const [index, child] of children.entries()) {
    const size = child.getTextContentSize();
    if ($isTextNode(child) && rest <= size)
      return point.set(child.getKey(), rest, 'text');
    // An empty line has no text that could hold the caret.
    if (rest <= 0) return point.set(code.getKey(), index, 'element');
    rest -= size;
  }
  point.set(code.getKey(), children.length, 'element');
}

/** The selection, counted in characters, when it is inside one code block. */
function $readPlace(): Place | null {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return null;
  const { anchor, focus } = selection;
  const code = $codeOf(anchor);
  if (!code || $codeOf(focus) !== code) return null;
  return {
    code: code.getKey(),
    anchor: $offsetOf(code, anchor),
    focus: $offsetOf(code, focus),
  };
}

function $returnTo(place: Place): void {
  const code = $getNodeByKey(place.code);
  const selection = $getSelection();
  if (!$isCodeNode(code) || !$isRangeSelection(selection)) return;
  $setPoint(selection.anchor, code, place.anchor);
  $setPoint(selection.focus, code, place.focus);
}

/**
 * The same for a later edit, called right before its colors are added. A paste
 * that ends with a line break leaves the caret on an empty line.
 */
export function $keepCodeCaret(code: CodeNode): void {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return;
  const { anchor, focus } = selection;
  if (anchor.key !== code.getKey() && focus.key !== code.getKey()) return;
  const place = $readPlace();
  if (place)
    $getEditor().update(() => $returnTo(place), { skipTransforms: true });
}

/**
 * Colors split the code into more nodes. Lexical then counts nodes to find an
 * empty line again, so the caret would jump into the line above. Counting
 * characters keeps it, and a selection, in place.
 */
export function keepCodeSelection(editor: LexicalEditor, split: () => void) {
  const place = editor.read($readPlace);
  split();
  if (place) editor.update(() => $returnTo(place));
}
