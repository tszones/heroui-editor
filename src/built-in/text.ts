import {
  $createListItemNode,
  $createListNode,
  $isListNode,
  INSERT_CHECK_LIST_COMMAND,
  INSERT_ORDERED_LIST_COMMAND,
  INSERT_UNORDERED_LIST_COMMAND,
  ListItemNode,
  ListNode,
  type ListType,
} from '@lexical/list';
import {
  CHECK_LIST,
  ORDERED_LIST,
  QUOTE,
  UNORDERED_LIST,
} from '@lexical/markdown';
import {
  $createHeadingNode,
  $createQuoteNode,
  $isHeadingNode,
  HeadingNode,
  type HeadingTagType,
  QuoteNode,
} from '@lexical/rich-text';
import { $setBlocksType } from '@lexical/selection';
import { $createParagraphNode, ParagraphNode } from 'lexical';
import {
  Heading1,
  Heading2,
  Heading3,
  Heading4,
  Heading5,
  Heading6,
  List,
  ListChecks,
  ListOrdered,
  type LucideIcon,
  Pilcrow,
  Quote,
} from 'lucide-react';
import { defineNodeBlock } from '../define-node-block.ts';
import { headingTransformer } from '../heading-levels.ts';
import { listIcon, mirrored } from '../mirrored-icon.tsx';
import { quoteTransformer } from '../quote-markdown.ts';

export const paragraph = defineNodeBlock({
  type: 'paragraph',
  label: 'Text',
  icon: Pilcrow,
  nodes: [ParagraphNode],
  create: () => $createParagraphNode(),
  convert: (selection) =>
    $setBlocksType(selection, () => $createParagraphNode()),
});

const levels: readonly (readonly [HeadingTagType, LucideIcon])[] = [
  ['h1', Heading1],
  ['h2', Heading2],
  ['h3', Heading3],
  ['h4', Heading4],
  ['h5', Heading5],
  ['h6', Heading6],
];

/** The menus show the levels of `headingLevels`. */
export const headings = levels.map(([tag, icon], index) =>
  defineNodeBlock({
    type: tag,
    label: `Heading ${index + 1}`,
    hint: '#'.repeat(index + 1),
    icon,
    nodes: [HeadingNode],
    create: () => $createHeadingNode(tag),
    convert: (selection) =>
      $setBlocksType(selection, () => $createHeadingNode(tag)),
    matches: (node) => $isHeadingNode(node) && node.getTag() === tag,
    markdown: [headingTransformer],
  })
);

const list = (type: ListType) => ({
  nodes: [ListNode, ListItemNode],
  create: () => $createListNode(type).append($createListItemNode()),
  matches: (node: unknown) =>
    node instanceof ListNode &&
    $isListNode(node) &&
    node.getListType() === type,
});

export const bulletedList = defineNodeBlock({
  type: 'bullet',
  label: 'Bulleted list',
  hint: '-',
  icon: mirrored(List),
  ...list('bullet'),
  command: INSERT_UNORDERED_LIST_COMMAND,
  markdown: [UNORDERED_LIST],
});

export const numberedList = defineNodeBlock({
  type: 'number',
  label: 'Numbered list',
  hint: '1.',
  icon: listIcon(ListOrdered),
  ...list('number'),
  command: INSERT_ORDERED_LIST_COMMAND,
  markdown: [ORDERED_LIST],
});

export const checklist = defineNodeBlock({
  type: 'check',
  label: 'Checklist',
  hint: '[]',
  icon: listIcon(ListChecks),
  ...list('check'),
  command: INSERT_CHECK_LIST_COMMAND,
  markdown: [CHECK_LIST],
});

export const quote = defineNodeBlock({
  type: 'quote',
  label: 'Quote',
  hint: '>',
  icon: Quote,
  nodes: [QuoteNode],
  create: () => $createQuoteNode(),
  convert: (selection) => $setBlocksType(selection, () => $createQuoteNode()),
  markdown: [quoteTransformer, QUOTE],
});
