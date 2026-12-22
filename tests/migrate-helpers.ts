import { CodeNode } from '@lexical/code';
import { LinkNode } from '@lexical/link';
import { ListItemNode, ListNode } from '@lexical/list';
import { HorizontalRuleNode } from '@lexical/react/LexicalHorizontalRuleNode';
import { HeadingNode, QuoteNode } from '@lexical/rich-text';
import { TableCellNode, TableNode, TableRowNode } from '@lexical/table';
import { createEditor, type SerializedEditorState } from 'lexical';
import { CalloutNode } from '../src/callout-node.ts';
import { EmbedNode, EquationNode, ImageNode } from '../src/index.ts';
import { SplitBlockNode, SplitLaneNode } from '../src/split-block.ts';

/** Loads converted JSON with the real nodes and saves it again. */
export function reload(state: SerializedEditorState) {
  const editor = createEditor({
    nodes: [
      CalloutNode,
      CodeNode,
      EmbedNode,
      EquationNode,
      HeadingNode,
      HorizontalRuleNode,
      ImageNode,
      LinkNode,
      ListItemNode,
      ListNode,
      QuoteNode,
      SplitBlockNode,
      SplitLaneNode,
      TableCellNode,
      TableNode,
      TableRowNode,
    ],
    onError(error) {
      throw error;
    },
  });
  return editor.parseEditorState(JSON.stringify(state)).toJSON();
}

/**
 * A paragraph also remembers the format of its first text. The editor fills
 * that in while loading, so it is not part of the comparison.
 */
export function savedText(state: SerializedEditorState): unknown {
  return JSON.parse(
    JSON.stringify(state, (key, value) =>
      key === 'textFormat' || key === 'textStyle' ? undefined : value
    )
  );
}

type Json = Record<string, unknown> & { children?: Json[] };

const span = (node: Json) =>
  node.colSpan === 1 && node.rowSpan === 1
    ? ''
    : `${node.colSpan}x${node.rowSpan} `;

const shapes: Record<string, (node: Json, inside: string) => string> = {
  callout: ({ tone, icon }, inside) =>
    `${tone}${icon ? ` ${icon}` : ''}{${inside}}`,
  code: (_, inside) => `code{${inside}}`,
  equation: (node) => `$${node.latex}$`,
  heading: (node, inside) => `${node.tag}{${inside}}`,
  image: (node) => `image{${node.src}}`,
  linebreak: () => '/',
  link: (node, inside) => `[${inside}](${node.url})`,
  list: (node, inside) =>
    `<${node.listType}${node.start === 1 ? '' : ':' + node.start} ${inside}>`,
  listitem: (node, inside) => `(${node.checked ? 'x ' : ''}${inside})`,
  'media-embed': (node) => `embed{${node.url}}`,
  paragraph: (_, inside) => `p{${inside}}`,
  split: ({ layout, open }, inside) =>
    `${layout === 'collapsible' ? (open ? 'open' : 'closed') : 'columns'}${inside}`,
  'split-lane': (_, inside) => `{${inside}}`,
  tab: () => '→',
  tablecell: (node, inside) => `|${span(node)}${inside}`,
  tablerow: (_, inside) => inside + '|',
  text: (node) => String(node.text),
};

function show(node: Json): string {
  const inside = (node.children ?? []).map(show).join('');
  const shape = shapes[String(node.type)];
  return shape ? shape(node, inside) : `${node.type}{${inside}}`;
}

const plain = (state: SerializedEditorState): Json =>
  JSON.parse(JSON.stringify(state.root));

/** A short outline: easier to read in a test than the saved JSON. */
export function outline(state: SerializedEditorState): string {
  return (plain(state).children ?? []).map(show).join('\n');
}

/** Only the words. */
export function words(state: SerializedEditorState): string {
  const read = (node: Json): string =>
    String(node.text ?? '') + (node.children ?? []).map(read).join('');
  return read(plain(state));
}
