import {
  CHECK_LIST,
  CODE,
  type ElementTransformer,
  ORDERED_LIST,
  QUOTE,
  type Transformer,
  UNORDERED_LIST,
} from '@lexical/markdown';
import type { LexicalEditor } from 'lexical';
import { isBlockAllowed } from './block-access.ts';
import { embedTransformer } from './embed.ts';
import { headingTransformer } from './heading-markdown.ts';
import { horizontalRuleTransformer } from './horizontal-rule.ts';
import { displayMath, inlineMath } from './markdown-equation.ts';

const ids = new Map<Transformer, string>([
  [CHECK_LIST, 'check'],
  [UNORDERED_LIST, 'bullet'],
  [ORDERED_LIST, 'number'],
  [QUOTE, 'quote'],
  [CODE, 'code'],
  [embedTransformer, 'embed'],
  [displayMath, 'equation'],
  [inlineMath, 'equation'],
  [horizontalRuleTransformer, 'divider'],
]);

/**
 * Leave `# ` or `- ` as typed when the host does not allow that block. Pasted
 * Markdown keeps every rule: the block limits turn the result into text.
 */
export function typingRules(
  editor: LexicalEditor,
  rules: readonly Transformer[]
): Transformer[] {
  return rules
    .filter((rule) => {
      const id = ids.get(rule);
      return !id || isBlockAllowed(editor, id);
    })
    .map((rule) =>
      rule === headingTransformer
        ? ({
            ...headingTransformer,
            replace: (parent, children, match, isImport) =>
              isBlockAllowed(editor, 'h' + match[1].length)
                ? headingTransformer.replace(parent, children, match, isImport)
                : false,
          } satisfies ElementTransformer)
        : rule
    );
}
