import {
  $convertFromMarkdownString,
  type MultilineElementTransformer,
} from '@lexical/markdown';
import { $createHeadingNode, HeadingNode } from '@lexical/rich-text';
import { $createParagraphNode, $isElementNode } from 'lexical';
import { figureTransformer } from './image-markdown-figure.ts';
import { tableTransformer } from './markdown-blocks.ts';
import { $markdownRules } from './markdown-rules.ts';

/** A line of text with `===` or `---` below it. It is written with `#`. */
const underlinedHeading: MultilineElementTransformer = {
  type: 'multiline-element',
  dependencies: [HeadingNode],
  regExpStart: /^ {0,3}(?![-*+>|#`~<:[\]]|\d+[.)]\s)[^\s].*$/,
  replace: () => false,
  handleImportAfterStartMatch({ lines, rootNode, startLineIndex: start }) {
    const line = /^ {0,3}(={2,}|-{3,})\s*$/.exec(lines[start + 1] ?? '')?.[1];
    // Below a longer text, the line can also be a divider.
    if (!line || lines[start - 1]?.trim()) return null;
    const holder = $createParagraphNode();
    $convertFromMarkdownString(lines[start].trim(), $markdownRules(), holder);
    const text = holder.getFirstChild();
    if (!$isElementNode(text)) return null;
    const heading = $createHeadingNode(line.startsWith('=') ? 'h1' : 'h2');
    rootNode.append(heading.append(...text.getChildren()));
    return [true, start + 1];
  },
};

/** A table without a bar at the start of its rows. */
const openTable: MultilineElementTransformer = {
  ...tableTransformer,
  regExpStart: /^(?=[^|]*[^|\\]\|)(?! {0,3}(?:>|[-*+] |\d+[.)] ))/,
  export: () => null,
};

/** What other tools write. It is only read, so typing does not know it. */
export const otherForms: readonly MultilineElementTransformer[] = [
  figureTransformer,
  underlinedHeading,
  openTable,
];
