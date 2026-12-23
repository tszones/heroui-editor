import { expect, mock, spyOn, test } from 'bun:test';
import { $createLinkNode } from '@lexical/link';
import { $createListItemNode, $createListNode } from '@lexical/list';
import { $createHeadingNode, $createQuoteNode } from '@lexical/rich-text';
import {
  $createTableCellNode,
  $createTableNodeWithDimensions,
  $createTableRowNode,
  $isTableCellNode,
  $isTableNode,
  $isTableRowNode,
} from '@lexical/table';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  $isElementNode,
  $isParagraphNode,
  $parseSerializedNode,
  FORMAT_ELEMENT_COMMAND,
  FORMAT_TEXT_COMMAND,
  INDENT_CONTENT_COMMAND,
  type LexicalEditor,
  type LexicalNode,
  type SerializedLexicalNode,
} from 'lexical';
import { renderToString } from 'react-dom/server';
import { $createCalloutNode } from '../src/callout-node.ts';
import { exportMarkdown, importMarkdown } from '../src/document-io.ts';
import { registerDocumentChanges } from '../src/editor-changes.ts';
import { setAllowedFormats } from '../src/format-access.ts';
import { registerFormatLimits } from '../src/format-limits-content.ts';
import {
  $createImageNode,
  $setListNumbering,
  Editor,
  type EditorProps,
  formatIds,
  markdownOnly,
  setTextStyle,
} from '../src/index.ts';
import { typingRules } from '../src/markdown-limits.ts';
import { markdownTransformers } from '../src/markdown-transformers.ts';
import { useLexicalComposerContext } from '../src/runtime.ts';
import { outline } from './support/paste-outline.ts';
import { randomDocument } from './support/random-document.ts';

function setup(props: EditorProps) {
  const instances: LexicalEditor[] = [];
  function Capture() {
    instances.push(useLexicalComposerContext()[0]);
    return null;
  }
  const html = renderToString(
    <Editor {...props}>
      <Capture />
    </Editor>
  );
  const [editor] = instances;
  // Commit without a page, so the earlier document is there to compare with.
  editor._headless = true;
  registerFormatLimits(editor);
  editor.update(() => $getRoot().markDirty(), { discrete: true });
  return { editor, html };
}

const insert = (editor: LexicalEditor, create: () => LexicalNode[]) =>
  editor.update(
    () =>
      void $getRoot()
        .clear()
        .append(...create()),
    { discrete: true }
  );

const blocks = (editor: LexicalEditor) =>
  outline(editor.getEditorState().toJSON());

/** Saves as Markdown, opens it again and compares every block. */
function expectKept(editor: LexicalEditor) {
  const before = blocks(editor);
  const markdown = exportMarkdown(editor);
  const { editor: reopened } = setup({
    ...markdownOnly,
    defaultValue: markdown,
  });
  importMarkdown(reopened, markdown);
  expect({ markdown, blocks: blocks(reopened) }).toEqual({
    markdown,
    blocks: before,
  });
}

const words = (value = 'Launch plan') => $createTextNode(value);

test('text styles, underline, alignment and indent do not arrive', () => {
  const { editor } = setup(markdownOnly);
  insert(editor, () => [
    $createParagraphNode()
      .setFormat('center')
      .setIndent(2)
      .append(
        words('Red ').setStyle('color: red; font-size: 24px;'),
        words('under').toggleFormat('underline').toggleFormat('bold'),
        words(' 2').toggleFormat('superscript')
      ),
    $createHeadingNode('h2').setFormat('right').append(words()),
    $createQuoteNode().setFormat('justify').append(words()),
  ]);
  expect(exportMarkdown(editor)).toBe(
    'Red **under** 2\n\n## Launch plan\n\n> Launch plan'
  );
  editor.read(() => {
    for (const block of $getRoot().getChildren()) {
      if (!$isElementNode(block)) throw new Error('not a text block');
      expect([block.getFormatType(), block.getIndent()]).toEqual(['', 0]);
    }
  });
  expectKept(editor);
});

test('commands from shortcuts, menus and code change nothing', () => {
  const { editor } = setup(markdownOnly);
  insert(editor, () => [$createParagraphNode().append(words())]);
  const before = JSON.stringify(editor.getEditorState());
  const selectAll = () =>
    editor.update(() => void $getRoot().select(0, 1), { discrete: true });
  const run = (action: () => void) => {
    selectAll();
    editor.update(action, { discrete: true });
  };
  for (const format of ['underline', 'subscript', 'superscript'] as const)
    run(() => void editor.dispatchCommand(FORMAT_TEXT_COMMAND, format));
  run(() => void editor.dispatchCommand(FORMAT_ELEMENT_COMMAND, 'center'));
  run(() => void editor.dispatchCommand(INDENT_CONTENT_COMMAND, undefined));
  run(() => setTextStyle(editor, { color: 'red' }));
  expect(JSON.stringify(editor.getEditorState())).toBe(before);
  run(() => void editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'bold'));
  expect(exportMarkdown(editor)).toBe('**Launch plan**');
});

test('a table is a grid with one header row and text in its cells', () => {
  const { editor } = setup(markdownOnly);
  insert(editor, () => {
    const table = $createTableNodeWithDimensions(3, 3, {
      rows: true,
      columns: true,
    });
    table.setColWidths([90, 200, 90]).setFrozenColumns(1);
    const rows = table.getChildren().filter($isTableRowNode);
    const cells = rows.map((row) => row.getChildren().filter($isTableCellNode));
    cells[1][1].setBackgroundColor('red').setColSpan(2);
    cells[1][2].remove();
    cells[2][0]
      .clear()
      .append(
        $createListNode('bullet').append(
          $createListItemNode().append(words('one')),
          $createListItemNode().append(words('two'))
        )
      );
    cells[2][1].clear().append($createHeadingNode('h3').append(words('Title')));
    for (const cell of cells.flat())
      if (cell.isAttached() && !cell.getTextContent())
        cell.clear().append($createParagraphNode().append(words('x')));
    return [table];
  });
  editor.read(() => {
    const [table] = $getRoot().getChildren().filter($isTableNode);
    expect(table.getColWidths()).toBeUndefined();
    expect(table.getFrozenColumns()).toBe(0);
    const rows = table.getChildren().filter($isTableRowNode);
    expect(rows.map((row) => row.getChildrenSize())).toEqual([3, 3, 3]);
  });
  expectKept(editor);
});

test('a table keeps the alignment of its columns, and new rows follow it', () => {
  const markdown =
    '| Task | Hours | Done |\n| :-- | --: | :-: |\n| Draft | 3 | yes |';
  const { editor } = setup(markdownOnly);
  importMarkdown(editor, markdown);
  expect(exportMarkdown(editor)).toBe(markdown);

  editor.update(
    () => {
      const [table] = $getRoot().getChildren().filter($isTableNode);
      const cells = ['Review', '5', 'no'].map((value) =>
        $createTableCellNode().append(
          $createParagraphNode().append(words(value))
        )
      );
      table.append($createTableRowNode().append(...cells));
    },
    { discrete: true }
  );
  expect(exportMarkdown(editor)).toBe(`${markdown}\n| Review | 5 | no |`);
  expectKept(editor);
});

test('callouts are GitHub alerts, in the colors those have', () => {
  const { editor } = setup(markdownOnly);
  const list = '- one\n- two\n    - three';
  const table = '| a | b |\n| :-- | --: |\n| 1 | 2 |';
  const bodies = [
    'Text **bold**',
    list,
    '1. one',
    table,
    '```ts\nx\n```',
    '## h',
  ];
  for (const name of ['NOTE', 'TIP', 'WARNING', 'CAUTION'])
    for (const body of [...bodies, bodies.join('\n\n')]) {
      const lines = [`[!${name}]`, ...body.split('\n')];
      const markdown = lines.map((line) => `> ${line}`.trim()).join('\n');
      importMarkdown(editor, markdown);
      expect(exportMarkdown(editor)).toBe(markdown);
      expectKept(editor);
    }
  insert(editor, () => [
    $createCalloutNode('neutral')
      .setIcon('rocket')
      .append($createParagraphNode().append(words())),
  ]);
  expect(exportMarkdown(editor)).toBe('> [!NOTE]\n> Launch plan');
  expectKept(editor);
});

test('images keep their address and text, lists their numbers', () => {
  const { editor } = setup(markdownOnly);
  insert(editor, () => {
    const list = $createListNode('number', 3).append(
      $createListItemNode().append(words('one'))
    );
    $setListNumbering(list, { style: 'a' });
    return [
      $createImageNode({
        src: '/a.png',
        altText: 'Boats',
        displayWidth: 40,
        align: 'center',
      }),
      $createImageNode({
        src: '/b.png',
        altText: 'Sails',
        row: true,
        rowShare: 30,
      }),
      list,
    ];
  });
  expect(exportMarkdown(editor)).toBe(
    '![Boats](/a.png)\n\n![Sails](/b.png)\n\n3. one'
  );
  expect(JSON.stringify(editor.getEditorState())).not.toMatch(
    /displayWidth|"align"|"row|numbering/
  );
  expectKept(editor);
});

test('documents full of what Markdown writes come back block by block', () => {
  const { editor } = setup(markdownOnly);
  const { editor: reopened } = setup(markdownOnly);
  for (let seed = 1; seed <= 300; seed++) {
    const { root } = randomDocument(seed);
    insert(editor, () =>
      (root.children ?? []).map((node) =>
        $parseSerializedNode(node as SerializedLexicalNode)
      )
    );
    importMarkdown(reopened, exportMarkdown(editor));
    expect([seed, blocks(reopened)]).toEqual([seed, blocks(editor)]);
  }
});

test('a saved document keeps the formats it has', () => {
  const { editor: free } = setup({});
  insert(free, () => [
    $createParagraphNode()
      .setFormat('center')
      .append(words('Keep this').toggleFormat('underline')),
  ]);
  const saved = JSON.stringify(free.getEditorState());
  const { editor } = setup({ formats: ['bold'] });
  editor.setEditorState(editor.parseEditorState(saved));
  expect(JSON.stringify(editor.getEditorState())).toBe(saved);
  // Splitting the run on Enter makes a new node.
  editor.update(
    () => {
      const [block] = $getRoot().getChildren().filter($isParagraphNode);
      block.select(1, 1).insertParagraph();
      const [text] = block.getAllTextNodes();
      text.select(4, 4).insertParagraph();
    },
    { discrete: true }
  );
  editor.read(() =>
    expect(
      $getRoot()
        .getAllTextNodes()
        .map((node) => node.hasFormat('underline'))
    ).toEqual([true, true])
  );
});

test('only the formats of the list have controls, and typing leaves the rest', () => {
  const { html } = setup(markdownOnly);
  for (const label of ['Bold', 'Italic', 'Strikethrough', 'Link'])
    expect(html).toContain(`aria-label="${label}"`);
  for (const label of ['Underline', 'Text color', 'Align start', 'Font size'])
    expect(html).not.toContain(`aria-label="${label}`);
  const { editor } = setup({ formats: ['bold'] });
  const formats = typingRules(editor, markdownTransformers).flatMap((rule) =>
    rule.type === 'text-format' ? [rule.format.join()] : []
  );
  expect([...new Set(formats)]).toEqual(['bold']);
  insert(editor, () => [
    $createParagraphNode().append($createLinkNode('/a').append(words())),
  ]);
  expect(exportMarkdown(editor)).toBe('Launch plan');
});

test('the limits that load after the page change nothing by themselves', async () => {
  const { editor } = setup({ defaultValue: '**Launch** plan\n\n- one' });
  setAllowedFormats(editor, []);
  const before = JSON.stringify(editor.getEditorState());
  const onChange = mock();
  registerDocumentChanges(editor, () => onChange);
  registerFormatLimits(editor);
  await Bun.sleep(0);
  expect(JSON.stringify(editor.getEditorState())).toBe(before);
  expect(onChange).not.toHaveBeenCalled();
});

test('an unknown format is named together with the right ones', () => {
  const log = spyOn(console, 'error').mockImplementation(() => {});
  setup({ formats: ['bold', 'strike' as 'bold'] });
  expect(log.mock.calls[0]?.[0]).toContain('strike');
  expect(log.mock.calls[0]?.[0]).toContain(formatIds.join(', '));
  log.mockRestore();
});
