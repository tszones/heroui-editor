import { describe, expect, test } from 'bun:test';
import {
  $createLineBreakNode,
  $createParagraphNode,
  $createTabNode,
  $createTextNode,
  $getRoot,
  createEditor,
} from 'lexical';
import {
  $createHeadingNode,
  $createQuoteNode,
  HeadingNode,
  QuoteNode,
} from '@lexical/rich-text';
import {
  $createListItemNode,
  $createListNode,
  ListItemNode,
  ListNode,
} from '@lexical/list';
import {
  $createCodeHighlightNode,
  $createCodeNode,
  CodeHighlightNode,
  CodeNode,
} from '@lexical/code';
import { $createLinkNode, AutoLinkNode, LinkNode } from '@lexical/link';
import {
  $createTableCellNode,
  $createTableNode,
  $createTableRowNode,
  TableCellHeaderStates,
  TableCellNode,
  TableNode,
  TableRowNode,
} from '@lexical/table';
import {
  $createHorizontalRuleNode,
  HorizontalRuleNode,
} from '@lexical/react/LexicalHorizontalRuleNode';
import { buildEditorFromExtensions } from '@lexical/extension';
import { defineExtension, type SerializedEditorState } from 'lexical';
import { herouiEditorExtension } from '../src/editor.tsx';
import { openDocument } from '../src/open-document.ts';
import { outline } from './support/paste-outline.ts';

/** The editor under test is the real one, without a page around it. */
const heroui = defineExtension({
  name: '@heroui-editor/lexical-migration-test',
  dependencies: [herouiEditorExtension],
});
const open = () => buildEditorFromExtensions(heroui);

function load(state: unknown) {
  const editor = open();
  let error: unknown;
  openDocument(editor, state as SerializedEditorState, (reason) => {
    error = reason;
  });
  return { editor, error };
}

/** A document saved by a plain Lexical app with only the official node packages. */
function vanillaState() {
  const editor = createEditor({
    nodes: [
      HeadingNode,
      QuoteNode,
      ListNode,
      ListItemNode,
      CodeNode,
      CodeHighlightNode,
      LinkNode,
      AutoLinkNode,
      TableNode,
      TableRowNode,
      TableCellNode,
      HorizontalRuleNode,
    ],
    onError(error) {
      throw error;
    },
  });
  editor.update(
    () => {
      const root = $getRoot();
      const heading = $createHeadingNode('h2');
      heading.append(
        $createTextNode('Hello ').setFormat('bold').setStyle('color: #ff0000;'),
        $createTextNode('world').setFormat('italic')
      );
      const paragraph = $createParagraphNode();
      const link = $createLinkNode('https://example.com');
      link.append($createTextNode('a link'));
      paragraph.append(
        $createTextNode('plain '),
        link,
        $createLineBreakNode(),
        $createTextNode('next line').setFormat('code'),
        $createTabNode(),
        $createTextNode('tabbed')
      );
      const bullet = $createListNode('bullet');
      const item = $createListItemNode();
      item.append($createTextNode('one'));
      const nested = $createListNode('bullet');
      const nestedItem = $createListItemNode();
      nestedItem.append($createTextNode('nested'));
      nested.append(nestedItem);
      item.append(nested);
      bullet.append(item);
      const numbered = $createListNode('number');
      const numberedItem = $createListItemNode();
      numberedItem.append($createTextNode('first'));
      numbered.append(numberedItem);
      const checks = $createListNode('check');
      const done = $createListItemNode(true);
      done.append($createTextNode('done'));
      const todo = $createListItemNode(false);
      todo.append($createTextNode('todo'));
      checks.append(done, todo);
      const quote = $createQuoteNode();
      const quoted = $createParagraphNode();
      quoted.append($createTextNode('quoted'));
      quote.append(quoted);
      const code = $createCodeNode('typescript');
      code.append($createCodeHighlightNode('const a = 1;', 'number'));
      const table = $createTableNode();
      const row = $createTableRowNode();
      const cell = $createTableCellNode(TableCellHeaderStates.ROW);
      const cellParagraph = $createParagraphNode();
      cellParagraph.append($createTextNode('head').setFormat('bold'));
      cell.append(cellParagraph);
      row.append(cell);
      table.append(row);
      root.append(
        heading,
        paragraph,
        bullet,
        numbered,
        checks,
        quote,
        code,
        $createHorizontalRuleNode(),
        table
      );
    },
    { discrete: true }
  );
  return editor.getEditorState().toJSON();
}

const root = (children: unknown[]) => ({
  root: {
    type: 'root',
    version: 1,
    format: '',
    indent: 0,
    direction: null,
    children,
  },
});
const paragraph = (children: unknown[]) => ({
  type: 'paragraph',
  format: '',
  indent: 0,
  direction: null,
  version: 1,
  textFormat: 0,
  textStyle: '',
  children,
});
const text = (value: string) => ({
  type: 'text',
  text: value,
  format: 0,
  style: '',
  mode: 'normal',
  detail: 0,
  version: 1,
});

describe('a native Lexical EditorState', () => {
  test('opens through defaultValue and saves back identically', () => {
    const state = vanillaState();
    const { editor, error } = load(state);
    expect(error).toBeUndefined();
    expect(editor.getEditorState().toJSON()).toEqual(state);
    expect(outline(editor.getEditorState().toJSON()).split('\n')).toEqual([
      'h2: {b style color: #ff0000;|Hello }{i|world}',
      'p: plain [a link](https://example.com)⏎{code|next line}⇥tabbed',
      '- one',
      '   - nested',
      '1. first',
      '[x] done',
      '[ ] todo',
      'quote',
      '  p: quoted',
      'code typescript',
      '  > const a = 1;',
      'hr',
      'table',
      '  | {th} {b|head} |',
    ]);
  });

  test('opens a document whose nodes have a newer version', () => {
    const { editor, error } = load(
      root([
        {
          ...paragraph([{ ...text('future'), version: 2 }]),
          version: 2,
        },
      ])
    );
    expect(error).toBeUndefined();
    const saved = editor.getEditorState().toJSON().root.children[0] as {
      version?: number;
    };
    expect(saved.version).toBe(1);
  });
});

describe('what stops a document', () => {
  test.each([
    [
      'mention',
      root([paragraph([{ type: 'mention', mentionName: 'Ada', version: 1 }])]),
      'type "mention" + not found',
    ],
    [
      'autolink',
      root([
        paragraph([
          {
            type: 'autolink',
            url: 'https://example.com',
            version: 1,
            children: [text('https://example.com')],
          },
        ]),
      ]),
      'type "autolink" + not found',
    ],
    [
      'mark',
      root([paragraph([{ type: 'mark', markIDs: ['1'], version: 1, children: [] }])]),
      'type "mark" + not found',
    ],
    [
      'excalidraw',
      root([{ type: 'excalidraw', version: 1, data: '{}' }]),
      'type "excalidraw" + not found',
    ],
    [
      'Playground equation',
      root([{ type: 'equation', version: 1, equation: 'E=mc^2', inline: false }]),
      'Expected equation source',
    ],
  ])('%s reports an error', (_name, state, message) => {
    const { error } = load(state);
    expect(String(error)).toContain(message);
  });

  test('a Playground image keeps its address and loses its caption and layout', () => {
    const { editor, error } = load(
      root([
        {
          type: 'image',
          version: 1,
          src: 'https://example.com/a.png',
          altText: 'A picture',
          width: 200,
          height: 100,
          showCaption: true,
          caption: 'My caption',
          layout: 'center',
        },
      ])
    );
    expect(error).toBeUndefined();
    expect(editor.getEditorState().toJSON().root.children[0]).toMatchObject({
      type: 'image',
      version: 1,
      src: 'https://example.com/a.png',
      altText: 'A picture',
      width: 200,
      height: 100,
    });
    const saved = JSON.stringify(editor.getEditorState().toJSON());
    expect(saved).not.toContain('My caption');
    expect(saved).not.toContain('showCaption');
    expect(saved).not.toContain('center');
  });
});
