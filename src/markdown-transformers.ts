import {
  CHECK_LIST,
  ELEMENT_TRANSFORMERS,
  MULTILINE_ELEMENT_TRANSFORMERS,
  TEXT_FORMAT_TRANSFORMERS,
  TEXT_MATCH_TRANSFORMERS,
} from '@lexical/markdown';
import { embedTransformer } from './embed.ts';
import { horizontalRuleTransformer } from './horizontal-rule.ts';
import {
  imageTransformer,
  splitTransformer,
  tableTransformer,
} from './markdown-blocks.ts';
import { displayMath, inlineMath } from './markdown-equation.ts';

/**
 * Input rules and Markdown conversion in one array. Every consumer gets the same
 * transformer set, so what you can type is what you can import and export.
 *
 * `CHECK_LIST` must come first: the bullet-list transformer would otherwise
 * claim `- [ ] item` before the checklist one sees it.
 */
export const markdownTransformers = [
  CHECK_LIST,
  ...ELEMENT_TRANSFORMERS,
  ...MULTILINE_ELEMENT_TRANSFORMERS,
  tableTransformer,
  imageTransformer,
  embedTransformer,
  displayMath,
  inlineMath,
  splitTransformer,
  ...TEXT_FORMAT_TRANSFORMERS,
  ...TEXT_MATCH_TRANSFORMERS,
  horizontalRuleTransformer,
];
