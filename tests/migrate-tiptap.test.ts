import { describe, expect, test } from 'bun:test';
import {
  fromTiptap,
  type ProseMirrorMark,
  type ProseMirrorNode,
} from '../src/migrate.ts';
import { highlightColors } from '../src/text-style.ts';
import avysen from './fixtures/tiptap-avysen.json';
import novel from './fixtures/tiptap-novel.json';
import qaScribe from './fixtures/tiptap-qa-scribe.json';
import simple from './fixtures/tiptap-simple.json';
import { outline, reload, savedText, words } from './migrate-helpers.ts';

const node = (
  type: string,
  content: ProseMirrorNode[] = [],
  attrs?: Record<string, unknown>
): ProseMirrorNode => ({ type, attrs, content });
const text = (value: string, ...marks: ProseMirrorMark[]): ProseMirrorNode => ({
  type: 'text',
  text: value,
  marks,
});
const p = (value: string) => node('paragraph', [text(value)]);
const convert = (...content: ProseMirrorNode[]) =>
  fromTiptap({ type: 'doc', content });
const reasons = (result: ReturnType<typeof fromTiptap>) =>
  result.notes.map((note) => note.feature + ' ' + note.result);
const plain = (value: string) => value.replace(/\s/g, '');
const textOf = (item: ProseMirrorNode): string =>
  (item.text ?? '') + (item.content ?? []).map(textOf).join('');

describe('published Tiptap documents', () => {
  for (const [name, { doc }] of Object.entries({
    avysen,
    novel,
    qaScribe,
    simple,
  })) {
    test(name + ' loads as it was converted, with all its text', () => {
      const { state } = fromTiptap(doc);
      expect(savedText(reload(state))).toEqual(savedText(state));
      expect(plain(words(state))).toBe(plain(textOf(doc)));
    });
  }

  test('the official template loses nothing but its own color names', () => {
    const { state, notes } = fromTiptap(simple.doc);
    expect(outline(state)).toContain(
      '<check (x Test template)([Integrate the free template]'
    );
    expect(notes.map((note) => note.value)).toEqual([
      'var(--tt-color-highlight-yellow)',
      'var(--tt-color-highlight-blue)',
    ]);
    const saved = JSON.stringify(state);
    for (const name of ['warning', 'accent'])
      expect(saved).toContain(
        highlightColors.find((color) => color.name === name)?.id ?? 'missing'
      );
  });

  test('a numbered list goes on after the tweet inside it', () => {
    const result = outline(fromTiptap(novel.doc).state);
    expect(result).toContain('embed{https://x.com/i/web/status/');
    expect(result).toContain('<number:5 (Mathematical symbols');
  });
});

describe('text', () => {
  test('keeps combined marks in both naming styles', () => {
    const { state, notes } = convert(
      node('paragraph', [
        text(
          '合并样式',
          { type: 'strong' },
          { type: 'em' },
          { type: 'underline' },
          { type: 'textStyle', attrs: { color: '#e60000', fontSize: '18px' } }
        ),
      ])
    );
    expect(state.root.children[0]).toMatchObject({
      children: [{ format: 11, style: 'color: #e60000; font-size: 18px;' }],
    });
    expect(notes).toEqual([]);
  });

  test('joins one link and keeps where it opens', () => {
    const link = {
      type: 'link',
      attrs: { href: 'https://a.example', target: '_blank', rel: 'noopener' },
    };
    const { state } = convert(
      node('paragraph', [
        text('一个', link),
        text('链接', link, { type: 'bold' }),
      ])
    );
    expect(outline(state)).toBe('p{[一个链接](https://a.example)}');
    expect(state.root.children[0]).toMatchObject({
      children: [{ target: '_blank', rel: 'noopener' }],
    });
  });

  test('mentions, emoji and formulas stay in the line', () => {
    const result = convert(
      node('paragraph', [
        node('mention', [], { id: '7', label: '小林' }),
        text(' '),
        node('emoji', [], { name: 'smile' }),
        node('inlineMath', [], { latex: 'x^2' }),
      ]),
      node('blockMath', [], { latex: 'e=mc^2' })
    );
    expect(outline(result.state)).toBe('p{@小林 :smile:$x^2$}\n$e=mc^2$');
    expect(reasons(result)).toEqual(['embed changed', 'embed changed']);
  });
});

describe('blocks', () => {
  test('nested lists, several paragraphs and an image in an item', () => {
    const result = convert(
      node(
        'orderedList',
        [
          node('listItem', [
            p('三'),
            p('第二段'),
            node('bulletList', [node('listItem', [p('子项')])]),
          ]),
          node('listItem', [
            p('四'),
            node('image', [], { src: '/a.png', alt: '图', width: 300 }),
          ]),
          node('listItem', [p('五')]),
        ],
        { start: 3 }
      ),
      node('orderedList', [node('listItem', [p('另一个列表')])])
    );
    expect(outline(result.state)).toBe(
      [
        '<number:3 (三/第二段)(<bullet (子项)>)(四)>',
        'image{/a.png}',
        '<number:5 (五)>',
        '<number (另一个列表)>',
      ].join('\n')
    );
    expect(reasons(result)).toEqual([
      'block-format changed',
      'media-layout removed',
    ]);
    expect(savedText(reload(result.state))).toEqual(savedText(result.state));
  });

  test('a list inside a quote follows the quote', () => {
    const result = convert(
      node('blockquote', [
        p('引用'),
        p('第二行'),
        node('bulletList', [node('listItem', [p('项')])]),
        p('结尾'),
      ])
    );
    expect(outline(result.state)).toBe(
      'quote{引用/第二行}\n<bullet (项)>\nquote{结尾}'
    );
    expect(reasons(result)).toEqual(['block-format changed']);
  });

  test('tables with merged cells, headers, shading and lists', () => {
    const cell = (type: string, content: ProseMirrorNode[], attrs = {}) =>
      node(type, content, attrs);
    const result = convert(
      node('table', [
        node('tableRow', [
          cell('tableHeader', [p('姓名')], { colspan: 2, colwidth: [90, 60] }),
        ]),
        node('table_row', [
          cell('table_cell', [p('小明')], { backgroundColor: '#ffeeaa' }),
          cell('table_cell', [
            node('taskList', [node('taskItem', [p('做')], { checked: true })]),
          ]),
        ]),
      ])
    );
    expect(outline(result.state)).toBe(
      'table{|2x1 p{姓名}||p{小明}|<check (x 做)>|}'
    );
    const [table] = JSON.parse(JSON.stringify(result.state.root.children));
    expect(table.children[0].children[0].headerState).toBe(1);
    expect(table.children[1].children[0].backgroundColor).toBe('#ffeeaa');
    expect(table.colWidths).toEqual([90, 60]);
    expect(result.notes).toEqual([]);
    expect(savedText(reload(result.state))).toEqual(savedText(result.state));
  });
});

describe('what is not carried over', () => {
  test('a frame of your own goes, its content stays, and ids are not reported', () => {
    const result = convert(
      node('banner', [p('提示')], { size: 'big' }),
      node('paragraph', [text('有编号')], { id: 'a1', 'data-toc-id': 'a1' }),
      node('chart', [], { series: [1, 2] })
    );
    expect(outline(result.state)).toBe('p{提示}\np{有编号}');
    expect(result.notes).toMatchObject([
      { value: { type: 'banner', attrs: { size: 'big' } } },
      { value: { chart: { series: [1, 2] } }, at: ['content[2]'] },
    ]);
  });

  test('the host can answer for its own nodes', () => {
    const { state, notes } = fromTiptap(
      [node('callout', [p('提示')]), node('chart', [], { id: 4 })],
      {
        convertEmbed: (name) =>
          name === 'chart' ? '图表 4' : { type: 'horizontalrule', version: 1 },
      }
    );
    expect(outline(state)).toBe('horizontalrule{}\np{图表 4}');
    expect(notes).toEqual([]);
  });

  test('refuses anything that is not a document', () => {
    expect(() => fromTiptap('{"ops":[]}')).toThrow('type: "doc"');
    expect(outline(fromTiptap({ type: 'doc' }).state)).toBe('p{}');
  });
});
