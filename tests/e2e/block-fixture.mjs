import { Editor } from 'heroui-editor';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { allBlockStyles } from '../../site/components/styles/block-style-set.ts';
import { editorMessagesFor } from '../../site/i18n/editor-messages.ts';
import { exportHtml, importHtml } from '../../src/document-io.ts';
import { loadDocumentParts } from '../../src/document-parts-store.ts';
import { loadPanels } from '../../src/panels-on-demand.tsx';
import { $selectedBlocks } from '../../src/selected-blocks.ts';
import { loadWriting } from '../../src/writing-on-demand.tsx';
import { $write, read } from '../block-doc.ts';
import '/styles.css';

const query = new URLSearchParams(location.search);
const rtl = query.get('dir') === 'rtl';
const locale = query.get('locale') ?? (rtl ? 'ar' : 'en');
const count = Number(query.get('count') ?? 0);

const sample = `
# Release notes
A paragraph that says what changed in this version.
- First item
  - Nested item
  - Another nested item
- Second item
1. One
2. Two
3. Three
[ ] Open task
[x] Finished task
> A short quote
\`\`\` const answer = 42;
<table>
<image>
<columns>
  |
    Left column
  |
    Middle column
  |
    Right column
<toggle> Section title
  Hidden paragraph
  - Hidden item
<card> Card title
  Card text
>
  Quote paragraph
  - Quote item
Last paragraph
`;
const long = () =>
  Array.from({ length: count }, (_, index) =>
    index % 10 === 0 ? `## Part ${index}` : `Block ${index} has a line of text.`
  ).join('\n');

const source = query.get('doc') ?? (count ? long() : sample);
const editors = [];
window.blocks = {
  editors,
  read: (index = 0) => read(editors[index]),
  selected: (index = 0) =>
    editors[index]
      .getEditorState()
      .read(() =>
        $selectedBlocks().map(
          (block) => block.getTextContent().split('\n')[0] || block.getType()
        )
      ),
  throughHtml: () => importHtml(editors[0], exportHtml(editors[0])),
  json: (index = 0) => JSON.stringify(editors[index].getEditorState().toJSON()),
};

const editor = (index) =>
  React.createElement(Editor, {
    key: index,
    'aria-label': `Fixture ${index + 1}`,
    blockHandle: !query.has('nohandle'),
    blockStyles: query.has('styles') ? allBlockStyles : undefined,
    blockSelection: query.has('noselection') ? false : undefined,
    contextMenu: true,
    locale: locale === 'en' ? undefined : locale,
    messages: locale === 'en' ? undefined : editorMessagesFor(locale),
    readOnly: query.has('readonly'),
    toolbar: query.has('toolbar'),
    seed: () => $write(source),
    onEditorReady: (instance) => {
      editors[index] = instance;
    },
    className: query.has('height') ? 'fixture-frame' : undefined,
  });

if (query.get('mode') === 'dark') {
  document.documentElement.classList.add('dark');
  document.documentElement.dataset.theme = 'dark';
}
document.documentElement.dir = rtl ? 'rtl' : 'ltr';
if (query.has('height')) {
  const style = document.createElement('style');
  style.textContent = `.fixture-frame{height:${Number(query.get('height'))}px}`;
  document.head.append(style);
}
// The checks press keys at once; a person would be a second behind.
await Promise.all([loadWriting(), loadPanels(), loadDocumentParts()]);
createRoot(document.getElementById('fixture')).render(
  React.createElement(
    'main',
    { style: { padding: 24, display: 'grid', gap: 24 } },
    Array.from({ length: query.has('two') ? 2 : 1 }, (_, index) =>
      editor(index)
    )
  )
);
