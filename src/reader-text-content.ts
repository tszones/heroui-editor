import { feedbackText, readFeedback } from './annotations.ts';
import { isBlockNode, type ReaderNode, stringOf } from './reader-json.ts';

/** Same text as `getTextContent()` on the editor node. */
export function nodeText(node: ReaderNode): string {
  switch (node.type) {
    case 'linebreak':
    case 'horizontalrule':
      return '\n';
    case 'tab':
      return '\t';
    case 'equation':
      return stringOf(node.latex);
    case 'media-embed':
      return stringOf(node.url);
    case 'feedback': {
      const data = readFeedback(node.feedback);
      return data ? feedbackText(data) : '';
    }
    case 'image':
      return '';
  }
  if (node.children) return textOf(node.children);
  return stringOf(node.text);
}

/** Blocks are separated by a blank line, as in the editor's own text export. */
export function textOf(nodes: ReaderNode[]): string {
  let text = '';
  nodes.forEach((node, index) => {
    text += nodeText(node);
    if (node.children && isBlockNode(node) && index < nodes.length - 1)
      text += '\n\n';
  });
  return text;
}
