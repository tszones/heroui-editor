import { expect, test } from 'bun:test';
import {
  $createTableCellNode,
  $createTableNode,
  $createTableRowNode,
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
} from 'lexical';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { registerTextDirection } from '../src/editor-text-direction.ts';
import { DocumentReader } from '../src/reader.tsx';
import { textDirection } from '../src/text-direction.ts';

function createHeadlessEditor() {
  const editor = createEditor({
    nodes: [TableNode, TableRowNode, TableCellNode],
    onError(error) {
      throw error;
    },
  });
  // Without a page, updates would otherwise wait for one.
  editor._headless = true;
  return editor;
}

const paragraph = (text: string) => {
  const node = $createParagraphNode();
  return text ? node.append($createTextNode(text)) : node;
};

const table = (...cells: string[]): TableNode =>
  $createTableNode().append(
    $createTableRowNode().append(
      ...cells.map((text) => $createTableCellNode().append(paragraph(text)))
    )
  );

function write(editor: LexicalEditor, blocks: () => ElementNode[]) {
  editor.update(
    () => {
      $getRoot()
        .clear()
        .append(...blocks());
    },
    { discrete: true }
  );
}

/** What each block looks like: its own direction, or the one around it. */
const directions = (editor: LexicalEditor) =>
  editor.read(() => {
    const root = $getRoot();
    return root
      .getChildren()
      .filter($isElementNode)
      .map((block) => block.getDirection() ?? root.getDirection());
  });

test('the first letter decides, not digits or signs', () => {
  expect(textDirection('123 - مرحبا')).toBe('rtl');
  expect(textDirection('(שלום)')).toBe('rtl');
  expect(textDirection('42. Hello مرحبا')).toBe('ltr');
  expect(textDirection('你好')).toBe('ltr');
  expect(textDirection('123 …')).toBeNull();
});

test('Arabic text turns right to left in an English interface', () => {
  const editor = createHeadlessEditor();
  registerTextDirection(editor, 'ltr');
  write(editor, () => [
    paragraph('Hello'),
    paragraph('مرحبا بالعالم'),
    paragraph(''),
    paragraph('2026'),
    paragraph('The word سلام means peace'),
  ]);
  expect(directions(editor)).toEqual(['ltr', 'rtl', 'rtl', 'rtl', 'ltr']);
});

test('a left-to-right document stores no block direction', () => {
  const editor = createHeadlessEditor();
  registerTextDirection(editor, 'ltr');
  write(editor, () => [paragraph('Hello'), paragraph(''), table('a', 'b')]);
  const { root } = editor.getEditorState().toJSON();
  expect(JSON.stringify(root.children)).not.toMatch(/"direction":"/);
});

test('an Arabic interface keeps empty lines and product names on the right', () => {
  const editor = createHeadlessEditor();
  registerTextDirection(editor, 'rtl');
  write(editor, () => [
    paragraph(''),
    paragraph('iPhone هو هاتف'),
    paragraph('Only English here'),
  ]);
  expect(directions(editor)).toEqual(['rtl', 'rtl', 'ltr']);
});

test('a table keeps its side while a Latin word is typed into it', () => {
  const editor = createHeadlessEditor();
  registerTextDirection(editor, 'ltr');
  write(editor, () => [paragraph('مرحبا'), table('', '')]);
  expect(directions(editor)).toEqual(['rtl', 'rtl']);
  editor.update(
    () => {
      const last = $getRoot().getLastChild();
      const cell = $isElementNode(last) ? last.getFirstDescendant() : null;
      if (!$isElementNode(cell)) throw new Error('The table has no cell');
      cell.append($createTextNode('iPhone'));
    },
    { discrete: true }
  );
  expect(directions(editor)).toEqual(['rtl', 'rtl']);
});

test('a loaded document gets its directions before any edit', () => {
  const source = createHeadlessEditor();
  write(source, () => [table('اسم', 'Price', 'عدد'), paragraph('شكرا')]);
  const editor = createHeadlessEditor();
  registerTextDirection(editor, 'ltr');
  write(editor, () => [paragraph('')]);
  editor.setEditorState(
    editor.parseEditorState(JSON.stringify(source.getEditorState()))
  );
  expect(directions(editor)).toEqual(['rtl', 'rtl']);
});

test('the reader gives saved blocks the direction of their text', () => {
  const text = (words: string) => ({ type: 'text', text: words, version: 1 });
  const paragraph = (words: string) => ({
    type: 'paragraph',
    children: words ? [text(words)] : [],
  });
  const cell = (words: string) => ({
    type: 'tablecell',
    headerState: 0,
    children: [paragraph(words)],
  });
  const html = renderToStaticMarkup(
    createElement(DocumentReader, {
      document: JSON.stringify({
        root: {
          type: 'root',
          children: [
            paragraph('Notes'),
            paragraph('مرحبا'),
            {
              type: 'table',
              children: [
                { type: 'tablerow', children: [cell('الاسم'), cell('')] },
              ],
            },
          ],
        },
      }),
    })
  );
  expect(html).toMatch(/<p(?![^>]*dir)[^>]*>Notes/);
  expect(html).toMatch(/<p[^>]*dir="rtl"[^>]*>مرحبا/);
  expect(html).toMatch(/<table[^>]*dir="rtl"/);
  expect(html).not.toContain('dir="auto"');
});
