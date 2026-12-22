import { Editor, exportHtml } from 'heroui-editor';
import React from 'react';
import { createRoot } from 'react-dom/client';
import '/styles.css';

const query = new URLSearchParams(location.search);
if (query.get('mode') === 'dark') {
  document.documentElement.classList.add('dark');
  document.documentElement.dataset.theme = 'dark';
}
const h = React.createElement;
const text = (value) => ({ type: 'text', text: value });
const line = (value) => ({ type: 'paragraph', children: [text(value)] });
const initialState = JSON.stringify({
  root: {
    type: 'root',
    children: [
      { type: 'heading', tag: 'h2', children: [text('Field notes')] },
      ...Array.from({ length: 40 }, (_, index) => line(`Line ${index + 1}`)),
    ],
  },
});
const filler = (name) =>
  Array.from({ length: 25 }, (_, index) =>
    h('p', { key: `${name}-${index}` }, `${name} ${index + 1}`)
  );

/** A page with a sticky header, and an editor inside a transformed card. */
createRoot(document.getElementById('fixture')).render(
  h(
    'div',
    null,
    h(
      'header',
      {
        id: 'site-header',
        className: 'sticky top-0 z-[999] bg-accent p-4 text-accent-foreground',
      },
      h('a', { href: '#top' }, 'Site header')
    ),
    ...filler('Before'),
    h(
      'section',
      {
        className: 'relative z-0 mx-auto max-w-2xl overflow-hidden p-4',
        style: { transform: 'translateY(4px)' },
      },
      h(Editor, {
        ariaLabel: 'Fixture',
        className: 'h-96',
        initialState,
        fullscreen: !query.has('plain'),
        blockHandle: true,
        contextMenu: true,
        comments: true,
        toolbar: query.has('compact') ? 'compact' : true,
        toolbarPosition: query.get('position') ?? 'top',
        onEditorReady: (editor) => {
          window.fixture = { html: () => exportHtml(editor) };
        },
      })
    ),
    ...filler('After'),
    h('input', { id: 'outside', 'aria-label': 'Outside' })
  )
);
