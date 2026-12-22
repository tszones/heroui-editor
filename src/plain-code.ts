import {
  $createCodeHighlightNode,
  $isCodeHighlightNode,
  $isCodeNode,
} from '@lexical/code';
import {
  $createLineBreakNode,
  $createTabNode,
  $getSelection,
  $isRangeSelection,
  $isTabNode,
  type LexicalEditor,
  type LexicalNode,
  TextNode,
  tokenizeRawText,
} from 'lexical';

function codePieces(text: string): LexicalNode[] {
  const pieces: LexicalNode[] = [];
  tokenizeRawText(text, {
    linebreak: () => pieces.push($createLineBreakNode()),
    tab: () => pieces.push($createTabNode()),
    text: (part) => pieces.push($createCodeHighlightNode(part)),
  });
  return pieces;
}

/**
 * Tab, indent and line moves only accept code nodes, so plain text in a code
 * block is split into them at once. Colors change these nodes later.
 */
function $splitPlainCode(node: TextNode): void {
  if ($isCodeHighlightNode(node) || $isTabNode(node)) return;
  const parent = node.getParent();
  if (!$isCodeNode(parent)) return;
  const selection = $getSelection();
  const points = $isRangeSelection(selection)
    ? [selection.anchor, selection.focus]
        .filter((point) => point.key === node.getKey())
        .map((point) => ({ point, offset: point.offset }))
    : [];
  const pieces = codePieces(node.getTextContent());
  const index = node.getIndexWithinParent();
  parent.splice(index, 1, pieces);
  for (const { point, offset } of points) {
    let rest = offset;
    let at = 0;
    while (at < pieces.length - 1 && rest > pieces[at].getTextContentSize())
      rest -= pieces[at++].getTextContentSize();
    const piece = pieces[at];
    if (piece instanceof TextNode) point.set(piece.getKey(), rest, 'text');
    else point.set(parent.getKey(), index + at + rest, 'element');
  }
}

export function registerPlainCode(editor: LexicalEditor): () => void {
  return editor.registerNodeTransform(TextNode, $splitPlainCode);
}
