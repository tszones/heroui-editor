import { $createLinkNode } from '@lexical/link';
import { $createHeadingNode } from '@lexical/rich-text';
import * as api from 'heroui-editor';
import { $createParagraphNode, $createTextNode, $getRoot } from 'lexical';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { loadDocumentParts } from '../../src/document-parts-store.ts';
import { loadPanels } from '../../src/panels-on-demand.tsx';
import { loadWriting } from '../../src/writing-on-demand.tsx';
import '/styles.css';

/**
 * One panel style in an editor of its own.
 * ?panel=find-bar  &height=600 scrolls inside, without it the page scrolls
 * &image puts a picture under the first paragraph
 * &words=10000 &header &readonly &saved=<json> &empty
 */
const query = new URLSearchParams(location.search);
const id = query.get('panel') ?? 'find-bar';
const styles = import.meta.glob('../../site/registry/*.tsx');
const source = await styles[`../../site/registry/${id}.tsx`]();
const Panel = Object.values(source).find((value) => /^[A-Z]/.test(value.name));

const text = (value) => $createTextNode(value);
const heading = (tag, value) => $createHeadingNode(tag).append(text(value));
const line = (...parts) => $createParagraphNode().append(...parts);
const filler = 'The boats leave early and the market opens behind them. ';

function seed() {
  const count = Number(query.get('words') ?? 0);
  const blocks = [
    heading('h1', 'Harbor guide'),
    line(
      text('Desks are listed in '),
      $createLinkNode('https://example.com/visit').append(text('the guide')),
      text(' and har'),
      text('bor').toggleFormat('bold'),
      text(' maps. The Harbor opens at six, harbors at seven.')
    ),
    line(text('A second paragraph to move around.')),
  ];
  if (query.has('image'))
    blocks.splice(
      2,
      0,
      api.$createImageNode({ src: '/samples/hills.webp', altText: 'Hills' })
    );
  for (let section = 1; section <= 6; section += 1) {
    blocks.push(heading(section % 2 ? 'h2' : 'h3', `Section ${section}`));
    for (let i = 0; i < 4; i += 1) blocks.push(line(text(filler.repeat(3))));
  }
  for (let i = 0; i < count / 50; i += 1)
    blocks.push(line(text(filler.repeat(5))));
  $getRoot()
    .clear()
    .append(...blocks);
}

/** The page answers for the host: window.uploads['a.png'].finish('/a.png') */
window.uploads = {};
const uploadImage = (file, signal, progress) =>
  new Promise((finish, reject) => {
    const fail = () => reject(new Error('refused'));
    window.uploads[file.name] = { signal, progress, finish, fail };
  });

const inToolbar = (panel) =>
  React.createElement(
    api.SelectionToolbar,
    { className: 'bg-overlay' },
    React.createElement(panel)
  );

function Fixture() {
  const isColor = id.startsWith('color-');
  const height = query.get('height');
  const isFind = id.startsWith('find-');
  const isImage = id.startsWith('image-');
  return React.createElement(
    'main',
    { style: { maxWidth: 1100, margin: '0 auto', padding: '24px 0' } },
    query.has('header')
      ? React.createElement('header', {
          style: {
            position: 'sticky',
            top: 0,
            zIndex: 60,
            height: 64,
            background: 'var(--surface)',
          },
        })
      : null,
    React.createElement(
      api.Editor,
      {
        'aria-label': 'Fixture',
        comments: true,
        commentAuthor: 'Mina',
        readOnly: query.has('readonly'),
        toolbar: !query.has('bare'),
        seed: query.has('empty') ? undefined : seed,
        ...(isColor ? { selectionToolbar: inToolbar(Panel) } : {}),
        defaultValue: sessionStorage.getItem('saved') || undefined,
        className: height ? 'fixture-fixed' : undefined,
        uploadImage,
        imageToolbar: isImage ? React.createElement(Panel) : undefined,
        findPanel: isFind ? React.createElement(Panel) : undefined,
        onEditorReady: (editor) => {
          window.fixture = { api, editor };
        },
      },
      isFind || isColor || isImage ? null : React.createElement(Panel)
    )
  );
}

const style = document.createElement('style');
style.textContent = `.fixture-fixed{height:${Number(query.get('height'))}px}`;
document.head.append(style);
await Promise.all([loadWriting(), loadPanels(), loadDocumentParts()]);
createRoot(document.getElementById('fixture')).render(
  React.createElement(Fixture)
);
