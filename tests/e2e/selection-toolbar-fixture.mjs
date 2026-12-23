import { $createTableNodeWithDimensions } from '@lexical/table';
import { Editor } from 'heroui-editor';
import { $createParagraphNode, $createTextNode, $getRoot } from 'lexical';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { ReviewSelectionToolbar } from '../../site/registry/selection-toolbar-review.tsx';
import '/styles.css';

const query = new URLSearchParams(location.search);
const rtl = query.get('dir') === 'rtl';
const words = rtl
  ? ['الفقرة الأولى هنا', 'الفقرة الثانية هنا', 'الفقرة الثالثة هنا']
  : ['First paragraph here', 'Second paragraph here', 'Third paragraph here'];

const paragraph = (text) =>
  $createParagraphNode().append($createTextNode(text));

function seed() {
  const blocks = words.map(paragraph);
  if (query.has('table')) blocks.push($createTableNodeWithDimensions(2, 2));
  if (query.has('long'))
    for (let i = 0; i < 40; i += 1) blocks.push(paragraph(`Line ${i}`));
  $getRoot()
    .clear()
    .append(...blocks);
}

document.documentElement.dir = rtl ? 'rtl' : 'ltr';
createRoot(document.getElementById('fixture')).render(
  React.createElement(
    'main',
    {
      style: { padding: `${query.get('pad') ?? 96}px 24px 24px` },
    },
    React.createElement(Editor, {
      'aria-label': 'Fixture',
      comments: true,
      locale: rtl ? 'ar' : 'en',
      readOnly: query.has('readonly'),
      toolbar: false,
      ...(query.has('review') && {
        selectionToolbar: React.createElement(ReviewSelectionToolbar),
      }),
      seed,
    })
  )
);
