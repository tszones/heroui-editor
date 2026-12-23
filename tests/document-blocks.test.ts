import { describe, expect, test } from 'bun:test';
import { CodeNode } from '@lexical/code';
import { LinkNode } from '@lexical/link';
import {
  $isTableNode,
  TableCellHeaderStates,
  TableCellNode,
  TableNode,
  TableRowNode,
} from '@lexical/table';
import {
  $createParagraphNode,
  $getRoot,
  $getSelection,
  $isRangeSelection,
  $setSelection,
  createEditor,
  type LexicalEditor,
} from 'lexical';
import { moveBlocks } from '../src/block-edit.ts';
import { exportMarkdown, importMarkdown } from '../src/document-io.ts';
import { insertImage } from '../src/image-insert-command.ts';
import { ImageNode } from '../src/image-node.tsx';
import { imageSource } from '../src/image-source.ts';
import {
  $selectedCell,
  editTable,
  insertTable,
  maxColumns,
  maxRows,
} from '../src/table.ts';

function documentEditor() {
  const editor = createEditor({
    nodes: [
      TableNode,
      TableRowNode,
      TableCellNode,
      ImageNode,
      LinkNode,
      CodeNode,
    ],
    onError: (error) => {
      throw error;
    },
  });
  editor.update(
    () => {
      $getRoot().append($createParagraphNode()).selectEnd();
    },
    { discrete: true }
  );
  return editor;
}

function activeCell(editor: LexicalEditor) {
  return editor.read(() => {
    const cell = $selectedCell();
    if (!cell) throw new Error('Expected a cell selection');
    return {
      key: cell.getKey(),
      row: cell.getParentOrThrow().getIndexWithinParent(),
      column: cell.getIndexWithinParent(),
      header: cell.hasHeaderState(TableCellHeaderStates.ROW),
    };
  });
}

function blocks(editor: LexicalEditor) {
  return editor.read(() =>
    $getRoot()
      .getChildren()
      .map((node) => node.getType())
  );
}

const logo = { src: '/icon.png', altText: 'Logo [draft]' };

describe('table editing', () => {
  test('starts in a header and keeps the active column or row when inserting', () => {
    const editor = documentEditor();
    insertTable(editor, { rows: 2, columns: 2 });
    expect(blocks(editor)).toEqual(['table', 'paragraph']);
    expect(activeCell(editor)).toMatchObject({
      row: 0,
      column: 0,
      header: true,
    });
    const edit = (action: Parameters<typeof editTable>[2]) =>
      editTable(editor, activeCell(editor).key, action);
    edit('right');
    edit('below');
    expect(activeCell(editor)).toMatchObject({
      row: 1,
      column: 1,
      header: false,
    });
    edit('header');
    expect(activeCell(editor).header).toBe(true);
    edit('left');
    expect(activeCell(editor)).toMatchObject({ row: 1, column: 1 });
    edit('above');
    expect(activeCell(editor)).toMatchObject({ row: 1, column: 1 });
    edit('deleteColumn');
    edit('deleteRow');
    editor.read(() => {
      const table = $getRoot().getFirstChild();
      expect(
        $isTableNode(table) && [table.getChildrenSize(), table.getColumnCount()]
      ).toEqual([3, 3]);
    });
    edit('deleteTable');
    expect(blocks(editor)).toEqual(['paragraph']);
  });

  test('quick controls respect table limits and remove the table at the last row or column', () => {
    const tall = documentEditor();
    insertTable(tall, { rows: maxRows, columns: 1 });
    const tallCell = activeCell(tall).key;
    editTable(tall, tallCell, 'above');
    editTable(tall, tallCell, 'below');
    tall.read(() => {
      const table = $getRoot().getFirstChild();
      expect($isTableNode(table) && table.getChildrenSize()).toBe(maxRows);
    });
    const wide = documentEditor();
    insertTable(wide, { rows: 1, columns: maxColumns });
    const wideCell = activeCell(wide).key;
    editTable(wide, wideCell, 'left');
    editTable(wide, wideCell, 'right');
    wide.read(() => {
      const table = $getRoot().getFirstChild();
      expect($isTableNode(table) && table.getColumnCount()).toBe(maxColumns);
    });
    const singleRow = documentEditor();
    insertTable(singleRow, { rows: 1, columns: 1 });
    editTable(singleRow, activeCell(singleRow).key, 'deleteRow');
    expect(blocks(singleRow)).toEqual(['paragraph']);
    const singleColumn = documentEditor();
    insertTable(singleColumn, { rows: 1, columns: 1 });
    editTable(singleColumn, activeCell(singleColumn).key, 'deleteColumn');
    expect(blocks(singleColumn)).toEqual(['table', 'paragraph']);
    singleColumn.read(() => {
      const table = $getRoot().getFirstChild();
      expect($isTableNode(table) && table.getColumnCount()).toBe(1);
    });
  });
});

describe('table insertion', () => {
  test('checks a saved caret after a toolbar control takes focus', () => {
    const editor = documentEditor();
    insertTable(editor, { rows: 1, columns: 1 });
    const cell = editor.read(() => $getSelection()?.clone());
    editor.update(() => {
      $getRoot().selectEnd();
    });
    insertTable(editor, { rows: 2, columns: 2, selection: cell });
    expect(blocks(editor)).toEqual(['table', 'paragraph']);
    expect(exportMarkdown(editor).trim()).toBe('|  |\n| --- |');
  });

  test('without a caret, inserts after a final table, outside its cells', () => {
    const editor = documentEditor();
    importMarkdown(editor, '| Name |\n| --- |');
    editor.update(() => $setSelection(null));
    insertImage(editor, logo);
    expect(blocks(editor).slice(0, 2)).toEqual(['table', 'image']);
  });

  test('rejects invalid sizes and leaves nested or read-only inserts alone', () => {
    const editor = documentEditor();
    expect(() => insertTable(editor, { rows: 0, columns: 2 })).toThrow(
      RangeError
    );
    expect(() => insertTable(editor, { rows: 2, columns: 1.5 })).toThrow(
      RangeError
    );
    insertTable(editor, { rows: 1, columns: 1 });
    const { key } = activeCell(editor);
    insertTable(editor);
    editor.setEditable(false);
    editTable(editor, key, 'deleteTable');
    insertImage(editor, logo);
    expect(blocks(editor)).toEqual(['table', 'paragraph']);
    expect(exportMarkdown(editor).trim()).toBe('|  |\n| --- |');
  });
});

test('JSON preserves the image source, alt text, table header and cell text', () => {
  const editor = documentEditor();
  insertTable(editor);
  editor.update(() => {
    const selection = $getSelection();
    if ($isRangeSelection(selection)) selection.insertText('任务');
    $getRoot().selectEnd();
  });
  insertImage(editor, logo);
  expect(blocks(editor)).toEqual(['table', 'image', 'paragraph']);
  const json = editor.getEditorState().toJSON();
  const restored = documentEditor();
  restored.setEditorState(restored.parseEditorState(JSON.stringify(json)));
  expect(blocks(restored)).toEqual(['table', 'image', 'paragraph']);
  expect(restored.getEditorState().toJSON()).toEqual(json);
  expect(exportMarkdown(restored)).toContain('任务');
  expect(exportMarkdown(restored)).toContain('![Logo \\[draft\\]](/icon.png)');
  const key = restored.read(() => $getRoot().getChildAtIndex(1)?.getKey());
  if (!key) throw new Error('Expected an image');
  moveBlocks(restored, [key], 'up');
  expect(blocks(restored)).toEqual(['image', 'table', 'paragraph']);
});

describe('Markdown', () => {
  test('preserves simple tables, escaped pipes, inline formats and images', () => {
    const editor = documentEditor();
    const source = [
      '| Name | Owner |',
      '| --- | --- |',
      '| **A** \\| B | [Lee](/lee) |',
      '|  | Two<br>lines |',
      '',
      '![Logo \\[draft\\]](/icon.png)',
    ].join('\n');
    importMarkdown(editor, source);
    expect(blocks(editor)).toEqual(['table', 'image']);
    expect(exportMarkdown(editor)).toEqual(source);
  });

  test('a fence without a language keeps no language', () => {
    const editor = documentEditor();
    importMarkdown(editor, '```\nplain text\n```');
    expect(editor.read(() => $getRoot().getFirstChildOrThrow().getType())).toBe(
      'code'
    );
    expect(exportMarkdown(editor).trim()).toBe('```\nplain text\n```');
  });

  test('a code fence, incomplete pipe row or unsafe URL does not create blocks', () => {
    const editor = documentEditor();
    importMarkdown(
      editor,
      '```md\n| a |\n| --- |\n![Logo](/icon.png)\n```\n\n| a | b |\n| --- |\n\n![Logo](file:///test)'
    );
    const types = blocks(editor);
    expect(types[0]).toBe('code');
    expect(types).not.toContain('table');
    expect(types).not.toContain('image');
  });
});

test('only durable image sources are accepted', () => {
  for (const url of [
    'file:///photo',
    '//example.org/x',
    '/\\server/x',
    'javascript:void(0)',
    'blob:temporary',
    'data:image/svg+xml;base64,AAAA',
  ]) {
    expect(imageSource(url)).toBeNull();
  }
  expect(imageSource(' /image.png ')).toBe('/image.png');
  expect(imageSource('https://example.org/photo.jpg')).toBe(
    'https://example.org/photo.jpg'
  );
});
