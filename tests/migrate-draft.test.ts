import { describe, expect, test } from 'bun:test';
import {
  type DraftBlock,
  type DraftDocument,
  type DraftEntity,
  type DraftOptions,
  fromDraft,
} from '../src/migrate.ts';
import exporter from './fixtures/draft-exporter.json';
import wysiwyg from './fixtures/draft-wysiwyg.json';
import { outline, reload, savedText, words } from './migrate-helpers.ts';

const convert = (
  blocks: DraftBlock[],
  entityMap: DraftDocument['entityMap'] = {},
  options?: DraftOptions
) => fromDraft({ blocks, entityMap }, options);
const line = (text: string, more: DraftBlock = {}): DraftBlock => ({
  type: 'unstyled',
  text,
  ...more,
});
const reasons = (result: ReturnType<typeof fromDraft>) =>
  result.notes.map((note) => note.feature + ' ' + note.result);
const texts = (result: ReturnType<typeof fromDraft>) =>
  JSON.parse(JSON.stringify(result.state.root)).children[0].children;
/** A block that only holds one entity. */
const atomic = (entity: DraftEntity, options?: DraftOptions) =>
  convert(
    [
      line(' ', {
        type: 'atomic',
        entityRanges: [{ offset: 0, length: 1, key: 0 }],
      }),
    ],
    { 0: entity },
    options
  );

describe('published Draft.js documents', () => {
  for (const [name, { doc }] of Object.entries({ exporter, wysiwyg }))
    test(name + ' loads as it was converted, with all its text', () => {
      const { state } = fromDraft(JSON.stringify(doc));
      expect(savedText(reload(state))).toEqual(savedText(state));
      for (const { type, text } of doc.blocks as DraftBlock[])
        if (type !== 'atomic')
          for (const part of (text ?? '').split('\n'))
            expect(words(state)).toContain(part);
    });
});

describe('text', () => {
  test('positions count an emoji as one character', () => {
    const result = convert(
      [
        line('😀 bold 👍🏽 link', {
          inlineStyleRanges: [{ offset: 2, length: 4, style: 'BOLD' }],
          entityRanges: [{ offset: 10, length: 4, key: 0 }],
        }),
      ],
      { 0: { type: 'LINK', data: { url: 'https://example.com' } } }
    );
    expect(texts(result)[1]).toMatchObject({ text: 'bold', format: 1 });
    expect(outline(result.state)).toBe(
      'p{😀 bold 👍🏽 [link](https://example.com)}'
    );
  });

  test('overlapping styles split the text', () => {
    const result = convert([
      line('abcdef', {
        inlineStyleRanges: [
          { offset: 0, length: 4, style: 'BOLD' },
          { offset: 2, length: 4, style: 'Italic' },
          { offset: 3, length: 99, style: 'UNDERLINE' },
        ],
      }),
    ]);
    expect(
      texts(result).map((one: Record<string, unknown>) => [
        one.text,
        one.format,
      ])
    ).toEqual([
      ['ab', 1],
      ['c', 3],
      ['d', 11],
      ['ef', 10],
    ]);
  });
});

describe('named styles', () => {
  test('colors, sizes and fonts of react-draft-wysiwyg', () => {
    const style = (name: string) =>
      texts(
        convert([
          line('x', {
            inlineStyleRanges: [{ offset: 0, length: 1, style: name }],
          }),
        ])
      )[0].style;
    expect(style('color-rgb(226,80,65)')).toBe('color: rgb(226,80,65);');
    expect(style('bgcolor-rgb(26,188,156)')).toBe(
      'color: black; background-color: rgb(26,188,156);'
    );
    expect(style('fontsize-24')).toBe('font-size: 24px;');
    expect(style('fontfamily-Times New Roman')).toBe(
      'font-family: Times New Roman, var(--font-sans, sans-serif);'
    );
    // Pasted text whose list of fonts lost its last quote.
    expect(style('fontfamily-Arial, "Noto Sans", "Noto Emoji')).toBe(
      'font-family: Arial, "Noto Sans", Noto Emoji;'
    );
  });

  test('a customStyleMap explains the names of a project', () => {
    const ranges = [
      { offset: 0, length: 3, style: 'WARN' },
      { offset: 0, length: 3, style: 'SPACED' },
    ];
    const result = convert(
      [line('hot', { inlineStyleRanges: ranges })],
      {},
      {
        customStyleMap: {
          WARN: { color: '#d00', fontWeight: 700, textDecoration: 'underline' },
        },
      }
    );
    expect(texts(result)).toMatchObject([{ format: 9, style: 'color: #d00;' }]);
    expect(result.notes).toMatchObject([
      { feature: 'text-format', value: { style: 'SPACED' }, at: ['blocks[0]'] },
    ]);
  });
});

describe('blocks', () => {
  test('lists nest by depth and start again after other text', () => {
    const result = convert([
      line('one', { type: 'ordered-list-item' }),
      line('inner', { type: 'unordered-list-item', depth: 1 }),
      line('two', { type: 'ordered-list-item' }),
      line('between'),
      line('again', { type: 'ordered-list-item' }),
      line('done', { type: 'checkable-list-item', data: { checked: true } }),
      line('open', { type: 'todo', data: { checked: false } }),
    ]);
    expect(outline(result.state)).toBe(
      '<number (one)(<bullet (inner)>)(two)>\np{between}\n<number (again)>\n<check (x done)(open)>'
    );
    expect(result.notes).toEqual([]);
  });

  test('lines of code and of a quote become one block', () => {
    const code = (text: string, language?: string) =>
      line(text, { type: 'code-block', data: { language } });
    expect(
      outline(
        convert([
          code('a()'),
          code(''),
          code('b()'),
          code('c', 'css'),
          line('one', { type: 'blockquote' }),
          line('two', { type: 'blockquote' }),
          line('end'),
          line('three', { type: 'blockquote' }),
        ]).state
      )
    ).toBe('code{a()//b()}\ncode{c}\nquote{one/two}\np{end}\nquote{three}');
  });

  test('alignment is kept under every name in use', () => {
    const names = ['text-align', 'textAlign', 'textAlignment', 'alignment'];
    const { state, notes } = convert(
      names.map((name) => line('x', { data: { [name]: 'center' } }))
    );
    expect(state.root.children).toMatchObject(
      names.map(() => ({ format: 'center' }))
    );
    expect(notes).toEqual([]);
  });

  test('an unknown block keeps its text and says so', () => {
    const block = line('Hello', { type: 'banner', data: { tone: 'red' } });
    const result = convert([block]);
    expect(outline(result.state)).toBe('p{Hello}');
    expect(result.notes.map(({ value }) => value)).toEqual([
      { type: 'banner' },
      { tone: 'red' },
    ]);
    const own = convert([block], {}, { convertEmbed: (name) => name + '!' });
    expect(outline(own.state)).toBe('p{banner!}');
    expect(own.notes).toEqual([]);
  });

  test('blocks of the tree editor', () => {
    const item = (text: string, children: DraftBlock[] = []) =>
      line(text, { type: 'unordered-list-item', children });
    expect(
      outline(convert([item('', [item('a', [item('b')])]), line('c')]).state)
    ).toBe('<bullet (<bullet (a)(<bullet (b)>)>)>\np{c}');
  });
});

describe('entities', () => {
  test('images keep their address, and their layout is listed', () => {
    const data = { src: 'https://example.com/a.png', alt: 'A', width: 'auto' };
    const plain = atomic({ type: 'IMAGE', data });
    expect(plain.state.root.children).toMatchObject([
      { type: 'image', src: data.src, altText: 'A' },
    ]);
    expect(plain.notes).toEqual([]);
    const placed = atomic({
      type: 'IMAGE',
      data: { ...data, width: 320, alignment: 'left', caption: 'Below' },
    });
    expect(outline(placed.state)).toBe(
      'image{https://example.com/a.png}\np{Below}'
    );
    expect(placed.notes).toMatchObject([
      { feature: 'media-layout', value: { width: 320, alignment: 'left' } },
    ]);
  });

  test('settings on the block itself, as Megadraft saves them', () => {
    const { state } = convert([
      line('', { type: 'atomic', data: { type: 'image', src: '/a.png' } }),
      line('', { type: 'atomic:break' }),
    ]);
    expect(outline(state)).toBe('image{/a.png}\nhorizontalrule{}');
  });

  test('players, formulas, dividers and code', () => {
    expect(
      outline(
        atomic({
          type: 'EMBEDDED_LINK',
          data: { src: 'https://youtu.be/dQw4w9WgXcQ', width: 'auto' },
        }).state
      )
    ).toBe('embed{https://www.youtube.com/watch?v=dQw4w9WgXcQ}');
    expect(
      outline(atomic({ type: 'TOKEN', data: { content: 'e=mc^2' } }).state)
    ).toBe('$e=mc^2$');
    expect(outline(atomic({ type: 'HORIZONTAL_RULE' }).state)).toBe(
      'horizontalrule{}'
    );
    const markdown = '```js\nrun()\n```';
    expect(
      outline(atomic({ type: 'MARKDOWN', data: { markdown } }).state)
    ).toBe('code{run()}');
  });
});

describe('entities in a line', () => {
  test('a mention becomes text, unless the host has something better', () => {
    const block = line('Hi @Ada.', {
      inlineStyleRanges: [{ offset: 3, length: 4, style: 'BOLD' }],
      entityRanges: [{ offset: 3, length: 4, key: 0 }],
    });
    const mention = { type: 'mention', data: { mention: { name: 'Ada' } } };
    const result = convert([block], { 0: mention });
    expect(texts(result)[1]).toMatchObject({ text: '@Ada', format: 1 });
    expect(reasons(result)).toEqual(['embed changed']);
    const own = convert(
      [block],
      { 0: mention },
      { convertEmbed: () => 'Ada Lovelace' }
    );
    expect(outline(own.state)).toBe('p{Hi Ada Lovelace.}');
    expect(texts(own)[1]).toMatchObject({ format: 1 });
  });

  test('the list form of entityMap that X saves', () => {
    const { state, notes } = convert(
      [
        line('See docs', { entityRanges: [{ offset: 4, length: 4, key: 7 }] }),
        line(' ', {
          type: 'atomic',
          entityRanges: [{ offset: 0, length: 1, key: 9 }],
        }),
      ],
      [
        { key: '7', value: { type: 'LINK', data: { url: 'https://a.dev' } } },
        { key: '9', value: { type: 'TWEET', data: { tweetId: '20' } } },
      ]
    );
    expect(outline(state)).toBe(
      'p{See [docs](https://a.dev)}\nembed{https://x.com/i/web/status/20}'
    );
    expect(notes).toEqual([]);
  });

  test('unsafe addresses do not get through', () => {
    const result = convert(
      [
        line('click', { entityRanges: [{ offset: 0, length: 5, key: 0 }] }),
        line(' ', {
          type: 'atomic',
          entityRanges: [{ offset: 0, length: 1, key: 1 }],
        }),
      ],
      {
        0: { type: 'LINK', data: { url: 'javascript:alert(1)' } },
        1: { type: 'IMAGE', data: { src: 'file:///C:/a.png' } },
      }
    );
    expect(outline(result.state)).toBe('p{click}');
    expect(reasons(result)).toEqual(['link removed', 'image removed']);
  });

  test('a block nobody knows is listed with all its data', () => {
    const { state, notes } = atomic({ type: 'POLL', data: { id: 42 } });
    expect(outline(state)).toBe('p{}');
    expect(notes).toMatchObject([
      { feature: 'embed', result: 'removed', value: { POLL: { id: 42 } } },
    ]);
  });
});

describe('HTML of draftjs-to-html', () => {
  test('gives the same document as the JSON', () => {
    const html = `<h2 style="text-align:center;">Title</h2>
<p>Red <span style="color: rgb(226,80,65);font-size: 24px;font-family: Arial, "Noto Sans", "Emoji;"><strong>bold</strong></span> &amp; <a href="https://a.dev" target="_blank">link</a>&nbsp;</p>
<ul>
<li>one</li>
<ul>
<li>inner</li>
</ul>
<li>two</li>
</ul>
<p>Hi <a href="undefined" class="wysiwyg-mention" data-mention data-value="Ada">@Ada</a> <a href="#new" class="wysiwyg-hashtag">#new</a></p>
<div style="text-align:left;"><img src="https://a.dev/a.png" alt="undefined" style="height: auto;width: 320px"/></div>
<iframe width="auto" height="auto" src="https://www.youtube.com/embed/dQw4w9WgXcQ" frameBorder="0"></iframe>
<p></p>
<blockquote>said</blockquote>
<pre>a()<br>  b()</pre>`;
    const { state, notes } = fromDraft(html);
    expect(outline(state)).toBe(
      [
        'h2{Title}',
        'p{Red bold & [link](https://a.dev) }',
        '<bullet (one)(<bullet (inner)>)(two)>',
        'p{Hi @Ada #new}',
        'image{https://a.dev/a.png}',
        'embed{https://www.youtube.com/watch?v=dQw4w9WgXcQ}',
        'p{}',
        'quote{said}',
        'code{a()/  b()}',
      ].join('\n')
    );
    expect(state.root.children[0]).toMatchObject({ format: 'center' });
    expect(JSON.stringify(state)).toContain(
      'color: rgb(226,80,65); font-size: 24px; font-family: Arial'
    );
    expect(notes.map(({ value }) => value)).toEqual([
      { MENTION: { value: 'Ada' } },
      { width: '320px', alignment: 'left' },
    ]);
  });

  test('other tools put paragraphs into quotes and items', () => {
    expect(
      outline(
        fromDraft(
          '<blockquote><p>a</p><p>b</p></blockquote><ol><li><p>c</p></li></ol><div><p>d</p></div>e<script>x</script>'
        ).state
      )
    ).toBe('quote{a/b}\n<number (c)>\np{d}\np{e}');
    expect(outline(fromDraft('').state)).toBe('p{}');
  });
});

test('something else is refused with a clear message', () => {
  for (const input of ['{"ops":[]}', '[]', '{"blocks":"x"}'])
    expect(() => fromDraft(input)).toThrow('convertToRaw');
});
