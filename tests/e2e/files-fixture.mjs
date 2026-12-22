import {
  Editor,
  exportHtml,
  getPendingUploads,
  importHtml,
} from 'heroui-editor';
import { zhCN } from 'heroui-editor/locales/zh-CN';
import React from 'react';
import { createRoot } from 'react-dom/client';
import '/styles.css';

const query = new URLSearchParams(location.search);
const zh = query.get('lang') === 'zh';
if (query.get('mode') === 'dark') {
  document.documentElement.classList.add('dark');
  document.documentElement.dataset.theme = 'dark';
}

/** Real requests, so the browser's offline switch and aborts apply. */
function uploadFile(file, signal, onProgress) {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.upload.onprogress = ({ loaded, total }) =>
      onProgress(loaded / total);
    request.onload = () =>
      request.status === 200
        ? resolve(JSON.parse(request.responseText).url)
        : reject(new Error(String(request.status)));
    request.onerror = () => reject(new TypeError('network'));
    signal.addEventListener('abort', () => request.abort());
    request.open(
      'POST',
      `/fixture-upload?name=${encodeURIComponent(file.name)}`
    );
    request.send(file);
  });
}

const heading = (tag, text) => ({
  type: 'heading',
  tag,
  children: [{ type: 'text', text }],
});
/** Two headings share a name, one is inside a card, and it needs scrolling. */
const article = JSON.stringify({
  root: {
    type: 'root',
    children: [
      heading('h1', 'Release notes'),
      ...['Install', '升级说明', 'Install', 'What to check when'].flatMap(
        (text) => [
          heading('h2', text),
          ...Array.from({ length: 14 }, (_, line) => ({
            type: 'paragraph',
            children: [{ type: 'text', text: `${text}, line ${line + 1}` }],
          })),
        ]
      ),
    ],
  },
});

const saved = sessionStorage.getItem('files-fixture');
createRoot(document.getElementById('fixture')).render(
  React.createElement(
    'main',
    {
      style: {
        padding: '24px 16px',
        maxWidth: 860,
        margin: '0 auto',
        height: '100dvh',
      },
    },
    React.createElement(Editor, {
      'aria-label': 'Fixture',
      className: 'h-full',
      messages: zh ? zhCN : undefined,
      locale: zh ? 'zh-CN' : 'en',
      placeholder: '',
      readOnly: query.has('readonly'),
      defaultValue: query.has('article') ? article : saved,
      blockHandle: query.has('handle'),
      fullscreen: query.has('fullscreen'),
      contextMenu: query.has('fullscreen'),
      headingLinks: query.has('links')
        ? { idPrefix: query.get('links') || undefined }
        : undefined,
      headingLevels: query.get('levels')?.split(',').map(Number),
      uploadFile: query.has('plain') ? undefined : uploadFile,
      uploadImage: query.has('images') ? uploadFile : undefined,
      onChange: (state) =>
        sessionStorage.setItem('files-fixture', JSON.stringify(state)),
      onEditorReady: (editor) => {
        window.fixture = {
          state: () => editor.getEditorState().toJSON().root.children,
          html: () => exportHtml(editor),
          load: (html) => importHtml(editor, html),
          pending: () => getPendingUploads(editor),
        };
      },
    })
  )
);
