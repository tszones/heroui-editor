import { describe, expect, test } from 'bun:test';
import { type EditorJsBlock, fromEditorJs } from '../src/migrate.ts';
import { highlightColors } from '../src/text-style.ts';
import kitIos from './fixtures/editorjs-kit-ios.json';
import php from './fixtures/editorjs-php.json';
import reactRenderer from './fixtures/editorjs-react-renderer.json';
import { outline, reload, savedText, words } from './migrate-helpers.ts';

const block = (
  type: string,
  data: Record<string, unknown> = {},
  tunes?: Record<string, unknown>
): EditorJsBlock => ({ type, data, tunes });
const convert = (...blocks: EditorJsBlock[]) => fromEditorJs({ blocks });
const reasons = (result: ReturnType<typeof fromEditorJs>) =>
  result.notes.map((note) => note.feature + ' ' + note.result);
const firstLine = (html: string) =>
  JSON.parse(
    JSON.stringify(convert(block('paragraph', { text: html })).state.root)
  ).children[0].children;

describe('published Editor.js documents', () => {
  for (const [name, { doc }] of Object.entries({
    kitIos,
    php,
    reactRenderer,
  })) {
    test(name + ' loads as it was converted, with its text', () => {
      const { state } = fromEditorJs(JSON.stringify(doc));
      expect(savedText(reload(state))).toEqual(savedText(state));
      for (const { data } of doc.blocks)
        if ('text' in data && typeof data.text === 'string')
          expect(words(state)).toContain(data.text.split(/[<&]/)[0].trim());
    });
  }

  test('the official demo loses nothing', () => {
    const { state, notes } = fromEditorJs(JSON.stringify(reactRenderer.doc));
    const result = outline(state);
    expect(result).toContain(
      '<bullet (Apples)(<bullet (Red)(Green)>)(Bananas)(<bullet (Yellow)>)>'
    );
    expect(result).toContain('table{|p{Kine}|p{Pigs}|p{Chicken}||');
    expect(result).toContain(
      '[ready-to-use Blocks](https://github.com/editor-js)'
    );
    expect(JSON.stringify(state)).toContain(
      highlightColors.find((color) => color.name === 'warning')?.id ?? 'missing'
    );
    expect(notes).toEqual([]);
  });
});

describe('text', () => {
  test('combined tags, colors and entities', () => {
    expect(
      firstLine(
        '<b><i>合并<u>样式</u></i></b> 3&nbsp;kg &lt;b&gt; &amp;amp; A&#8364;&unknown;'
      )
    ).toMatchObject([
      { text: '合并', format: 3 },
      { text: '样式', format: 11 },
      { text: ' 3\u00a0kg <b> &amp; A€&unknown;', format: 0 },
    ]);
    expect(
      firstLine('<span style="color: #e60000; font-size: 18px">红</span>')
    ).toMatchObject([{ style: 'color: #e60000; font-size: 18px;' }]);
  });

  test('a space the browser wrote as &nbsp; can wrap again', () => {
    expect(firstLine('一个&nbsp;<b>词</b>')).toMatchObject([
      { text: '一个 ' },
      { text: '词' },
    ]);
  });

  test('line breaks, paragraphs in a paragraph and unclosed tags', () => {
    const { state, notes } = convert(
      block('paragraph', { text: '一<br>二<p>三</p><p>四</p>' }),
      block('paragraph', { text: '<b>五<i>六</b>七 1 < 2 > 0' })
    );
    expect(outline(state)).toBe('p{一/二/三/四}\np{五六七 1 < 2 > 0}');
    expect(notes).toEqual([]);
  });

  test('scripts and unsafe links never get in, and are listed', () => {
    const result = convert(
      block('paragraph', {
        text: '好<script>alert(1)</script> <a href="javascript:alert(1)">点</a>',
      })
    );
    expect(outline(result.state)).toBe('p{好 点}');
    expect(reasons(result)).toEqual(['embed removed', 'link removed']);
  });
});

describe('blocks', () => {
  test('every list shape: strings, nested items, checklists', () => {
    const { state } = convert(
      block('list', {
        style: 'ordered',
        meta: { start: 3, counterType: 'numeric' },
        items: [{ content: '三', items: [{ content: '子项', items: [] }] }],
      }),
      block('list', { style: 'unordered', items: ['甲', '乙'] }),
      block('list', {
        style: 'checklist',
        items: [{ content: '做完', meta: { checked: true }, items: [] }],
      }),
      block('checklist', { items: [{ text: '没做', checked: false }] })
    );
    expect(outline(state)).toBe(
      [
        '<number:3 (三)(<number (子项)>)>',
        '<bullet (甲)(乙)>',
        '<check (x 做完)>',
        '<check (没做)>',
      ].join('\n')
    );
    expect(savedText(reload(state))).toEqual(savedText(state));
  });

  test('images, players, preview cards and files', () => {
    const result = convert(
      block('image', {
        file: { url: '/a.png' },
        caption: '<i>图注</i>',
        stretched: true,
      }),
      block('embed', {
        service: 'youtube',
        source: 'https://www.youtube.com/watch?v=5IydCAYB5N0&amp;ab=1',
        width: 580,
      }),
      block('linkTool', {
        link: 'https://a.example',
        meta: { title: '一个网站' },
      }),
      block('attaches', { file: { url: '/b.pdf', name: 'b.pdf' }, title: '' })
    );
    expect(outline(result.state)).toBe(
      [
        'image{/a.png}',
        'p{图注}',
        'embed{https://www.youtube.com/watch?v=5IydCAYB5N0}',
        'p{[一个网站](https://a.example)}',
        'p{[b.pdf](/b.pdf)}',
      ].join('\n')
    );
    expect(reasons(result)).toEqual([
      'media-layout removed',
      'embed changed',
      'embed changed',
    ]);
  });

  test('alignment tunes are used, other tunes are listed', () => {
    const { state, notes } = convert(
      block(
        'header',
        { text: '标题', level: 3 },
        { a: { alignment: 'right' } }
      ),
      block('paragraph', { text: '注' }, { footnotes: ['脚注'], anchor: {} })
    );
    expect(state.root.children[0]).toMatchObject({
      tag: 'h3',
      format: 'right',
    });
    expect(notes.map((note) => note.value)).toEqual([
      { tunes: { footnotes: ['脚注'] } },
    ]);
  });
});

describe('your own tools', () => {
  test('known shapes under another name are read as what they are', () => {
    const { state, notes } = convert(
      block('myTitle', { text: '标题', level: 2 }),
      block('steps', { style: 'ordered', items: ['一', '二'] }),
      block('grid', { content: [['甲', '乙']] })
    );
    expect(outline(state)).toBe(
      'h2{标题}\n<number (一)(二)>\ntable{|p{甲}|p{乙}|}'
    );
    expect(notes).toEqual([]);
  });

  test('text and nested documents stay, frames and empty tools are listed', () => {
    const doc = [
      block('banner', {
        inside: { blocks: [block('paragraph', { text: '左' })] },
      }),
      block('questions', {
        items: [{ question: '问', answer: '答' }],
        style: 'x',
      }),
      block('poll', { id: 42 }),
    ];
    const result = convert(...doc);
    expect(outline(result.state)).toBe('p{左}\np{问}\np{答}');
    expect(reasons(result)).toEqual([
      'block-format removed',
      'block-format removed',
      'embed removed',
    ]);
    const own = fromEditorJs(doc, {
      convertEmbed: (name) => (name === 'poll' ? '投票' : null),
    });
    expect(outline(own.state)).toEndWith('p{投票}');
  });

  test('refuses other formats', () => {
    for (const other of ['{"type":"doc"}', '{"ops":[]}', '[{"type":"p"}]'])
      expect(() => fromEditorJs(other)).toThrow('Expected Editor.js data');
    expect(outline(fromEditorJs('{"blocks":[]}').state)).toBe('p{}');
  });
});
