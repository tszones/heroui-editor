import { describe, expect, test } from 'bun:test';
import {
  fromBlockNote,
  fromEditorJs,
  fromSlate,
  fromTiptap,
  type MigrationResult,
  type ProseMirrorNode,
  type SlateElement,
  type SlateNode,
} from '../src/migrate.ts';
import { outline, reload, savedText } from './migrate-helpers.ts';

/** Every result has to open in the editor and save the same document. */
function shown(result: MigrationResult) {
  expect(savedText(reload(result.state))).toEqual(savedText(result.state));
  return outline(result.state);
}
const values = ({ notes }: MigrationResult) => notes.map((note) => note.value);

type Attrs = Record<string, unknown>;
const words = (text: string) => ({ type: 'text', text });
const node = (
  type: string,
  content: ProseMirrorNode[],
  attrs?: Attrs
): ProseMirrorNode => ({ type, content, ...(attrs ? { attrs } : {}) });
const p = (text: string) => node('paragraph', [words(text)]);
const tiptap = (...content: ProseMirrorNode[]) =>
  fromTiptap({ type: 'doc', content });

describe('Tiptap frames', () => {
  test('callouts keep their tone and hold whole blocks', () => {
    const list = node('bulletList', [node('listItem', [p('一')])]);
    const result = tiptap(
      node('callout', [p('提示'), list], { type: 'warning' }),
      node('admonition', [p('小心')], { kind: 'caution', id: 'a' }),
      node('tip', [p('建议')], { title: '标题' })
    );
    expect(shown(result)).toBe(
      'warning{p{提示}<bullet (一)>}\ndanger{p{小心}}\nsuccess{p{标题}p{建议}}'
    );
    expect(values(result)).toEqual([]);
  });

  test('details become a section with its title, open or closed', () => {
    const details = (attrs?: Attrs) =>
      node(
        'details',
        [
          node('detailsSummary', [words('更多')]),
          node('detailsContent', [p('里面'), node('horizontalRule', [])]),
        ],
        attrs
      );
    const result = tiptap(
      details(),
      details({ open: true }),
      node('toggle', [p('正文')], { title: '标题' })
    );
    expect(shown(result)).toBe(
      [
        'closed{p{更多}}{p{里面}horizontalrule{}}',
        'open{p{更多}}{p{里面}horizontalrule{}}',
        'closed{p{标题}}{p{正文}}',
      ].join('\n')
    );
    expect(values(result)).toEqual([]);
  });

  test('two to five columns stay, and uneven widths are listed', () => {
    const row = (...widths: number[]) =>
      node(
        'columns',
        widths.map((width, index) => node('column', [p(`${index}`)], { width }))
      );
    const result = tiptap(
      row(33.333, 33.334),
      row(1, 2, 1),
      row(1, 1, 1, 1, 1, 1)
    );
    expect(shown(result)).toBe(
      [
        'columns{p{0}}{p{1}}',
        'columns{p{0}}{p{1}}{p{2}}',
        'columns{p{0}}{p{1}}{p{2}}{p{3}}{p{4}p{5}}',
      ].join('\n')
    );
    expect(values(result)).toEqual([
      { columns: { width: [1, 2, 1] } },
      { columns: { columns: 6 } },
    ]);
  });

  test('a frame leaves the list it was in', () => {
    const item = node('listItem', [p('一'), node('callout', [p('提示')])]);
    const result = tiptap(node('bulletList', [item]));
    expect(shown(result)).toBe('<bullet (一)>\ninfo{p{提示}}');
    expect(result.notes[0]).toMatchObject({
      feature: 'block-format',
      result: 'changed',
    });
  });
});

describe('BlockNote frames', () => {
  const block = (type: string, content?: string, more: Attrs = {}) => ({
    type,
    content,
    ...more,
  });

  test('callouts, with their text in the content, a setting or blocks', () => {
    const result = fromBlockNote([
      block('callout', '好', { props: { calloutType: 'TIP', emoji: '💡' } }),
      block('alert', undefined, { props: { type: 'warning', text: '小心' } }),
      block('callout', undefined, {
        props: { calloutType: 'EXAM', icon: '🙀' },
        children: [block('bulletListItem', '一')],
      }),
    ]);
    expect(shown(result)).toBe(
      'success lightbulb{p{好}}\nwarning{p{小心}}\ninfo{<bullet (一)>}'
    );
    expect(values(result)).toEqual([
      { callout: { calloutType: 'EXAM', icon: '🙀' } },
    ]);
  });

  test('toggles and toggle headings hold the blocks under them', () => {
    const result = fromBlockNote([
      block('toggleListItem', '更多', {
        children: [block('paragraph', '里面'), block('toggleListItem', '空')],
      }),
      block('heading', '标题', {
        props: { level: 2, isToggleable: true },
        children: [block('paragraph', '正文')],
      }),
    ]);
    expect(shown(result)).toBe(
      'closed{p{更多}}{p{里面}closed{p{空}}{p{}}}\nclosed{h2{标题}}{p{正文}}'
    );
    expect(values(result)).toEqual([]);
  });

  test('columns', () => {
    const column = (text: string, width: number) =>
      block('column', undefined, {
        props: { width },
        children: [block('paragraph', text)],
      });
    const result = fromBlockNote([
      block('columnList', undefined, {
        children: [column('左', 0.8), column('右', 1.2)],
      }),
    ]);
    expect(shown(result)).toBe('columns{p{左}}{p{右}}');
    expect(values(result)).toEqual([{ columnList: { width: [0.8, 1.2] } }]);
  });
});

describe('Editor.js frames', () => {
  const block = (type: string, data: Attrs) => ({ type, data });
  const line = (text: string) => block('paragraph', { text });
  const convert = (...blocks: ReturnType<typeof block>[]) =>
    fromEditorJs({ blocks });

  test('warnings and alerts are callouts', () => {
    const result = convert(
      block('warning', { title: '注意', message: '别<b>删</b>' }),
      block('alert', { type: 'primary', align: 'left', message: '好' }),
      block('callout', { emoji: '⚠️', text: '小心' })
    );
    expect(shown(result)).toBe(
      'warning{p{注意}p{别删}}\ninfo{p{好}}\nwarning{p{小心}}'
    );
    expect(values(result)).toEqual([
      { alert: { type: 'primary', align: 'left' } },
    ]);
  });

  test('columns, whatever the tool calls its documents', () => {
    const result = convert(
      block('columns', { cols: [{ blocks: [line('左')] }, { blocks: [] }] }),
      block('twoColumns', {
        layout: 'equal',
        isReversed: true,
        left: { time: 1, blocks: [line('左')], version: '2' },
        right: { time: 1, blocks: [line('右')], version: '2' },
      })
    );
    expect(shown(result)).toBe('columns{p{左}}{p{}}\ncolumns{p{左}}{p{右}}');
    expect(values(result)).toEqual([{ twoColumns: { isReversed: true } }]);
  });

  test('toggles hold their own blocks, or the ones counted after them', () => {
    const result = convert(
      block('toggle', { title: '一', level: 2, blocks: [line('里面')] }),
      block('toggle', { text: '二', fk: 'x', status: 'open', items: 2 }),
      line('甲'),
      block('toggle', { text: '三', items: 1 }),
      line('乙'),
      line('外面'),
      block('faq', { items: [{ question: '问', answer: '答' }] })
    );
    expect(shown(result)).toBe(
      [
        'closed{h2{一}}{p{里面}}',
        'open{p{二}}{p{甲}closed{p{三}}{p{乙}}}',
        'p{外面}',
        'closed{p{问}}{p{答}}',
      ].join('\n')
    );
    expect(values(result)).toEqual([]);
  });
});

describe('Slate and Plate frames', () => {
  const el = (
    type: string,
    inside: string | SlateNode[],
    more: Attrs = {}
  ): SlateElement => ({
    type,
    children: typeof inside === 'string' ? [{ text: inside }] : inside,
    ...more,
  });

  test('callouts and columns', () => {
    const column = (text: string) =>
      el('column', [el('p', text)], { width: '50%' });
    const result = fromSlate([
      el('callout', '好', { variant: 'success', icon: '💡' }),
      el('column_group', [column('左'), column('右')], { layout: [50, 50] }),
    ]);
    expect(shown(result)).toBe(
      'success lightbulb{p{好}}\ncolumns{p{左}}{p{右}}'
    );
    expect(values(result)).toEqual([]);
  });

  test('a toggle of Plate holds the lines further in that follow it', () => {
    const result = fromSlate([
      el('toggle', '一'),
      el('p', '里面', { indent: 1 }),
      el('toggle', '二', { indent: 1 }),
      el('p', '更里面', { indent: 2 }),
      el('p', '外面'),
    ]);
    expect(shown(result)).toBe(
      'closed{p{一}}{p{里面}closed{p{二}}{p{更里面}}}\np{外面}'
    );
    expect(values(result)).toEqual([]);
  });

  test('your own answer goes first', () => {
    const doc = [el('toggle', '一'), el('p', '里面', { indent: 1 })];
    const { state } = fromSlate(doc, {
      convertEmbed: (name) => (name === 'toggle' ? '我的' : null),
    });
    expect(outline(state)).toBe('p{我的}\np{里面}');
  });
});
