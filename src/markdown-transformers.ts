import {
  CHECK_LIST,
  ORDERED_LIST,
  QUOTE,
  TEXT_FORMAT_TRANSFORMERS,
  TEXT_MATCH_TRANSFORMERS,
  type Transformer,
  UNORDERED_LIST,
} from '@lexical/markdown';
import { calloutTransformer } from './callout-markdown.ts';
import { embedTransformer } from './embed.ts';
import { footnoteTransformer } from './footnote-markdown.ts';
import { headingTransformer } from './heading-markdown.ts';
import { horizontalRuleTransformer } from './horizontal-rule-markdown.ts';
import { imageTransformer } from './image-markdown.ts';
import { tableTransformer } from './markdown-blocks.ts';
import { codeTransformer } from './markdown-code.ts';
import { displayMath, inlineMath } from './markdown-equation.ts';
import { fileTransformer } from './markdown-files.ts';
import { codeGroupTransformer, splitTransformer } from './markdown-groups.ts';
import { setBuiltInRules } from './markdown-rules.ts';
import { quoteTransformer } from './quote-markdown.ts';

/**
 * Input rules and Markdown conversion in one array. Every consumer gets the same
 * transformer set, so what you can type is what you can import and export. The
 * built-in blocks do not name their rules themselves: those load with the
 * writing part, the blocks with the page.
 *
 * The first rule that fits a line wins: `- [ ] item` is a checklist before it is
 * a bulleted list, and `> [!NOTE]` a callout before it is a quote.
 */
export const markdownTransformers: Transformer[] = [
  CHECK_LIST,
  calloutTransformer,
  headingTransformer,
  quoteTransformer,
  QUOTE,
  UNORDERED_LIST,
  ORDERED_LIST,
  codeTransformer,
  tableTransformer,
  imageTransformer,
  embedTransformer,
  fileTransformer,
  displayMath,
  inlineMath,
  footnoteTransformer,
  splitTransformer,
  codeGroupTransformer,
  ...TEXT_FORMAT_TRANSFORMERS,
  ...TEXT_MATCH_TRANSFORMERS,
  horizontalRuleTransformer,
];

setBuiltInRules(markdownTransformers);
