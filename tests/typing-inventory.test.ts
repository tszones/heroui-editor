import { expect, test } from 'bun:test';
import {
  CHECK_LIST,
  HEADING,
  LINK,
  ORDERED_LIST,
  QUOTE,
  UNORDERED_LIST,
  type Transformer,
} from '@lexical/markdown';
import {
  checkLists,
  codeBlocks,
  headings,
  links,
  lists,
  quotes,
} from '../src/block-editor-entry.ts';
import { calloutTransformer } from '../src/callout-markdown.ts';
import { blockSearchTerms } from '../src/chinese-search.ts';
import { embedTransformer } from '../src/embed.ts';
import { footnoteTransformer } from '../src/footnote-markdown.ts';
import { headingTransformer } from '../src/heading-markdown.ts';
import { horizontalRuleTransformer } from '../src/horizontal-rule-markdown.ts';
import { imageTransformer } from '../src/image-markdown.ts';
import { tableTransformer } from '../src/markdown-blocks.ts';
import { codeTransformer } from '../src/markdown-code.ts';
import { displayMath, inlineMath } from '../src/markdown-equation.ts';
import { fileTransformer } from '../src/markdown-files.ts';
import {
  codeGroupTransformer,
  splitTransformer,
} from '../src/markdown-groups.ts';
import { markdownTransformers } from '../src/markdown-transformers.ts';
import { quoteTransformer } from '../src/quote-markdown.ts';
import { shortcuts } from '../src/shortcuts.tsx';
import { slashItems } from '../src/slash-menu-items.ts';
import { signsOf } from '../src/trigger-signs.ts';

// When registration changes, classify the new rule and add its input cases.
// A converter alone does not imply that typing its import syntax is supported.
test('account for built-in typing rules and conversion-only rules', () => {
  const typed: Transformer[] = [
    CHECK_LIST,
    headingTransformer,
    QUOTE,
    UNORDERED_LIST,
    ORDERED_LIST,
    codeTransformer,
    LINK,
    horizontalRuleTransformer,
  ];
  const conversion: Transformer[] = [
    calloutTransformer,
    quoteTransformer,
    tableTransformer,
    imageTransformer,
    embedTransformer,
    fileTransformer,
    displayMath,
    inlineMath,
    footnoteTransformer,
    splitTransformer,
    codeGroupTransformer,
  ];
  const formats = markdownTransformers.filter(
    (rule) => rule.type === 'text-format'
  );
  expect(formats.map((rule) => rule.tag)).toEqual([
    '`',
    '***',
    '___',
    '**',
    '__',
    '==',
    '*',
    '_',
    '~~',
  ]);
  expect(
    markdownTransformers.filter(
      (r) => !conversion.includes(r) && r.type !== 'text-format'
    )
  ).toEqual(typed);
  expect(markdownTransformers.filter((r) => conversion.includes(r))).toEqual(
    conversion
  );
  expect(
    markdownTransformers.flatMap((rule) =>
      rule.type === 'text-match' && rule.trigger ? [rule.trigger] : []
    )
  ).toEqual([')']);
});

test('BlockEditor kits opt into the corresponding Markdown shortcuts', async () => {
  const kits = [headings, quotes, lists, checkLists, links, codeBlocks];
  const rules = await Promise.all(kits.map((kit) => kit.markdown?.()));
  expect(rules.flat()).toEqual([
    HEADING,
    QUOTE,
    UNORDERED_LIST,
    ORDERED_LIST,
    CHECK_LIST,
    LINK,
    codeTransformer,
  ]);
});

test('built-in triggers, shortcut help and slash command vocabulary', () => {
  expect(['/', ':', '@'].map(signsOf)).toEqual([
    ['/', '、', '／', '；'],
    [':', '：'],
    ['@', '＠'],
  ]);
  expect(Object.keys(shortcuts)).toEqual([
    'bold',
    'italic',
    'underline',
    'strikethrough',
    'code',
    'link',
    'find',
    'undo',
    'redo',
  ]);
  expect(slashItems.filter((item) => !blockSearchTerms(item.id))).toEqual([]);
});
