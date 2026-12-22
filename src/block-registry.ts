import { $createCodeNode, $isCodeNode } from '@lexical/code';
import {
  $createListItemNode,
  $createListNode,
  $isListNode,
  INSERT_CHECK_LIST_COMMAND,
  INSERT_ORDERED_LIST_COMMAND,
  INSERT_UNORDERED_LIST_COMMAND,
} from '@lexical/list';
import {
  $createHeadingNode,
  $createQuoteNode,
  $isHeadingNode,
  $isQuoteNode,
  type HeadingTagType,
} from '@lexical/rich-text';
import { $setBlocksType } from '@lexical/selection';
import { $createParagraphNode, $isParagraphNode } from 'lexical';
import {
  Code,
  Heading1,
  Heading2,
  Heading3,
  Heading4,
  Heading5,
  Heading6,
  Info,
  List,
  ListChecks,
  ListOrdered,
  type LucideIcon,
  Pilcrow,
  Quote,
  TextQuote,
} from 'lucide-react';
import type { BlockSpec } from './block-spec.ts';
import { $createEmptyCallout, $isCalloutNode } from './callout-node.ts';
import { $mergeIntoCodeBlock } from './code-block-convert.ts';
import { $isCodeGroupNode } from './code-group-node.ts';
import { listIcon, mirrored } from './mirrored-icon.tsx';
import { $createPullQuoteNode, $isPullQuoteNode } from './pull-quote-node.ts';
import { regionSpecs } from './region-specs.ts';

const headings = [
  ['h1', 'Heading 1', Heading1],
  ['h2', 'Heading 2', Heading2],
  ['h3', 'Heading 3', Heading3],
  ['h4', 'Heading 4', Heading4],
  ['h5', 'Heading 5', Heading5],
  ['h6', 'Heading 6', Heading6],
] as const satisfies readonly (readonly [HeadingTagType, string, LucideIcon])[];

function headingSpecs(): BlockSpec[] {
  return headings.map(([tag, label, icon], index) => ({
    id: tag,
    label,
    icon,
    hint: '#'.repeat(index + 1),
    surface: 'inline',
    offMenu: index > 3,
    create: () => $createHeadingNode(tag),
    transform: (selection) =>
      $setBlocksType(selection, () => $createHeadingNode(tag)),
    matches: (node) => $isHeadingNode(node) && node.getTag() === tag,
  }));
}

/**
 * Every block the editor knows about. Order is the order the block selector
 * shows, so text blocks stay above the insert-only ones.
 */
export const blockSpecs: BlockSpec[] = [
  {
    id: 'paragraph',
    label: 'Text',
    icon: Pilcrow,
    surface: 'inline',
    create: () => $createParagraphNode(),
    transform: (selection) =>
      $setBlocksType(selection, () => $createParagraphNode()),
    matches: (node) => $isParagraphNode(node),
  },
  ...headingSpecs(),
  {
    id: 'bullet',
    label: 'Bulleted list',
    hint: '-',
    icon: mirrored(List),
    surface: 'inline',
    create: () => $createListNode('bullet').append($createListItemNode()),
    command: INSERT_UNORDERED_LIST_COMMAND,
    matches: (node) => $isListNode(node) && node.getListType() === 'bullet',
  },
  {
    id: 'number',
    label: 'Numbered list',
    hint: '1.',
    icon: listIcon(ListOrdered),
    surface: 'inline',
    create: () => $createListNode('number').append($createListItemNode()),
    command: INSERT_ORDERED_LIST_COMMAND,
    matches: (node) => $isListNode(node) && node.getListType() === 'number',
  },
  {
    id: 'check',
    label: 'Checklist',
    hint: '[]',
    icon: listIcon(ListChecks),
    surface: 'inline',
    create: () => $createListNode('check').append($createListItemNode()),
    command: INSERT_CHECK_LIST_COMMAND,
    matches: (node) => $isListNode(node) && node.getListType() === 'check',
  },
  {
    id: 'quote',
    label: 'Quote',
    hint: '>',
    icon: Quote,
    surface: 'inline',
    create: () => $createQuoteNode(),
    transform: (selection) =>
      $setBlocksType(selection, () => $createQuoteNode()),
    matches: (node) => $isQuoteNode(node),
  },
  {
    id: 'pullQuote',
    label: 'Pull quote',
    icon: mirrored(TextQuote),
    surface: 'inline',
    create: () => $createPullQuoteNode(),
    transform: (selection) =>
      $setBlocksType(selection, () => $createPullQuoteNode()),
    matches: (node) => $isPullQuoteNode(node),
  },
  {
    id: 'code',
    label: 'Code block',
    hint: '```',
    icon: Code,
    surface: 'inline',
    create: () => $createCodeNode(),
    transform: $mergeIntoCodeBlock,
    matches: (node) => $isCodeNode(node) || $isCodeGroupNode(node),
  },
  {
    id: 'callout',
    label: 'Callout',
    hint: '!',
    icon: Info,
    surface: 'regions',
    create: $createEmptyCallout,
    matches: $isCalloutNode,
  },
  ...regionSpecs(),
];

export const blockSpecsById = new Map(
  blockSpecs.map((spec) => [spec.id, spec])
);

/** Blocks offered by the slash menu, the gutter menu and the block selector. */
export const menuBlockSpecs = blockSpecs.filter((spec) => !spec.offMenu);

/** Specs that can replace a text block; insert-only blocks have no transform. */
export const textBlockSpecs = menuBlockSpecs.filter(
  (spec) => spec.transform !== undefined || spec.command !== undefined
);

export function blockSpec(id: string): BlockSpec | undefined {
  return blockSpecsById.get(id);
}
