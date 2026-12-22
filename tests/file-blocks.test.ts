import { describe, expect, test } from 'bun:test';
import { documentOf } from '../site/reader/json-blocks.ts';
import { exportMarkdown, importMarkdown } from '../src/document-io.ts';
import {
  fileSource,
  formatBytes,
  videoDisplayWidth,
  videoSource,
} from '../src/file-source.ts';
import { renderDocumentHtml } from '../src/reader.tsx';
import { fullEditor } from './reader-editor.ts';

const video = {
  type: 'video',
  version: 1,
  src: '/files/demo.mp4',
  name: 'Demo [1].mp4',
  width: 1280,
  height: 720,
  displayWidth: 50,
};
const file = {
  type: 'attachment',
  version: 1,
  src: 'https://cdn.example.com/plan (1).pdf',
  name: 'Plan.pdf',
  size: 48213,
};
const saved = (editor: ReturnType<typeof fullEditor>) =>
  editor.getEditorState().toJSON().root.children as unknown[];

describe('addresses', () => {
  const unsafe = [
    'javascript:alert(1)',
    'java\nscript:alert(1)',
    ' JaVaScRiPt:alert(1)',
    'data:text/html;base64,PHNjcmlwdD4=',
    'data:image/svg+xml;base64,PHN2Zz4=',
    'vbscript:x',
    'blob:https://example.com/1',
    'file:///etc/passwd',
    '//evil.example/x.mp4',
    '/\\evil.example/x.mp4',
    'https://user:pass@example.com/x.mp4',
    '',
    null,
    7,
  ];
  test('unsafe addresses are dropped', () => {
    for (const value of unsafe)
      expect([value, fileSource(value), videoSource(value)]).toEqual([
        value,
        '',
        '',
      ]);
  });

  test('web, root and harmless local addresses stay', () => {
    for (const url of ['https://a.example/x', 'http://a.example/x', '/x.pdf'])
      expect([fileSource(url), videoSource(url)]).toEqual([url, url]);
    const video = 'data:video/mp4;base64,AAAA';
    const bytes = 'data:application/octet-stream;base64,AAAA';
    expect([videoSource(video), fileSource(video)]).toEqual([video, '']);
    expect([videoSource(bytes), fileSource(bytes)]).toEqual(['', bytes]);
  });

  test('a saved unsafe address opens as an empty block, not an error', () => {
    const editor = fullEditor(
      documentOf(
        { ...video, src: 'javascript:alert(1)' },
        { ...file, src: 'data:text/html;base64,PHNjcmlwdD4=' }
      )
    );
    expect(saved(editor)).toMatchObject([
      { type: 'video', src: '' },
      { type: 'attachment', src: '' },
    ]);
  });
});

test('sizes read like a file manager', () => {
  expect(
    [0, 999, 1000, 1536, 48213, 10 * 1024 ** 2, 1.5 * 1024 ** 3].map(
      formatBytes
    )
  ).toEqual(['0 B', '999 B', '1 KB', '1.5 KB', '47 KB', '10 MB', '1.5 GB']);
});

test('full width and nonsense widths are not stored', () => {
  expect(
    [25, '50', 100, 0, -5, 300, 'x', undefined].map(videoDisplayWidth)
  ).toEqual([
    25,
    50,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
  ]);
});

describe('documents', () => {
  test('JSON keeps every field', () => {
    expect(saved(fullEditor(documentOf(video, file)))).toMatchObject([
      video,
      file,
    ]);
  });

  test('Markdown round trip keeps name, size and width', () => {
    const editor = fullEditor(documentOf(video, file));
    const markdown = exportMarkdown(editor);
    expect(markdown).toBe(
      [
        '[Demo \\[1\\].mp4](/files/demo.mp4 "video 1280x720 50%")',
        '[Plan.pdf](https://cdn.example.com/plan%20%281%29.pdf "attachment 48213 bytes")',
      ].join('\n\n')
    );
    const again = fullEditor();
    importMarkdown(again, markdown);
    expect(saved(again)).toMatchObject([
      video,
      { ...file, src: 'https://cdn.example.com/plan%20%281%29.pdf' },
    ]);
  });

  test('ordinary links and unsafe files stay out of the blocks', () => {
    const editor = fullEditor();
    importMarkdown(
      editor,
      [
        '[File a bug](https://example.com/issues)',
        '[Plan](/plan.pdf "attachment of the month")',
        '[x](javascript:alert(1) "video")',
      ].join('\n\n')
    );
    const types = (saved(editor) as { type: string }[]).map(({ type }) => type);
    expect(types).toEqual(['paragraph', 'paragraph', 'paragraph']);
  });

  test('the reader shows both, and nothing for an unfinished upload', () => {
    const html = renderDocumentHtml(documentOf(video, file));
    expect(html).toContain('src="/files/demo.mp4"');
    expect(html).toContain('width:50%');
    expect(html).toContain('aspect-ratio:1280 / 720');
    expect(html).toContain('controls=""');
    expect(html).toContain('download="Plan.pdf"');
    expect(html).toContain('47 KB');
    const unfinished = renderDocumentHtml(
      documentOf(
        { ...video, src: '', upload: 'a' },
        { ...file, src: 'javascript:alert(1)' }
      )
    );
    expect(unfinished).not.toMatch(/<video|<a |<figure/);
  });
});
