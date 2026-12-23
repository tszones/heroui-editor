import { $isCodeNode, type CodeNode } from '@lexical/code';
import {
  $createTextNode,
  $getNodeByKey,
  $getSelection,
  $isLineBreakNode,
  $isRangeSelection,
  $isTabNode,
  $isTextNode,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
  type LexicalNode,
  type NodeKey,
  type PointType,
} from 'lexical';

/** Line of a point, counted in line breaks before it. */
function $lineOf(code: CodeNode, point: PointType): number | null {
  const node = point.getNode();
  if (!node.is(code) && !code.isParentOf(node)) return null;
  const end = node.is(code) ? point.offset : node.getIndexWithinParent();
  return code.getChildren().slice(0, end).filter($isLineBreakNode).length;
}

/** First node of each line, or the line break when the line is empty. */
function $lineHeads(code: CodeNode): (LexicalNode | null)[] {
  const heads: (LexicalNode | null)[] = [code.getFirstChild()];
  for (const child of code.getChildren())
    if ($isLineBreakNode(child)) heads.push(child.getNextSibling());
  return heads;
}

function $setPrefix(
  code: CodeNode,
  head: LexicalNode | null,
  prefix: string,
  others: readonly string[]
) {
  if (!$isTextNode(head) || $isTabNode(head)) {
    if (!prefix) return;
    const text = $createTextNode(prefix);
    if (head) head.insertBefore(text);
    else code.append(text);
    return;
  }
  const text = head.getTextContent();
  const old = others.find((item) => text.startsWith(item)) ?? '';
  if (old !== prefix) head.spliceText(0, old.length, prefix);
}

/**
 * Starts the selected lines of a code block with a sign, such as `+` or `-`.
 * Lines that all have it lose it, and any of the `others` is replaced.
 */
export function toggleCodeLinePrefix(
  editor: LexicalEditor,
  key: NodeKey,
  prefix: string,
  others: readonly string[] = [prefix]
): void {
  if (!editor.isEditable()) return;
  editor.update(
    () => {
      const code = $getNodeByKey(key);
      const selection = $getSelection();
      if (!$isCodeNode(code)) return;
      const range = $isRangeSelection(selection)
        ? [$lineOf(code, selection.anchor), $lineOf(code, selection.focus)]
        : [];
      const lines = range.filter((line): line is number => line !== null);
      const heads = $lineHeads(code);
      const first = lines.length ? Math.min(...lines) : 0;
      const last = lines.length ? Math.max(...lines) : first;
      const targets = heads.slice(first, last + 1);
      const isOn = targets.every(
        (head) => $isTextNode(head) && head.getTextContent().startsWith(prefix)
      );
      for (const head of targets)
        $setPrefix(code, head, isOn ? '' : prefix, others);
    },
    { tag: HISTORY_PUSH_TAG }
  );
}
