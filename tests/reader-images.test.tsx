import { expect, test } from 'bun:test';
import { $getRoot } from 'lexical';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  documentOf,
  image,
  type Json,
  link,
  p,
  text,
} from '../site/reader/json-blocks.ts';
import { pendingImageSource } from '../src/image-source.ts';
import { DocumentReader, renderDocumentHtml } from '../src/reader.tsx';
import { readReaderDocument } from '../src/reader-json.ts';
import { ImageLightbox } from '../src/reader-lightbox.tsx';
import { textOf } from '../src/reader-text-content.ts';
import { fullEditor } from './reader-editor.ts';

const html = (...blocks: Json[]) => renderDocumentHtml(documentOf(...blocks));
const photo = (layout: Record<string, unknown> = {}) =>
  image('https://a.test/a.png', 'A', 800, 400, layout);

test('an image keeps its width, alignment, link and caption', () => {
  const out = html(
    photo({
      displayWidth: 50,
      align: 'center',
      link: 'https://a.test/b',
      caption: ['Figure ', text('one', ['bold'])],
    })
  );
  expect(out).toContain('data-image-width="50" data-image-align="center"');
  expect(out).toContain('style="--image-width:50%;--image-natural:800px"');
  expect(out).toMatch(/<a href="https:\/\/a\.test\/b"[^>]*><img /);
  expect(out).toMatch(/<figcaption[^>]*><p[^>]*>Figure <strong/);
});

test('an image without layout has no figcaption and no attributes', () => {
  for (const plain of [photo(), photo({ caption: [' '] })]) {
    expect(html(plain)).not.toContain('figcaption');
    expect(html(plain)).not.toMatch(/ data-image-[a-z]+=/);
  }
});

test('layout values from storage are checked', () => {
  const out = html(
    photo({
      displayWidth: '50%;position:fixed',
      align: 'x" onload="alert(1)',
      link: 'java\nscript:alert(1)',
    })
  );
  expect(out).not.toMatch(/ data-image-[a-z]+=|fixed|onload|<a /);
});

test('an image that never finished uploading leaves its caption', () => {
  const out = html({
    ...photo({ caption: ['Still here'] }),
    src: pendingImageSource,
    altText: '',
  });
  expect(out).not.toContain('<img');
  expect(out).toContain('Still here');
});

test('comments and suggestions inside a caption are resolved', () => {
  const mark = (type: string, value: string, role?: string): Json => ({
    type,
    role,
    scope: 'inline',
    id: 's',
    version: 1,
    children: [text(value)],
  });
  const saved = documentOf(
    photo({
      caption: [
        mark('heroui-comment-mark', 'kept '),
        mark('heroui-suggestion-mark', 'new', 'insert'),
        mark('heroui-suggestion-mark', 'old', 'delete'),
        link('javascript:alert(1)', ' label'),
      ],
    })
  );
  const out = renderDocumentHtml(saved);
  expect(out).toContain('>kept new label</p>');
  expect(out).not.toContain('javascript');
  expect(renderDocumentHtml(saved, { pending: 'baseline' })).toContain(
    '>kept old label</p>'
  );
});

test('captions count as text, like in the editor', () => {
  const saved = documentOf(
    p('One'),
    photo({ caption: ['Two'] }),
    photo({ caption: [''] }),
    p('Three')
  );
  const editor = fullEditor(saved);
  const inEditor = editor.read(() => $getRoot().getTextContent());
  expect(textOf(readReaderDocument(saved).nodes)).toBe(inEditor);
  expect(inEditor).toBe('One\n\nTwo\n\nThree');
});

test('pictures open large only when the page adds the viewer', () => {
  const saved = documentOf(photo(), photo({ link: 'https://a.test/b' }));
  const page = renderToStaticMarkup(
    <DocumentReader
      document={saved}
      lightbox={ImageLightbox}
      messages={{ image: { enlarge: '放大图片' } }}
    />
  );
  expect(page.match(/<button/g)).toHaveLength(1);
  expect(page).toContain('aria-label="放大图片: A"');
  expect(
    renderToStaticMarkup(<DocumentReader document={saved} />)
  ).not.toContain('<button');
  // A button in a feed or an email would do nothing.
  expect(renderDocumentHtml(saved, { lightbox: ImageLightbox })).not.toContain(
    '<button'
  );
});
