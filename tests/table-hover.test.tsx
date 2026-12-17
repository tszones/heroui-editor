import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { editorMessagesFor } from '../site/i18n/editor-messages.ts';
import {
  defaultEditorMessages,
  type EditorMessagesOverride,
  EditorMessagesProvider,
  resolveEditorMessages,
} from '../src/editor-messages.tsx';
import { TableDeleteColumnDialog } from '../src/table-delete-dialog.tsx';
import { TableHoverActions } from '../src/table-hover.tsx';

const selection = {
  cellKey: 'cell-1',
  canDeleteColumn: true,
  rowTop: 120,
  rowLeft: 320,
  columnTop: 96,
  columnLeft: 140,
};

test('table hover actions render compact row and column controls', () => {
  const html = renderToStaticMarkup(
    <TableHoverActions selection={selection} onAction={() => {}} />
  );
  expect(html).toContain('data-table-hover-actions="row"');
  expect(html).toContain('data-table-hover-actions="column"');
  expect(html).toContain('data-table-hover-visual');
  expect(html).toContain('pointer-coarse:size-11');
  expect(html).toContain('fixed z-30');
  expect(html).toContain('top:120px;left:320px');
  expect(html).toContain('top:96px;left:140px');
  for (const label of [
    'Insert row below',
    'Delete row',
    'Insert column right',
    'Delete column',
  ]) {
    expect(html).toContain(`aria-label="${label}"`);
  }
});

test('table hover actions follow the editor message overrides', () => {
  const messages: EditorMessagesOverride = {
    table: {
      below: '在下方插入行',
      right: '在右侧插入列',
      deleteRow: '删除行',
      deleteColumn: '删除列',
    },
  };
  const html = renderToStaticMarkup(
    <EditorMessagesProvider messages={messages}>
      <TableHoverActions selection={selection} onAction={() => {}} />
    </EditorMessagesProvider>
  );
  for (const label of ['在下方插入行', '删除行', '在右侧插入列', '删除列'])
    expect(html).toContain(`aria-label="${label}"`);
});

test('delete column disables when only one column remains', () => {
  const html = renderToStaticMarkup(
    <TableHoverActions
      selection={{ ...selection, canDeleteColumn: false }}
      onAction={() => {}}
    />
  );
  expect(html).toMatch(/aria-label="Delete column"[^>]*disabled/);
});

test('delete column confirmation copy is localized in default English and Chinese', () => {
  const defaults = defaultEditorMessages.table;
  expect(defaults.deleteColumnTitle).toBe('Delete column?');
  expect(defaults.deleteColumnDescription).toContain('undo');
  expect(defaults.cancel).toBe('Cancel');
  expect(defaults.deleteColumnConfirm).toBe('Delete column');
  const zh = resolveEditorMessages(editorMessagesFor('zh-CN')).table;
  expect(zh.deleteColumnTitle).toBe('删除列？');
  expect(zh.deleteColumnDescription).toContain('撤销');
  expect(zh.cancel).toBe('取消');
  expect(zh.deleteColumnConfirm).toBe('删除列');
  // Modal overlays render through a client portal, so the dialog itself is
  // verified in the Playwright flow; the copy still comes from this provider.
  const html = renderToStaticMarkup(
    <TableDeleteColumnDialog
      open
      onOpenChange={() => {}}
      onConfirm={() => {}}
    />
  );
  expect(typeof html).toBe('string');
});
