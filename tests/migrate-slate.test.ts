import { describe, expect, test } from 'bun:test';
import {
  fromSlate,
  type SlateElement,
  type SlateNode,
} from '../src/migrate.ts';
import examples from './fixtures/slate-examples.json';
import plate from './fixtures/slate-plate.json';
import { outline, reload, savedText, words } from './migrate-helpers.ts';

const el = (
  type: string,
  content: string | SlateNode[] = '',
  props: Record<string, unknown> = {}
): SlateElement => ({
  ...props,
  type,
  children: typeof content === 'string' ? [{ text: content }] : content,
});
const reasons = (result: ReturnType<typeof fromSlate>) =>
  result.notes.map((note) => note.feature + ' ' + note.result);
const plain = (value: string) => value.replace(/\s/g, '');
const textsOf = (value: unknown): string[] => {
  if (Array.isArray(value)) return value.flatMap(textsOf);
  if (typeof value !== 'object' || value === null) return [];
  if ('text' in value) return [String(value.text)];
  return 'children' in value ? textsOf(value.children) : [];
};
const shape = (value: unknown) =>
  outline(fromSlate(JSON.stringify(value)).state);

describe('published Slate and Plate documents', () => {
  for (const [name, doc] of Object.entries({
    ...examples.docs,
    ...plate.docs,
  })) {
    test(name + ' loads as it was converted, with all its text', () => {
      const { state } = fromSlate(JSON.stringify(doc));
      expect(savedText(reload(state))).toEqual(savedText(state));
      const converted = plain(words(state));
      for (const part of textsOf(doc)) expect(converted).toContain(plain(part));
    });
  }

  test('both list shapes of Plate become nested lists', () => {
    expect(shape(plate.docs.indentList)).toContain(
      '<check (x 待办事项 1)>\n<bullet (1)(<bullet (2)(<check (待办事项 2)>)>)>'
    );
    expect(shape(plate.docs.indentList)).toContain(
      '(罗马数字 2)(<number (数字 11)(数字 12)>)'
    );
    expect(shape(plate.docs.classicList)).toContain(
      '<number (红色)(蓝色)(<bullet (浅蓝色)(深蓝色)(<number (海军蓝)(青蓝色)>)>)(绿色)>'
    );
  });

  test('merged cells and image captions', () => {
    expect(shape(plate.docs.tableMerge)).toContain(
      'table{|4x1 p{插件}||p{标题}|'
    );
    expect(shape(plate.docs.media)).toEndWith(
      'p{图片说明}\np{自定义图片说明并调整图片大小。}'
    );
  });
});

describe('text', () => {
  test('combined marks, colors, and what the editor does not have', () => {
    const { state, notes } = fromSlate([
      el('p', [
        {
          text: '合并样式',
          bold: true,
          italic: true,
          strikethrough: true,
          color: '#e60000',
          fontSize: '18px',
        },
        { text: '键', kbd: true },
      ]),
    ]);
    expect(state.root.children[0]).toMatchObject({
      children: [
        { format: 7, style: 'color: #e60000; font-size: 18px;' },
        { format: 0 },
      ],
    });
    expect(notes.map((note) => note.value)).toEqual([{ kbd: true }]);
  });

  test('links as nodes and as marks, mentions, formulas', () => {
    const result = fromSlate([
      el('paragraph', [
        el('a', '节点', { url: 'https://a.example' }),
        { text: ' ' },
        { text: '标记', link: 'https://b.example' },
        { text: ' ' },
        el('mention', '', { value: '小林' }),
        el('inline_equation', '', { texExpression: 'x^2' }),
      ]),
    ]);
    expect(outline(result.state)).toBe(
      'p{[节点](https://a.example) [标记](https://b.example) @小林$x^2$}'
    );
    expect(reasons(result)).toEqual(['embed changed']);
  });
});

describe('blocks', () => {
  test('the same block under the names of different projects', () => {
    const { state, notes } = fromSlate([
      el('h2', '甲'),
      el('heading-two', '乙'),
      el('heading', '丙', { level: 2 }),
      el('block-quote', '引用'),
      el('code_block', [el('code_line', 'a'), el('code_line', 'b')]),
      el('hr'),
    ]);
    expect(outline(state)).toBe(
      'h2{甲}\nh2{乙}\nh2{丙}\nquote{引用}\ncode{a/b}\nhorizontalrule{}'
    );
    expect(notes).toEqual([]);
  });

  test('a paragraph and an image in a list item', () => {
    const result = fromSlate([
      el('numbered-list', [
        el('list-item', [el('paragraph', '一'), el('paragraph', '第二行')]),
        el('list-item', [
          el('list-item-text', '二'),
          el('image', '', { url: '/a.png' }),
        ]),
        el('list-item', '三'),
      ]),
    ]);
    expect(outline(result.state)).toBe(
      '<number (一/第二行)(二)>\nimage{/a.png}\n<number:3 (三)>'
    );
    expect(reasons(result)).toEqual(['block-format changed']);
    expect(savedText(reload(result.state))).toEqual(savedText(result.state));
  });

  test('numbers of indented paragraphs go on, and start again', () => {
    const item = (text: string, props = {}) =>
      el('p', text, { indent: 1, listStyleType: 'decimal', ...props });
    const { state } = fromSlate([
      item('一'),
      item('二', { listStart: 2 }),
      el('p', '中间'),
      item('五', { listStart: 5 }),
      item('一', { listRestart: 1 }),
    ]);
    expect(outline(state)).toBe(
      '<number (一)(二)>\np{中间}\n<number:5 (五)>\n<number (一)>'
    );
  });
});

describe('your own nodes', () => {
  test('what they hold stays, and what they are is listed', () => {
    const doc = [
      el('banner', [el('p', '左'), el('p', '右')], { size: 'big' }),
      el('poll', '', { question: '去哪' }),
    ];
    const result = fromSlate(doc);
    expect(outline(result.state)).toBe('p{左}\np{右}');
    expect(result.notes.map((note) => note.value)).toEqual([
      { type: 'banner', size: 'big' },
      { poll: { question: '去哪' } },
    ]);
    const own = fromSlate(doc, {
      convertEmbed: (name, value) =>
        name === 'poll' ? (value as { question: string }).question : null,
    });
    expect(outline(own.state)).toEndWith('p{去哪}');
  });

  test('refuses other formats', () => {
    for (const other of [
      '{"type":"doc","content":[]}',
      '{"ops":[]}',
      '[{"type":"paragraph","content":[]}]',
    ])
      expect(() => fromSlate(other)).toThrow('Expected a Slate or Plate value');
    expect(shape([])).toBe('p{}');
  });
});
