import {
  CHECK_LIST,
  CODE,
  type ElementTransformer,
  LINK,
  ORDERED_LIST,
  QUOTE,
  type Transformer,
  UNORDERED_LIST,
} from '@lexical/markdown';
import type { LexicalEditor } from 'lexical';
import { isBlockAllowed } from './block-access.ts';
import { embedTransformer } from './embed.ts';
import { type FormatId, formatIds, isFormatAllowed } from './format-access.ts';
import { headingTransformer } from './heading-markdown.ts';
import { horizontalRuleTransformer } from './horizontal-rule-markdown.ts';
import { $countOnFromTyped } from './list-continue.ts';
import { letteredListRule } from './list-numbering-rule.ts';
import { codeTransformer } from './markdown-code.ts';
import { displayMath, inlineMath } from './markdown-equation.ts';

const ids = new Map<Transformer, string>([
  [CHECK_LIST, 'check'],
  [UNORDERED_LIST, 'bullet'],
  [ORDERED_LIST, 'number'],
  [letteredListRule, 'number'],
  [QUOTE, 'quote'],
  [CODE, 'code'],
  [codeTransformer, 'code'],
  [embedTransformer, 'embed'],
  [displayMath, 'equation'],
  [inlineMath, 'equation'],
  [horizontalRuleTransformer, 'divider'],
]);

const countingRule: ElementTransformer = {
  ...ORDERED_LIST,
  replace: (...line) => {
    const done = ORDERED_LIST.replace(...line);
    if (done !== false) $countOnFromTyped();
    return done;
  },
};

const isFormat = (format: string): format is FormatId =>
  (formatIds as readonly string[]).includes(format);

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
      if (
        rule.type === 'text-format' &&
        !rule.format.every(
          (format) => !isFormat(format) || isFormatAllowed(editor, format)
        )
      )
        return false;
      if (
        rule === letteredListRule &&
        !isFormatAllowed(editor, 'listNumbering')
      )
        return false;
      if (rule === LINK) return isFormatAllowed(editor, 'link');
      const id = ids.get(rule);
      return !id || isBlockAllowed(editor, id);
    })
    .map((rule) => {
      if (rule === ORDERED_LIST) return countingRule;
      return rule === headingTransformer
        ? ({
            ...headingTransformer,
            replace: (parent, children, match, isImport) =>
              isBlockAllowed(editor, 'h' + match[1].length)
                ? headingTransformer.replace(parent, children, match, isImport)
                : false,
          } satisfies ElementTransformer)
        : rule;
    });
}
