import { describe, expect, test } from 'bun:test';
import { fileURLToPath } from 'node:url';
import { fromQuill, type QuillOp } from '../src/migrate.ts';
import {
  blockKit,
  chapter,
  quillDocs,
  superscript,
} from './fixtures/quill-documents.ts';
import { flutterQuill } from './fixtures/quill-flutter.ts';
import { outline, reload, savedText, words } from './migrate-helpers.ts';

const convert = (...ops: QuillOp[]) => fromQuill({ ops });
const line = (text: string, attributes?: Record<string, unknown>) => [
  { insert: text },
  { insert: '\n', attributes },
];
const features = (result: ReturnType<typeof fromQuill>) =>
  result.notes.map((note) => note.result + ' ' + note.feature);

describe('published Quill documents', () => {
  for (const [name, delta] of Object.entries({
    blockKit,
    chapter,
    flutterQuill,
    quillDocs,
    superscript,
  })) {
    test(name + ' loads as it was converted, with all its text', () => {
      const { state } = fromQuill(delta);
      expect(savedText(reload(state))).toEqual(savedText(state));
      const ops = Array.isArray(delta) ? delta : delta.ops;
      const text = ops
        .map((op) => (typeof op.insert === 'string' ? op.insert : ''))
        .join('');
      const plain = (value: string) => value.replace(/\s/g, '');
      const links = /https:\/\/user-images\S+\.mp4/;
      expect(plain(words(state)).replace(links, '')).toBe(plain(text));
    });
  }

  test('keeps the shape of a Chinese document', () => {
    expect(outline(fromQuill(blockKit).state)).toBe(
      [
        'h1{标题}',
        'p{首行加粗、斜体、下划线、组合}',
        'h2{代码块}',
        'code{const a = "Hello World";/console.log(a);}',
        'h2{图片}',
        'image{data:image/gif;base64,R0lGODlhAQABAIAAAAUEBAAAACwAAAAAAQABAAACAkQBADs=}',
        'p{}',
      ].join('\n')
    );
  });

  test('says what the largest one could not keep', () => {
    expect(
      fromQuill(flutterQuill).notes.map((note) => [
        note.result,
        note.feature,
        note.value,
      ])
    ).toEqual([
      [
        'removed',
        'media-layout',
        {
          width: '100',
          height: '100',
          style: 'width:500px; height:350px;',
        },
      ],
      [
        'changed',
        'video',
        'https://www.youtube.com/watch?v=V4hgdKhIqtc&list=PLbhaS_83B97s78HsDTtplRTEhcFsqSqIK&index=1',
      ],
      [
        'changed',
        'video',
        'https://user-images.githubusercontent.com/122956/126238875-22e42501-ad41-4266-b1d6-3f89b5e3b79b.mp4',
      ],
      ['removed', 'text-format', { token: 'built_in' }],
      ['removed', 'text-format', { token: 'operator' }],
      ['removed', 'text-format', { token: 'literal' }],
      [
        'removed',
        'media-layout',
        {
          width: '230',
          style: 'display: block; margin: auto; width: 500px;',
        },
      ],
    ]);
  });
});

describe('blocks', () => {
  test('nests mixed lists and keeps counting', () => {
    const { state } = convert(
      ...line('一', { list: 'ordered' }),
      ...line('甲', { list: 'bullet', indent: 1 }),
      ...line('深', { list: 'checked', indent: 3 }),
      ...line('二', { list: 'ordered' }),
      ...line('点', { list: 'bullet' }),
      ...line('三', { list: 'ordered' }),
      { insert: '断开\n' },
      ...line('重新数', { list: 'ordered' })
    );
    expect(outline(state)).toBe(
      [
        '<number (一)(<bullet (甲)(<check (<check (x 深)>)>)>)(二)>',
        '<bullet (点)>',
        '<number:3 (三)>',
        'p{断开}',
        '<number (重新数)>',
      ].join('\n')
    );
    expect(savedText(reload(state))).toEqual(savedText(state));
  });

  test('keeps alignment, direction, quotes, code, formulas and videos', () => {
    const { state, notes } = convert(
      ...line('居中', { align: 'center' }),
      ...line('שלום', { align: 'right', direction: 'rtl' }),
      ...line('q1', { blockquote: true }),
      ...line('q2', { blockquote: true }),
      ...line('const a = 1;', { 'code-block': 'javascript' }),
      ...line('', { 'code-block': 'javascript' }),
      ...line('\tb', { 'code-block': 'javascript' }),
      { insert: { formula: 'e=mc^2' } },
      { insert: '\n' },
      {
        insert: {
          video: 'https://www.youtube.com/embed/dQw4w9WgXcQ?showinfo=0',
        },
      },
      { insert: '\n' }
    );
    expect(outline(state)).toBe(
      [
        'p{居中}',
        'p{שלום}',
        'quote{q1/q2}',
        'code{const a = 1;//→b}',
        'p{$e=mc^2$}',
        'embed{https://www.youtube.com/watch?v=dQw4w9WgXcQ}',
        'p{}',
      ].join('\n')
    );
    expect(state.root.children[0]).toMatchObject({ format: 'center' });
    expect(state.root.children[1]).toMatchObject({
      format: 'right',
      direction: 'rtl',
    });
    expect(state.root.children[3]).toMatchObject({ language: 'javascript' });
    expect(notes).toEqual([]);
    expect(savedText(reload(state))).toEqual(savedText(state));
  });
});

describe('images and empty documents', () => {
  test('an image splits its line, and the list goes on after it', () => {
    const { state, notes } = convert(
      { insert: '第一步' },
      {
        insert: { image: 'https://example.com/a.png' },
        attributes: { alt: '截图' },
      },
      { insert: '\n', attributes: { list: 'ordered' } },
      ...line('第二步', { list: 'ordered' })
    );
    expect(outline(state)).toBe(
      '<number (第一步)>\nimage{https://example.com/a.png}\n<number:2 (第二步)>'
    );
    expect(state.root.children[1]).toMatchObject({ altText: '截图' });
    expect(notes).toMatchObject([{ value: { list: 'ordered' } }]);
  });

  test('an empty document has one empty paragraph', () => {
    expect(outline(fromQuill([]).state)).toBe('p{}');
    expect(outline(fromQuill('{"ops":[{"insert":"\\n"}]}').state)).toBe('p{}');
    const twice = JSON.stringify(JSON.stringify(quillDocs));
    expect(fromQuill(twice)).toEqual(fromQuill(quillDocs));
  });
});

describe('tables', () => {
  test('Quill 2 tables', () => {
    const cell = (text: string, row: string) => line(text, { table: row });
    const { state, notes } = convert(
      ...cell('姓名', 'row-a1'),
      ...cell('城市', 'row-a1'),
      ...cell('小明', 'row-b2'),
      { insert: '后文\n' }
    );
    expect(outline(state)).toBe(
      'table{|p{姓名}|p{城市}||p{小明}|p{}|}\np{后文}'
    );
    expect(notes).toEqual([]);
    expect(savedText(reload(state))).toEqual(savedText(state));
  });

  test('quill-better-table: merged cells and several lines in a cell', () => {
    const cell = (text: string, row: string, id: string, span = {}) =>
      line(text, {
        row,
        'table-cell-line': {
          row,
          cell: id,
          rowspan: '1',
          colspan: '1',
          ...span,
        },
      });
    const { state, notes } = convert(
      { insert: '\n\n\n', attributes: { 'table-col': { width: '100' } } },
      ...cell('A', 'r1', 'c1', { rowspan: '2' }),
      ...cell('B', 'r1', 'c2', { colspan: '2' }),
      ...cell('C1', 'r2', 'c3'),
      ...cell('C2', 'r2', 'c3'),
      ...cell('D', 'r2', 'c4')
    );
    expect(outline(state)).toBe('table{|1x2 p{A}|2x1 p{B}||p{C1}p{C2}|p{D}|}');
    expect(state.root.children[0]).toMatchObject({
      colWidths: [100, 100, 100],
    });
    expect(notes).toEqual([]);
    expect(savedText(reload(state))).toEqual(savedText(state));
  });

  test('quill-table-better: headings, lists and shading in cells', () => {
    const box = { 'data-row': 'r1', style: 'background: #ffeeaa; width: 9px' };
    const { state } = convert(
      {
        insert: '\n',
        attributes: { 'table-temporary': { style: 'width: 9px' } },
      },
      ...line('标题', {
        'table-header': { cellId: 'c1', value: 2 },
        'table-cell': box,
      }),
      ...line('正文', { 'table-cell-block': 'c1', 'table-cell': box }),
      ...line('项', {
        'table-list': 'ordered',
        'table-list-container': { 'data-row': 'r1', cellId: 'c2' },
      })
    );
    expect(outline(state)).toBe('table{|h2{标题}p{正文}|<number (项)>|}');
    const [table] = JSON.parse(JSON.stringify(state.root.children));
    expect(table.children[0].children[0].backgroundColor).toBe('#ffeeaa');
    // Shading does not follow the theme, so its text gets a fixed color too.
    expect(JSON.stringify(table)).toContain('color: black');
    expect(savedText(reload(state))).toEqual(savedText(state));
  });

  test('a damaged span cannot blow up the table', () => {
    const cell = { row: 'r', cell: 'c', rowspan: 9e9, colspan: 9e9 };
    const result = convert(...line('x', { 'table-cell-line': cell }));
    expect(outline(result.state)).toBe('table{|p{x}|}');
    expect(features(result)).toEqual(['changed table-layout']);
  });
});

describe('what is not carried over', () => {
  test('keeps the full value, the place and the count', () => {
    const { notes } = convert(
      { insert: 'a', attributes: { comment: 7 } },
      { insert: { poll: { id: 3 } } },
      { insert: 'b', attributes: { comment: 7 } },
      { insert: '\n', attributes: { frontmatter: 'true' } },
      { insert: { image: 'images/local.png' } },
      { insert: '\n' }
    );
    expect(notes.map(({ message, ...note }) => note)).toEqual([
      {
        result: 'removed',
        feature: 'block-format',
        value: { frontmatter: 'true' },
        at: ['ops[3]'],
      },
      {
        result: 'removed',
        feature: 'text-format',
        value: { comment: 7 },
        at: ['ops[0]', 'ops[2]'],
      },
      {
        result: 'removed',
        feature: 'embed',
        value: { poll: { id: 3 } },
        at: ['ops[1]'],
      },
      {
        result: 'removed',
        feature: 'image',
        value: 'images/local.png',
        at: ['ops[4]'],
      },
    ]);
    expect(notes.every((note) => note.message)).toBe(true);
  });

  test('the host can move files and answer for its own embeds', () => {
    const { state, notes } = fromQuill(
      [
        { insert: { image: 'images/a.png' } },
        { insert: { ticket: 42 }, attributes: { bold: true } },
        { insert: { mention: { value: '小明', denotationChar: '@' } } },
        { insert: '\n' },
      ],
      {
        resolveUrl: (url, kind) =>
          kind === 'image' ? 'https://cdn.example/' + url : null,
        convertEmbed: (name, value) => (name === 'ticket' ? '#' + value : null),
      }
    );
    expect(outline(state)).toBe(
      'image{https://cdn.example/images/a.png}\np{#42@小明}'
    );
    expect(notes).toMatchObject([{ result: 'changed', feature: 'embed' }]);
  });

  test('refuses a change and anything that is not a Delta', () => {
    expect(() =>
      fromQuill([{ insert: 'a' }, { retain: 1 } as QuillOp])
    ).toThrow('retain or delete');
    expect(() => fromQuill('{"type":"doc"}')).toThrow('ops array');
  });
});

test('the entry has no editor, React or CSS in it', async () => {
  const build = await Bun.build({
    entrypoints: [fileURLToPath(new URL('../src/migrate.ts', import.meta.url))],
    packages: 'external',
    target: 'node',
  });
  const code = await build.outputs[0].text();
  expect(code).not.toMatch(/\bfrom\s*["']/);
  expect(code).not.toMatch(/\b(?:document|window)\.\w/);
});
