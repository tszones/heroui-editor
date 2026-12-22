import {
  $createParagraphNode,
  $getSelection,
  $isLineBreakNode,
  $isTextNode,
  type LexicalEditor,
  type LexicalNode,
  RootNode,
} from 'lexical';
import { $isBlock } from './paste-insert.ts';

const $isSpace = (node: LexicalNode) =>
  $isLineBreakNode(node) ||
  ($isTextNode(node) && node.getTextContent().trim() === '');

/**
 * A document holds blocks only. Text and links that stand between them get a
 * paragraph; line breaks and white space on their own only separated blocks.
 */
export function $wrapLooseText(nodes: LexicalNode[]): LexicalNode[] {
  const blocks: LexicalNode[] = [];
  let run: LexicalNode[] = [];
  const closeRun = () => {
    while (run.length > 0 && $isSpace(run[0])) run.shift();
    while (run.length > 0 && $isSpace(run[run.length - 1])) run.pop();
    if (run.length > 0) blocks.push($createParagraphNode().append(...run));
    run = [];
  };
  for (const node of nodes) {
    if (!$isBlock(node)) {
      run.push(node);
      continue;
    }
    closeRun();
    blocks.push(node);
  }
  closeRun();
  return blocks;
}

/** Cutting the only picture or table still leaves a line to write in. */
function $keepLine(root: RootNode): void {
  if (!root.isEmpty()) return;
  const line = $createParagraphNode();
  root.append(line);
  if ($getSelection()) line.select();
}

export function registerRootLine(editor: LexicalEditor): () => void {
  return editor.registerNodeTransform(RootNode, $keepLine);
}
