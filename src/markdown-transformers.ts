import {
  TEXT_FORMAT_TRANSFORMERS,
  TEXT_MATCH_TRANSFORMERS,
  type Transformer,
} from '@lexical/markdown';
import {
  bulletedList,
  callout,
  checklist,
  divider,
  extendedBlocks,
  headings,
  numberedList,
  quote,
  unique,
} from './built-in/index.ts';
import type { NodeBlockDefinition } from './define-node-block.ts';
import { imageTransformer } from './image-markdown.ts';
import { codeGroupTransformer, tableTransformer } from './markdown-blocks.ts';
import { codeTransformer } from './markdown-code.ts';
import { setBuiltInRules } from './markdown-rules.ts';

const rules = (...blocks: NodeBlockDefinition[]): Transformer[] =>
  unique(blocks.flatMap(({ markdown = [] }) => markdown));

/**
 * Input rules and Markdown conversion in one array. Every consumer gets the same
 * transformer set, so what you can type is what you can import and export.
 *
 * The first rule that fits a line wins: `- [ ] item` is a checklist before it is
 * a bulleted list, and `> [!NOTE]` a callout before it is a quote.
 */
export const markdownTransformers: Transformer[] = unique([
  ...rules(checklist, callout),
  ...rules(...headings, quote, bulletedList, numberedList),
  codeTransformer,
  tableTransformer,
  imageTransformer,
  ...rules(...extendedBlocks),
  codeGroupTransformer,
  ...TEXT_FORMAT_TRANSFORMERS,
  ...TEXT_MATCH_TRANSFORMERS,
  ...rules(divider),
]);

setBuiltInRules(markdownTransformers);
