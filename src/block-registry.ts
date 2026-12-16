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
} from '@lexical/rich-text';
import { $setBlocksType } from '@lexical/selection';
import {
  $createParagraphNode,
  $isParagraphNode,
  type LexicalCommand,
  type LexicalEditor,
  type LexicalNode,
  type RangeSelection,
} from 'lexical';
import {
  ChevronsUpDown,
  Code,
  Columns3,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListChecks,
  ListOrdered,
  type LucideIcon,
  PanelTop,
  Pilcrow,
  Quote,
  Rows2,
  TextQuote,
} from 'lucide-react';

import {
  $createPullQuoteNode,
  $isPullQuoteNode,
  PullQuoteNode,
} from './pull-quote-node.ts';
import {
  $createSplitBlockNode,
  $isSplitBlockNode,
  SplitBlockNode,
} from './split-block.ts';

/**
 * How a block is edited. The registry is the only place that knows this, so a
 * new block cannot invent its own lifecycle.
 */
export type BlockSurface =
  | 'inline'
  /** Editable regions inside the same editor, e.g. the split block. */
  | 'regions'
  /** One or more separate Lexical editors owned by the block. */
  | 'nested'
  /** The block shows a summary and edits in a popover or sheet. */
  | 'preview'
  /** The block renders and handles its own interaction. */
  | 'custom';

export interface BlockSpec {
  id: string;
  label: string;
  /** Short marker shown in the slash menu, e.g. `#` or `---`. */
  hint?: string;
  icon: LucideIcon;
  surface: BlockSurface;
  /** Creates an empty block, ready to insert. */
  create: () => LexicalNode;
  /** Applies the type to the current selection. Present for text blocks only. */
  transform?: (selection: RangeSelection) => void;
  /** Block commands that replace the whole block through Lexical. */
  command?: LexicalCommand<void>;
  /** True when this node is the top-level element of the block. */
  matches: (node: LexicalNode) => boolean;
}

function regionSpecs(): BlockSpec[] {
  const layouts = [
    ['split', 'Two lanes', Rows2, 'front / back'],
    ['columns', 'Three columns', Columns3, ''],
    ['card', 'Card', PanelTop, 'title / body'],
    ['collapsible', 'Collapsible section', ChevronsUpDown, 'toggle'],
  ] as const;
  return layouts.map(([id, label, icon, hint]) => ({
    id,
    label,
    icon,
    hint,
    surface: 'regions',
    create: () => $createSplitBlockNode(id),
    matches: (node) => $isSplitBlockNode(node) && node.getLayout() === id,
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
  {
    id: 'h1',
    label: 'Heading 1',
    hint: '#',
    icon: Heading1,
    surface: 'inline',
    create: () => $createHeadingNode('h1'),
    transform: (selection) =>
      $setBlocksType(selection, () => $createHeadingNode('h1')),
    matches: (node) => $isHeadingNode(node) && node.getTag() === 'h1',
  },
  {
    id: 'h2',
    label: 'Heading 2',
    hint: '##',
    icon: Heading2,
    surface: 'inline',
    create: () => $createHeadingNode('h2'),
    transform: (selection) =>
      $setBlocksType(selection, () => $createHeadingNode('h2')),
    matches: (node) => $isHeadingNode(node) && node.getTag() === 'h2',
  },
  {
    id: 'h3',
    label: 'Heading 3',
    hint: '###',
    icon: Heading3,
    surface: 'inline',
    create: () => $createHeadingNode('h3'),
    transform: (selection) =>
      $setBlocksType(selection, () => $createHeadingNode('h3')),
    matches: (node) => $isHeadingNode(node) && node.getTag() === 'h3',
  },
  {
    id: 'bullet',
    label: 'Bulleted list',
    hint: '-',
    icon: List,
    surface: 'inline',
    create: () => $createListNode('bullet').append($createListItemNode()),
    command: INSERT_UNORDERED_LIST_COMMAND,
    matches: (node) => $isListNode(node) && node.getListType() === 'bullet',
  },
  {
    id: 'number',
    label: 'Numbered list',
    hint: '1.',
    icon: ListOrdered,
    surface: 'inline',
    create: () => $createListNode('number').append($createListItemNode()),
    command: INSERT_ORDERED_LIST_COMMAND,
    matches: (node) => $isListNode(node) && node.getListType() === 'number',
  },
  {
    id: 'check',
    label: 'Checklist',
    hint: '[]',
    icon: ListChecks,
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
    icon: TextQuote,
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
    transform: (selection) =>
      $setBlocksType(selection, () => $createCodeNode()),
    matches: (node) => $isCodeNode(node),
  },
  ...regionSpecs(),
];

export const blockSpecsById = new Map(
  blockSpecs.map((spec) => [spec.id, spec])
);

/** Specs that can replace a text block; insert-only blocks have no transform. */
export const textBlockSpecs = blockSpecs.filter(
  (spec) => spec.transform !== undefined || spec.command !== undefined
);

/** Match menus and commands to the nodes registered by the host. */
export function supportsBlock(editor: LexicalEditor, id: string): boolean {
  if (id === 'pullQuote') return editor.hasNodes([PullQuoteNode]);
  return (
    blockSpec(id)?.surface !== 'regions' || editor.hasNodes([SplitBlockNode])
  );
}

export function blockSpec(id: string): BlockSpec | undefined {
  return blockSpecsById.get(id);
}
