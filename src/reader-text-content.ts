import { feedbackText, readFeedback } from './annotations.ts';
import { definedText, definitionIn } from './reader-defined.tsx';
import { isBlockNode, type ReaderNode, stringOf } from './reader-json.ts';

/** Text saved under `$`: a file name, table title or attribution. */
export function captionOf(node: ReaderNode): string {
  const state = node.$ as { caption?: unknown } | null | undefined;
  return stringOf(state?.caption);
}

/** The caption paragraph of an image, unless the writer left it empty. */
export function captionParagraph(node: ReaderNode): ReaderNode | undefined {
  if (node.type !== 'image') return undefined;
  const caption = node.$slots?.caption;
  if (caption) return nodeText(caption).trim() === '' ? undefined : caption;
  // The image styles of 0.3.0 kept it as plain text.
  const text = captionOf(node);
  return text
    ? { type: 'paragraph', children: [{ type: 'text', text }] }
    : undefined;
}

/** Same text as `getTextContent()` on the editor node. */
export function nodeText(node: ReaderNode): string {
  const definition = definitionIn(node);
  if (definition)
    return definedText(definition, node, textOf(node.children ?? []));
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
    case 'attachment':
      return stringOf(node.name);
    case 'video':
      return '';
    case 'image': {
      const caption = captionParagraph(node);
      return caption ? nodeText(caption) : '';
    }
  }
  if (node.children) return textOf(node.children);
  return stringOf(node.text);
}

/** Blocks are separated by a blank line, as in the editor's own text export. */
export function textOf(nodes: ReaderNode[]): string {
  let text = '';
  nodes.forEach((node, index) => {
    const own = nodeText(node);
    text += own;
    const isSeparate =
      node.children || (node.type === 'image' && own !== '')
        ? isBlockNode(node)
        : definitionIn(node) && own;
    if (isSeparate && index < nodes.length - 1) text += '\n\n';
  });
  return text;
}
