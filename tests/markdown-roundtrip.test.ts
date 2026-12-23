import { describe, expect, test } from 'bun:test';
import { createConverter } from './support/headless-editor.ts';
import {
  type DocumentNode,
  randomDocument,
  shrinkDocument,
} from './support/random-document.ts';

const DOCUMENTS = 1500;

const text = (value: string, format = 0): DocumentNode => ({
  type: 'text',
  text: value,
  format,
  style: '',
  mode: 'normal',
  detail: 0,
  version: 1,
});
const lineBreak: DocumentNode = { type: 'linebreak', version: 1 };
const block = (
  type: string,
  children: DocumentNode[],
  rest: Record<string, unknown> = {}
): DocumentNode => ({
  type,
  children,
  direction: null,
  format: '',
  indent: 0,
  version: 1,
  ...rest,
});
const paragraph = (...children: DocumentNode[]) =>
  block('paragraph', children, { textFormat: 0, textStyle: '' });
const listItem = (...children: DocumentNode[]) =>
  block('list', [block('listitem', children, { value: 1 })], {
    listType: 'bullet',
    start: 1,
    tag: 'ul',
  });
const link = (...children: DocumentNode[]) =>
  block('link', children, {
    url: '/docs/a_b',
    rel: null,
    target: null,
    title: null,
  });
const documentOf = (...children: DocumentNode[]) => ({
  root: block('root', children),
});

const convert = createConverter();

/** Found by the random documents below, then made as small as possible. */
const found: [string, DocumentNode[], string][] = [
  ['bullet at a paragraph start', [paragraph(text('- o'))], '\\- o'],
  ['number at a paragraph start', [paragraph(text('1. x'))], '1\\. x'],
  ['heading mark at a paragraph start', [paragraph(text('## a'))], '\\## a'],
  ['quote mark at a paragraph start', [paragraph(text('> a'))], '\\> a'],
  [
    'quote mark after a line break',
    [paragraph(text('a'), lineBreak, text('> 2'))],
    'a\n\\> 2',
  ],
  [
    'bullet after a line break in a list item',
    [listItem(text('x'), lineBreak, text('- l'))],
    '- x\n\\- l',
  ],
  ['literal equals signs', [paragraph(text('==a=='))], '=&#61;a=&#61;'],
  [
    'literal equals signs beside a mark',
    [paragraph(text('t=='), text('b', 1))],
    't=&#61;**b**',
  ],
  ['highlighted equals signs', [paragraph(text('a==b', 128))], '==a=&#61;b=='],
  ['an escaped formula', [paragraph(text('\\(x\\)'))], '\\\\(x\\\\)'],
  [
    'backslash before a line break',
    [paragraph(text('a \\'), lineBreak, text('b'))],
    'a &#92;  \nb',
  ],
  [
    'inline code ending in a backslash before a line break',
    [paragraph(text('a\\', 16), lineBreak, text('b'))],
    '`a\\`  \nb',
  ],
  [
    'inline code with two backticks at a line start',
    [paragraph(text('a``b', 16), text(' tail')), paragraph(text('next'))],
    '``` a``b ``` tail\n\nnext',
  ],
  [
    'exclamation mark before a link',
    [paragraph(text('!'), link(text('a')))],
    '\\![a](/docs/a_b)',
  ],
];

describe('Markdown round trip', () => {
  for (const [name, children, markdown] of found)
    test(`keeps ${name}`, () => {
      const result = convert(documentOf(...children));
      expect(result.after).toBe(result.before);
      expect(result.markdown).toBe(markdown);
      expect(result.again).toBe(markdown);
    });

  test('keeps parentheses in an image address', () => {
    const source = '![Chart](https://example.com/a_(1).png)';
    expect(convert.markdown(source)).toBe(source);
  });

  test('still reads a code block written on one line', () => {
    expect(convert.markdown('```code```')).toBe('```\ncode\n```');
  });

  test(`keeps ${DOCUMENTS} random documents`, () => {
    const changes = (document: { root: DocumentNode }) => {
      const result = convert(document);
      return result.after !== result.before || result.again !== result.markdown;
    };
    for (let seed = 0; seed < DOCUMENTS; seed++) {
      const document = randomDocument(seed);
      if (!changes(document)) continue;
      const smallest = convert(shrinkDocument(document, changes));
      throw new Error(
        `Seed ${seed} changed.\n\nBefore:\n${smallest.before}\n\nMarkdown:\n${smallest.markdown}\n\nAfter:\n${smallest.after}`
      );
    }
  }, 60_000);
});

describe('Markdown formulas', () => {
  test('reads a formula only where its delimiters are not escaped', () => {
    const formulas = (source: string) =>
      convert.read(source).match(/equation/g)?.length ?? 0;
    expect(formulas('a \\(x\\) b')).toBe(1);
    expect(formulas('\\(\\frac{1}{2}\\) and \\(y\\)')).toBe(2);
    expect(formulas('$$x^2$$')).toBe(1);
    // An escaped backslash, then a formula.
    expect(formulas('\\\\\\(x\\)')).toBe(1);
    for (const source of [
      '\\\\(x\\\\)',
      'a \\\\(x\\\\) b',
      '**\\\\(x\\\\)**',
      '\\$$x$$',
      '`\\(x\\)`',
      '`$$x$$`',
      '`$x$`',
      '```\n\\(x\\)\n$$y$$\n$z$\n```',
      'costs $5 or $6',
    ]) {
      expect(formulas(source)).toBe(0);
      expect(convert.markdown(source)).toBe(source);
    }
  });
});

describe('Markdown quotes that hold blocks', () => {
  const quote = (...children: DocumentNode[]) =>
    block('quote', children, { shadowRoot: true });
  const image: DocumentNode = {
    type: 'image',
    version: 1,
    src: 'https://example.com/a.png',
    altText: 'A',
  };
  const heading = block('heading', [text('Title')], { tag: 'h2' });
  const code = block('code', [text('x\n\ny')], { language: 'js' });
  const divider: DocumentNode = { type: 'horizontalrule', version: 1 };
  const all: [string, DocumentNode[], string][] = [
    [
      'two paragraphs',
      [paragraph(text('a')), paragraph(text('b'))],
      '> a\n>\n> b',
    ],
    ['a picture', [image], '> ![A](https://example.com/a.png)'],
    [
      'a heading and a list',
      [heading, listItem(text('b'))],
      '> ## Title\n>\n> - b',
    ],
    [
      'code',
      [paragraph(text('a')), code],
      '> a\n>\n> ```js\n> x\n>\n> y\n> ```',
    ],
    ['a divider', [divider], '> ---'],
    [
      'a quote',
      [paragraph(text('a')), quote(image)],
      '> a\n>\n> > ![A](https://example.com/a.png)',
    ],
  ];
  for (const [name, children, markdown] of all)
    test(`keeps ${name}`, () => {
      const result = convert(
        documentOf(
          paragraph(text('x')),
          quote(...children),
          paragraph(text('y'))
        )
      );
      expect(result.markdown).toContain(markdown);
      expect(result.after).toBe(result.before);
    });

  test('keeps a divider in a table cell, and a dash cell as text', () => {
    const source = '| a | <br>--- |\n| --- | --- |\n| --- | x<br>---<br>y |';
    const read = convert.read(source);
    expect(read.match(/hr/g)).toHaveLength(2);
    expect(read).toContain('---');
    expect(convert.markdown(source)).toContain('x<br>---<br>y');
  });

  test('tables keep the alignment of their columns', () => {
    const source =
      '| a | b | c | d |\n| :-- | --: | :-: | --- |\n| 1 | **2** |  | 4<br>5 |';
    expect(convert.markdown(source)).toBe(source);
  });

  test('leaves quoted lines of text as they were', () => {
    expect(convert.read('> a\n> b')).toBe('quote: a⏎b');
    expect(convert.read('> \\- a')).toBe('quote: - a');
  });

  test('reads thousands of quote marks without nesting them', () => {
    expect(convert.read(`${'>'.repeat(20_000)} a`)).toContain('a');
    expect(convert.read(`${'> '.repeat(20_000)}a`)).toContain('a');
  });
});
