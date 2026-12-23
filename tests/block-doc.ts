import { $createCodeNode, $isCodeNode, CodeNode } from '@lexical/code';
import { createEmptyHistoryState, registerHistory } from '@lexical/history';
import { LinkNode } from '@lexical/link';
import {
  $createListItemNode,
  $createListNode,
  $isListItemNode,
  $isListNode,
  ListItemNode,
  type ListNode,
  ListNode as ListNodeClass,
  type ListType,
  registerList,
} from '@lexical/list';
import {
  $createHorizontalRuleNode,
  $isHorizontalRuleNode,
  HorizontalRuleNode,
} from '@lexical/react/LexicalHorizontalRuleNode';
import {
  $createHeadingNode,
  $createQuoteNode,
  $isHeadingNode,
  $isQuoteNode,
  HeadingNode,
  type HeadingTagType,
  QuoteNode,
  registerRichText,
} from '@lexical/rich-text';
import {
  $createTableNodeWithDimensions,
  $isTableNode,
  TableCellNode,
  TableNode,
  TableRowNode,
} from '@lexical/table';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  $isElementNode,
  createEditor,
  type ElementNode,
  type LexicalEditor,
  type LexicalNode,
  UNDO_COMMAND,
} from 'lexical';
import { $allBlocks } from '../src/block-around.ts';
import {
  $createCalloutNode,
  $isCalloutNode,
  CalloutNode,
} from '../src/callout-node.ts';
import { $createImageNode, ImageNode } from '../src/image-node.tsx';
import { PullQuoteNode } from '../src/pull-quote-node.ts';
import { laneIds } from '../src/region-dom.ts';
import {
  $createSplitBlockNode,
  $createSplitLaneNode,
  $isSplitBlockNode,
  $splitLanes,
  type RegionLayout,
  SplitBlockNode,
  SplitLaneNode,
} from '../src/split-block.ts';
import { registerSplitBlock } from '../src/split-block-keys.ts';

/**
 * Documents as text, one block per line, two spaces per level:
 *   text, # text, - item, 1. item, [ ] item, > quote, ``` code
 *   <hr>, <table>, <image>
 *   <image> A, and <image> +B for one that stands beside it
 *   <toggle> title, <card> title with body blocks below
 *   <columns>, <sideBySide> or <split> with one `|` line per column
 *   > with blocks below it is a quote that holds blocks
 *   <callout> with blocks below it
 */
interface Line {
  text: string;
  children: Line[];
}

function parse(source: string): Line[] {
  const rows = source.split('\n').filter((row) => row.trim());
  const margin = rows[0]?.search(/\S/) ?? 0;
  const root: Line = { text: '', children: [] };
  const path = [root];
  for (const row of rows) {
    const level = (row.search(/\S/) - margin) / 2;
    const line = { text: row.trim(), children: [] };
    path[level].children.push(line);
    path[level + 1] = line;
    path.length = level + 2;
  }
  return root.children;
}

const markers: [RegExp, ListType][] = [
  [/^- ?/, 'bullet'],
  [/^\d+\. ?/, 'number'],
  [/^\[[ x]\] ?/, 'check'],
];
const layouts: Record<string, RegionLayout> = {
  '<toggle>': 'collapsible',
  '<card>': 'card',
  '<columns>': 'columns',
  '<split>': 'split',
  '<sideBySide>': 'sideBySide',
};

const write = <T extends ElementNode>(node: T, text: string): T =>
  text ? node.append($createTextNode(text)) : node;

const $refill = (lane: ElementNode, lines: Line[]) =>
  lane.splice(0, lane.getChildrenSize(), $build(lines));

function $region(line: Line, layout: RegionLayout): LexicalNode {
  const block = $createSplitBlockNode(layout);
  if (layout !== 'card' && layout !== 'collapsible') {
    block.setLaneCount(line.children.length);
    block.splice(
      0,
      block.getChildrenSize(),
      line.children.map((lane, index) => {
        const node = $createSplitLaneNode(laneIds[index]);
        $refill(node, lane.children);
        return node;
      })
    );
    return block;
  }
  const lanes = $splitLanes(block);
  const title = lanes[0].getFirstChildOrThrow();
  if ($isElementNode(title)) write(title, line.text.replace(/^<\w+> ?/, ''));
  if (line.children.length) $refill(lanes[1], line.children);
  return block;
}

function $block(line: Line): LexicalNode {
  const { text, children } = line;
  const layout = layouts[text.split(' ')[0]];
  if (layout) return $region(line, layout);
  if (text === '<callout>')
    return $createCalloutNode().append(...$build(children));
  if (text === '<hr>') return $createHorizontalRuleNode();
  if (text.startsWith('<image>')) {
    const [, beside, altText] = /^<image> ?(\+?)(.*)$/.exec(text) ?? [];
    const row = beside ? true : undefined;
    return $createImageNode({ src: '/icon-192.png', altText, row });
  }
  if (text === '<table>') return $createTableNodeWithDimensions(1, 2);
  if (text === '_') return $createParagraphNode();
  if (text.startsWith('``` '))
    return write($createCodeNode(), text.slice(4).replaceAll('\\n', '\n'));
  if (text.startsWith('>')) {
    const quote = write($createQuoteNode(), text.slice(2));
    if (!children.length) return quote;
    return quote.setIsShadowRoot(true).append(...$build(children));
  }
  const heading = /^(#+) /.exec(text);
  if (heading)
    return write(
      $createHeadingNode(`h${heading[1].length}` as HeadingTagType),
      text.slice(heading[0].length)
    );
  return write($createParagraphNode(), text);
}

function $build(lines: Line[]): LexicalNode[] {
  const nodes: LexicalNode[] = [];
  let list: ListNode | null = null;
  for (const line of lines) {
    const marker = markers.find(([pattern]) => pattern.test(line.text));
    if (!marker) {
      list = null;
      nodes.push($block(line));
      continue;
    }
    const [pattern, type] = marker;
    if (list?.getListType() !== type) {
      const start = Number.parseInt(line.text, 10) || 1;
      list = $createListNode(type, start);
      nodes.push(list);
    }
    const item = write($createListItemNode(), line.text.replace(pattern, ''));
    if (line.text.startsWith('[x]')) item.setChecked(true);
    list.append(item);
    for (const nested of $build(line.children))
      list.append($createListItemNode().append(nested));
  }
  return nodes;
}

function $printList(list: ListNode, pad: string): string[] {
  const type = list.getListType();
  return list.getChildren().flatMap((item) => {
    if (!$isListItemNode(item)) return [`${pad}?? ${item.getType()}`];
    if (item.getChildren().some($isListNode))
      return item
        .getChildren()
        .flatMap((nested) =>
          $isListNode(nested)
            ? $printList(nested, `${pad}  `)
            : [`${pad}  ?? ${nested.getType()}`]
        );
    const mark = {
      bullet: '-',
      number: `${item.getValue()}.`,
      check: item.getChecked() ? '[x]' : '[ ]',
    }[type];
    return [`${pad}${mark} ${item.getTextContent()}`.trimEnd()];
  });
}

function $print(node: LexicalNode, pad: string): string[] {
  const inner = `${pad}  `;
  if ($isListNode(node)) return $printList(node, pad);
  if ($isHorizontalRuleNode(node)) return [`${pad}<hr>`];
  if (node instanceof ImageNode) {
    const name = `${node.isBeside() ? '+' : ''}${node.getImage().altText}`;
    return [`${pad}<image> ${name}`.trimEnd()];
  }
  if ($isTableNode(node)) return [`${pad}<table>`];
  if (!$isElementNode(node)) return [`${pad}?? ${node.getType()}`];
  const text = node.getTextContent();
  const all = (parent: ElementNode, by: string) =>
    parent.getChildren().flatMap((child) => $print(child, by));
  if ($isSplitBlockNode(node)) {
    const lanes = $splitLanes(node);
    const layout = node.getLayout();
    if (layout !== 'card' && layout !== 'collapsible')
      return [
        `${pad}<${layout}>`,
        ...lanes.flatMap((lane) => [`${inner}|`, ...all(lane, `${inner}  `)]),
      ];
    const name = layout === 'card' ? 'card' : 'toggle';
    return [
      `${pad}<${name}> ${lanes[0].getTextContent()}`.trimEnd(),
      ...all(lanes[1], inner),
    ];
  }
  if ($isCalloutNode(node)) return [`${pad}<callout>`, ...all(node, inner)];
  if ($isQuoteNode(node))
    return node.isShadowRoot()
      ? [`${pad}>`, ...all(node, inner)]
      : [`${pad}> ${text}`];
  if ($isHeadingNode(node))
    return [`${pad}${'#'.repeat(Number(node.getTag()[1]))} ${text}`];
  if ($isCodeNode(node))
    return [`${pad}\`\`\` ${text.replaceAll('\n', '\\n')}`];
  if (node.getType() !== 'paragraph')
    return [`${pad}<${node.getType()}> ${text}`];
  return [pad + (text || '_')];
}

/** Replaces the document. Must run inside an update. */
export const $write = (source: string) =>
  $getRoot()
    .clear()
    .append(...$build(parse(source)));

export const read = (editor: LexicalEditor): string =>
  editor
    .getEditorState()
    .read(() =>
      $getRoot()
        .getChildren()
        .flatMap((node) => $print(node, ''))
    )
    .join('\n');

/** The same text without the margin a template string has in a test. */
export function text(source: string): string {
  const rows = source.split('\n').filter((row) => row.trim());
  const margin = rows[0]?.search(/\S/) ?? 0;
  return rows.map((row) => row.slice(margin)).join('\n');
}

export function editorWith(source: string): LexicalEditor {
  const editor = createEditor({
    nodes: [
      HeadingNode,
      QuoteNode,
      PullQuoteNode,
      CodeNode,
      ListNodeClass,
      ListItemNode,
      LinkNode,
      TableNode,
      TableRowNode,
      TableCellNode,
      HorizontalRuleNode,
      ImageNode,
      SplitBlockNode,
      SplitLaneNode,
      CalloutNode,
    ],
    onError(error) {
      throw error;
    },
  });
  registerRichText(editor);
  registerList(editor);
  registerSplitBlock(editor);
  editor.update(
    () =>
      $getRoot()
        .clear()
        .append(...$build(parse(source))),
    {
      discrete: true,
    }
  );
  registerHistory(editor, createEmptyHistoryState(), 300);
  editor.update(() => $getRoot().selectStart(), { discrete: true });
  return editor;
}

/** Keys of the blocks whose own text is one of `names`. */
export function keysOf(editor: LexicalEditor, ...names: string[]): string[] {
  return editor.getEditorState().read(() => {
    const blocks = $allBlocks();
    return names.map((name) => {
      const found = blocks.find((block) =>
        /^[<>]/.test(name)
          ? $print(block, '')[0].startsWith(name)
          : !$isSplitBlockNode(block) &&
            !$isCalloutNode(block) &&
            block.getTextContent() === name
      );
      if (!found) throw new Error(`No block "${name}"`);
      return found.getKey();
    });
  });
}

export const flush = (editor: LexicalEditor) =>
  editor.update(() => undefined, { discrete: true });

export function undo(editor: LexicalEditor): void {
  editor.dispatchCommand(UNDO_COMMAND, undefined);
  flush(editor);
}
