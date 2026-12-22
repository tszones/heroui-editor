import { describe, expect, test } from 'bun:test';
import { type BlockNoteBlock, fromBlockNote } from '../src/migrate.ts';
import { textColors } from '../src/text-style.ts';
import happy from './fixtures/blocknote-happy.json';
import noat from './fixtures/blocknote-noat.json';
import standard from './fixtures/blocknote-standard.json';
import { outline, reload, savedText, words } from './migrate-helpers.ts';

const block = (
  type: string,
  content?: BlockNoteBlock['content'],
  props: Record<string, unknown> = {},
  children: BlockNoteBlock[] = []
): BlockNoteBlock => ({ type, props, content, children });
const reasons = (result: ReturnType<typeof fromBlockNote>) =>
  result.notes.map((note) => note.feature + ' ' + note.result);
const plain = (value: string) => value.replace(/\s/g, '');
const textsOf = (value: unknown): string[] => {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(textsOf);
  if (typeof value !== 'object' || value === null) return [];
  const { text, content, rows, cells, children } = value as Record<
    string,
    unknown
  >;
  return [text, content, rows, cells, children].flatMap(textsOf);
};

test('formulas, diagrams and highlight blocks that an app added itself', () => {
  const formula = 'E = mc^2';
  const inline = { type: 'inlineMath', props: { expression: formula } };
  const chart = 'flowchart TD\nA --> B';
  const { state, notes } = fromBlockNote([
    block('math', undefined, { expression: formula, autoEdit: false }),
    block('paragraph', [inline]),
    block('mermaid', chart),
    block('highlightBlock', 'Careful', { icon: '💡' }),
    block('math', undefined, { source: formula }),
    block('math', undefined, { expression: '', textAlignment: 'left' }),
  ]);
  const saved = JSON.stringify(state);
  expect(saved.split(`"latex":"${formula}"`)).toHaveLength(3);
  expect(saved).toContain('"language":"mermaid"');
  expect(words(state)).toContain('Careful');
  expect(saved).toContain('"type":"callout"');
  expect(notes.flatMap((note) => note.at)).toEqual(['[4]']);
});

describe('published BlockNote documents', () => {
  for (const [name, { doc }] of Object.entries({ happy, noat, standard })) {
    test(name + ' loads as it was converted, with all its text', () => {
      const { state } = fromBlockNote(JSON.stringify(doc));
      expect(savedText(reload(state))).toEqual(savedText(state));
      const converted = plain(words(state));
      for (const part of textsOf(doc)) expect(converted).toContain(plain(part));
    });
  }

  test('nested lists keep their kinds and checkboxes', () => {
    const result = outline(fromBlockNote(JSON.stringify(noat.doc)).state);
    expect(result).toContain(
      '<number (First numbered item)(Second with nested bullets)(<bullet (Sub-point one)(Sub-point two)>)>'
    );
    expect(result).toContain(
      '<check (Unchecked task)(x Completed task)(<check (Sub-task still open)>)>'
    );
  });
});

describe('text', () => {
  test('combined styles, and palette colors that follow the theme', () => {
    const result = fromBlockNote([
      block('paragraph', [
        {
          type: 'text',
          text: '合并样式',
          styles: { bold: true, italic: true, strike: true, textColor: 'red' },
        },
      ]),
    ]);
    const danger = textColors.find((color) => color.name === 'danger')?.id;
    expect(result.state.root.children[0]).toMatchObject({
      children: [{ format: 7, style: `color: ${danger};` }],
    });
    expect(result.notes).toMatchObject([{ feature: 'color', value: 'red' }]);
  });

  test('links, mentions and text written as a plain string', () => {
    const result = fromBlockNote([
      block('paragraph', '一句话'),
      block('paragraph', [
        { type: 'link', href: 'https://a.example', content: '链接' },
        ' ',
        { type: 'mention', props: { user: '小林' } },
      ]),
    ]);
    expect(outline(result.state)).toBe(
      'p{一句话}\np{[链接](https://a.example) @小林}'
    );
    expect(reasons(result)).toEqual(['embed changed']);
  });

  test('a colored block colors its text and the blocks under it', () => {
    const result = fromBlockNote([
      block('paragraph', '上', { backgroundColor: 'yellow' }, [
        block('paragraph', '下'),
      ]),
    ]);
    const saved = JSON.stringify(result.state);
    expect(saved.match(/background-color/g)).toHaveLength(2);
    expect(result.state.root.children[1]).toMatchObject({ indent: 1 });
    expect(reasons(result)).toEqual(['color changed']);
  });
});

describe('blocks', () => {
  test('numbers start again after another block, and keep their start', () => {
    const { state } = fromBlockNote([
      block('numberedListItem', '一'),
      block('numberedListItem', '二', {}, [
        block('numberedListItem', '二之一'),
        block('image', undefined, { url: '/a.png', caption: '图注' }),
      ]),
      block('numberedListItem', '三'),
      block('paragraph', '中间'),
      block('numberedListItem', '五', { start: 5 }),
    ]);
    expect(outline(state)).toBe(
      [
        '<number (一)(二)(<number (二之一)>)>',
        'image{/a.png}',
        'p{图注}',
        '<number:3 (三)>',
        'p{中间}',
        '<number:5 (五)>',
      ].join('\n')
    );
    expect(savedText(reload(state))).toEqual(savedText(state));
  });

  test('tables with header rows and columns, merged and shaded cells', () => {
    const cell = (text: string, props = {}) => ({
      type: 'tableCell',
      props,
      content: [{ type: 'text', text, styles: {} }],
    });
    const result = fromBlockNote([
      block('table', {
        type: 'tableContent',
        headerRows: 1,
        headerCols: 1,
        columnWidths: [120, null],
        rows: [
          { cells: [cell('姓名'), cell('成绩')] },
          {
            cells: [cell('小明', { rowspan: 2 }), cell('90')],
          },
          { cells: [cell('95', { backgroundColor: 'green' })] },
        ],
      }),
    ]);
    expect(outline(result.state)).toBe(
      'table{|p{姓名}|p{成绩}||1x2 p{小明}|p{90}||p{95}|}'
    );
    const [table] = JSON.parse(JSON.stringify(result.state.root.children));
    expect(table.colWidths).toEqual([120, 120]);
    const headers = table.children.map((row: { children: unknown[] }) =>
      row.children.map(
        (entry) => (entry as { headerState: number }).headerState
      )
    );
    expect(headers).toEqual([[3, 1], [2, 0], [0]]);
    expect(reasons(result)).toEqual(['color changed']);
    expect(savedText(reload(result.state))).toEqual(savedText(result.state));
  });
});

describe('files and your own blocks', () => {
  test('sounds and files become links, and empty ones leave nothing', () => {
    const result = fromBlockNote([
      block('file', undefined, {
        url: 'https://a.example/b.pdf',
        name: '合同',
      }),
      block('audio', undefined, { url: '', name: '', caption: '' }),
    ]);
    expect(outline(result.state)).toBe('p{[合同](https://a.example/b.pdf)}');
    expect(reasons(result)).toEqual(['embed changed']);
  });

  test('your own blocks keep their content, or become what you return', () => {
    const doc = [
      block('callout', undefined, { kind: 'tip' }, [
        block('paragraph', '提示'),
      ]),
      block('terminal', undefined, { code: 'bun test' }),
      block('poll', undefined, { question: '去哪' }),
    ];
    const result = fromBlockNote(doc);
    expect(outline(result.state)).toBe('success{p{提示}}\ncode{bun test}');
    expect(result.notes.map((note) => note.value)).toEqual([
      { type: 'terminal', props: {} },
      { poll: { question: '去哪' } },
    ]);
    const own = fromBlockNote(doc, {
      convertEmbed: (name, value) =>
        name === 'poll' ? (value as { question: string }).question : null,
    });
    expect(outline(own.state)).toEndWith('p{去哪}');
  });
});

describe('input', () => {
  test('an empty document, and JSON that was encoded twice', () => {
    expect(outline(fromBlockNote([]).state)).toBe('p{}');
    const twice = JSON.stringify(JSON.stringify([block('paragraph', '好')]));
    expect(outline(fromBlockNote(twice).state)).toBe('p{好}');
  });

  test('refuses other formats', () => {
    for (const other of ['{"type":"doc"}', '{"ops":[]}', '[{"insert":"a"}]'])
      expect(() => fromBlockNote(other)).toThrow('Expected a BlockNote');
  });
});
