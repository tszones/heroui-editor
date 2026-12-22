import {
  $convertFromMarkdownString,
  $convertToMarkdownString,
  type MultilineElementTransformer,
} from '@lexical/markdown';
import { $createQuoteNode, $isQuoteNode, QuoteNode } from '@lexical/rich-text';
import { $settleQuote } from './block-quote.ts';
import { markdownTransformers } from './markdown-transformers.ts';

const quoted = /^\s{0,3}>\s?/;
/** Deeper quotes stay text, so a line of a thousand `>` cannot nest. */
const tooDeep = /^(?:\s{0,3}>){17}/;

/** True for a line that is more than text, such as `- item` or an image. */
const startsBlock = (line: string): boolean =>
  line.trim() !== '' &&
  markdownTransformers.some((rule) =>
    rule.type === 'element'
      ? rule.regExp.test(line)
      : rule.type === 'multiline-element' && rule.regExpStart.test(line)
  );

/**
 * A quote that holds blocks: every line of them starts with `>`, and a bare `>`
 * stands between two blocks. A quote of plain lines is left to Lexical's rule.
 */
export const quoteTransformer: MultilineElementTransformer = {
  type: 'multiline-element',
  dependencies: [QuoteNode],
  regExpStart: quoted,
  replace: () => false,
  handleImportAfterStartMatch({ lines, rootNode, startLineIndex }) {
    let end = startLineIndex;
    while (end < lines.length && quoted.test(lines[end])) end++;
    const source = lines.slice(startLineIndex, end);
    if (source.some((line) => tooDeep.test(line))) return null;
    const body = source.map((line) => line.replace(quoted, ''));
    if (!(source.some((line) => /^\s*>$/.test(line)) || body.some(startsBlock)))
      return null;
    const quote = $createQuoteNode().setIsShadowRoot(true);
    rootNode.append(quote);
    $convertFromMarkdownString(body.join('\n'), markdownTransformers, quote);
    $settleQuote(quote);
    return [true, end - 1];
  },
  export(node) {
    if (!($isQuoteNode(node) && node.isShadowRoot())) return null;
    return $convertToMarkdownString(markdownTransformers, node)
      .replace(/^\n+|\n+$/g, '')
      .split('\n')
      .map((line) => (line ? `> ${line}` : '>'))
      .join('\n');
  },
};
