import { describe, expect, test } from 'bun:test';
import { CodeNode } from '@lexical/code';
import { LinkNode } from '@lexical/link';
import {
  $isTableNode,
  TableCellNode,
  TableNode,
  TableRowNode,
} from '@lexical/table';
import { $getRoot, createEditor, type LexicalEditor } from 'lexical';
import { exportMarkdown, importMarkdown } from '../src/document-io.ts';
import { maxColumns, maxRows } from '../src/table-insert.ts';
import { removeOversizedTables } from '../src/table-too-large.ts';

function setup(): LexicalEditor {
  return createEditor({
    nodes: [TableNode, TableRowNode, TableCellNode, LinkNode, CodeNode],
    onError(error) {
      throw error;
    },
  });
}

function tableMarkdown(rows: number, columns: number): string {
  const row = (prefix: string) =>
    `| ${Array.from({ length: columns }, (_, i) => `${prefix}${i}`).join(' | ')} |`;
  const divider = `| ${Array.from({ length: columns }, () => '---').join(' | ')} |`;
  return [
    row('h'),
    divider,
    ...Array.from({ length: rows - 1 }, (_, i) => row(`r${i}-`)),
  ].join('\n');
}

function tableNodes(editor: LexicalEditor) {
  return editor.getEditorState().read(() =>
    $getRoot()
      .getChildren()
      .filter($isTableNode)
      .map((table) => ({
        rows: table.getChildrenSize(),
        columns: table.getColumnCount(),
      }))
  );
}

describe('Markdown table import limits', () => {
  test('accepts tables at the combined size boundary', () => {
    const editor = setup();
    importMarkdown(editor, tableMarkdown(maxRows, 2));
    expect(tableNodes(editor)).toEqual([{ rows: maxRows, columns: 2 }]);

    const wide = setup();
    importMarkdown(wide, tableMarkdown(2, maxColumns));
    expect(tableNodes(wide)).toEqual([{ rows: 2, columns: maxColumns }]);
  });

  test('rejects oversized rows and columns instead of creating a huge table', () => {
    const tall = setup();
    importMarkdown(tall, tableMarkdown(maxRows + 1, 2));
    expect(tableNodes(tall)).toEqual([]);

    const wide = setup();
    importMarkdown(wide, tableMarkdown(2, maxColumns + 1));
    expect(tableNodes(wide)).toEqual([]);
  });

  test('a 501 by 500 table is rejected within a bounded time', () => {
    const editor = setup();
    const source = tableMarkdown(501, 500);
    const started = performance.now();
    importMarkdown(editor, source);
    const elapsed = performance.now() - started;
    expect(tableNodes(editor)).toEqual([]);
    expect(elapsed).toBeLessThan(2000);
  });
});

describe('HTML table import limits', () => {
  function table(rows: number, columns: number, colSpan = 1) {
    return {
      removed: false,
      rows: Array.from({ length: rows }, () => ({
        cells: Array.from({ length: columns }, () => ({
          colSpan,
        })),
      })),
      remove() {
        this.removed = true;
      },
    };
  }

  function domWith(tables: ReturnType<typeof table>[]) {
    return { querySelectorAll: () => tables };
  }

  test('drops only tables beyond the row or colSpan-aware column limit', () => {
    const ok = table(maxRows, maxColumns);
    const tall = table(maxRows + 1, 1);
    const wide = table(1, maxColumns, 2);
    removeOversizedTables(domWith([ok, tall, wide]));
    expect(ok.removed).toBe(false);
    expect(tall.removed).toBe(true);
    expect(wide.removed).toBe(true);
  });

  test('normal Markdown tables still export unchanged after import', () => {
    const editor = setup();
    const source = '| Name | Owner |\n| --- | --- |\n| A | B |';
    importMarkdown(editor, source);
    expect(tableNodes(editor)).toEqual([{ rows: 2, columns: 2 }]);
    expect(exportMarkdown(editor)).toBe(source);
  });
});
