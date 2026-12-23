import type {
  MultilineElementTransformer,
  TextMatchTransformer,
} from '@lexical/markdown';
import { $getEditor } from 'lexical';
import { $createEquationNode, EquationNode } from './equation-node.tsx';

/** Markdown reads one line. A comment would swallow the lines that join it. */
function oneLine(source: string): string {
  if (!source.includes('\n')) return source;
  return source
    .replace(/((?:^|[^\\])(?:\\\\)*)%.*$/gm, '$1')
    .replace(/\s*\n\s*/g, ' ')
    .trim();
}

/** A standalone display equation on a single source line. */
export const displayMath: MultilineElementTransformer = {
  type: 'multiline-element',
  dependencies: [],
  regExpStart: /^\$\$(.+)\$\$\s*$/,
  replace: () => false,
  handleImportAfterStartMatch({ rootNode, startMatch, startLineIndex }) {
    if (!$getEditor().hasNodes([EquationNode]) || !startMatch[1].trim())
      return null;
    rootNode.append($createEquationNode(startMatch[1].trim()));
    return [true, startLineIndex];
  },
  export(node) {
    return node instanceof EquationNode && !node.isInline()
      ? '$$' + oneLine(node.getTextContent()) + '$$'
      : null;
  },
};

/**
 * `\\(` with an escaped backslash is text, so an opening delimiter follows an
 * even number of backslashes, and the source is read in escaped pairs.
 */
const inlineSource =
  /\\\((?<=(?:^|[^\\])(?:\\\\)*\\\()((?:\\[^)\n]|[^\\\n])+?)\\\)/;

/** Explicit inline delimiters keep dollar amounts and normal typing untouched. */
export const inlineMath: TextMatchTransformer = {
  type: 'text-match',
  dependencies: [],
  importRegExp: inlineSource,
  regExp: new RegExp(`${inlineSource.source}$`),
  replace(node, match) {
    if (
      !$getEditor().hasNodes([EquationNode]) ||
      !match[1].trim() ||
      node.hasFormat('code')
    )
      return;
    node.replace($createEquationNode(match[1], true));
  },
  export(node) {
    if (!(node instanceof EquationNode && node.isInline())) return null;
    const source = oneLine(node.getTextContent());
    // A backslash at the end would escape the closing delimiter.
    const open = /(?:^|[^\\])(?:\\\\)*\\$/.test(source);
    return `\\(${source}${open ? ' ' : ''}\\)`;
  },
};
