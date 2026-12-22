import { Editor } from 'heroui-editor';
import { DocumentReader } from 'heroui-editor/reader';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  REDO_COMMAND,
  UNDO_COMMAND,
} from 'lexical';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { editorMessagesFor } from '../../site/i18n/editor-messages.ts';
import { FindBar } from '../../site/registry/find-bar.tsx';
import { cardRowsTable } from '../../site/registry/table-card-rows.tsx';
import { cardWallTable } from '../../site/registry/table-card-wall.tsx';
import { focusTable } from '../../site/registry/table-focus.tsx';
import { gridTable } from '../../site/registry/table-grid.tsx';
import { linesTable } from '../../site/registry/table-lines.tsx';
import { threeLineTable } from '../../site/registry/table-three-line.tsx';
import { zebraTable } from '../../site/registry/table-zebra.tsx';
import { loadDocumentParts } from '../../src/document-parts-store.ts';
import { loadWriting } from '../../src/writing-on-demand.tsx';
import { $writeTable, readTable, savedTable } from '../support/table-kit.ts';
import '/styles.css';

const query = new URLSearchParams(location.search);
const rtl = query.get('dir') === 'rtl';
const locale = query.get('locale') ?? (rtl ? 'ar' : 'en');
const [rows, columns] = (query.get('size') ?? '4x4').split('x').map(Number);
const names = {
  en: ['Task', 'Owner', 'Due', 'Budget', 'Status'],
  'zh-CN': ['任务', '负责人', '截止日期', '预算', '状态'],
  ar: ['المهمة', 'المسؤول', 'الموعد', 'الميزانية', 'الحالة'],
};
const head = names[locale] ?? names.en;

const plain = Array.from({ length: rows }, (_, y) =>
  Array.from({ length: columns }, (_, x) =>
    y === 0 ? (head[x] ?? `Column ${x + 1}`) : `${head[x] ?? 'Cell'} ${y}`
  )
);
const merged = [
  ['Quarter', '2x1:Plan', 'Result'],
  ['1x2:Q1', 'Design', 'Build', 'Good'],
  ['Test', 'Ship', 'Better'],
  ['Q2', 'Sell', 'Support', 'Best'],
];
const source = query.has('merged') ? merged : plain;
const widths = query.get('widths')?.split(',').map(Number);

/** The first style is the one a table starts with. */
const styles = [
  cardRowsTable,
  cardWallTable,
  focusTable,
  gridTable,
  linesTable,
  threeLineTable,
  zebraTable,
].filter(({ id }) => id === query.get('style'));

const editors = [];
const kept = query.has('keep') && sessionStorage.getItem('table');
const $start = () => {
  if (!kept) $writeTable(source, { headerRow: true, widths });
};
window.tables = {
  editors,
  read: (index = 0) => readTable(editors[index]),
  saved: (index = 0) => savedTable(editors[index]),
  json: (index = 0) => JSON.stringify(editors[index].getEditorState()),
  undo: (index = 0) => editors[index].dispatchCommand(UNDO_COMMAND),
  redo: (index = 0) => editors[index].dispatchCommand(REDO_COMMAND),
  /** Writes a paragraph before the table and one after it. */
  addLines: (first, last) =>
    editors[0].update(() => {
      const [start, end] = [first, last].map((text) =>
        $createParagraphNode().append($createTextNode(text))
      );
      $getRoot().getFirstChildOrThrow().insertBefore(start);
      $getRoot().append(end);
    }),
  /** Saves the document the way a host does, for a check after a reload. */
  keep: () => sessionStorage.setItem('table', window.tables.json()),
};
document.documentElement.classList.toggle('dark', query.has('dark'));
document.documentElement.dir = rtl ? 'rtl' : 'ltr';
document.documentElement.dataset.theme = query.has('dark') ? 'dark' : 'light';

function Fixture() {
  const [value, setValue] = React.useState(null);
  const count = Number(query.get('editors') ?? 1);
  const box = query.get('box');
  const paddingTop = query.has('low') ? '65vh' : undefined;
  return React.createElement(
    'main',
    {
      className: 'mx-auto flex max-w-4xl flex-col gap-4 p-2 sm:p-6',
      style: { paddingTop },
    },
    ...Array.from({ length: count }, (_, index) =>
      React.createElement(
        'div',
        // With a height of its own the document scrolls, and not the page.
        { key: index, style: box ? { height: box } : undefined },
        React.createElement(Editor, {
          'aria-label': `Document ${index + 1}`,
          className: box ? 'h-full' : undefined,
          blockHandle: true,
          readOnly: query.has('readonly'),
          contextMenu: true,
          toolbar: query.has('toolbar'),
          findPanel: query.has('find')
            ? React.createElement(FindBar)
            : undefined,
          blockStyles: styles.length ? { table: styles } : undefined,
          locale: locale === 'en' ? undefined : locale,
          messages: locale === 'en' ? undefined : editorMessagesFor(locale),
          ...(kept ? { initialState: kept } : { seed: $start }),
          onEditorReady: (editor) => {
            editors[index] = editor;
          },
          onChange: (next) => query.has('reader') && setValue(next),
        })
      )
    ),
    query.has('reader') && value
      ? React.createElement(
          'section',
          { id: 'reader' },
          React.createElement(DocumentReader, { document: value })
        )
      : null
  );
}

// The checks move the pointer at once; a person would be a second behind.
await Promise.all([loadWriting(), loadDocumentParts()]);
createRoot(document.getElementById('fixture')).render(
  React.createElement(Fixture)
);
