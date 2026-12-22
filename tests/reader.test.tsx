import { describe, expect, test } from 'bun:test';
import { join } from 'node:path';
import katex from 'katex';
import { TEXT_TYPE_TO_FORMAT } from 'lexical';
import { isValidElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readerArticleEn } from '../site/reader/article.en.ts';
import { readerArticleZh } from '../site/reader/article.zh.ts';
import {
  code,
  documentOf,
  heading,
  item,
  type Json,
  link,
  list,
  p,
  table,
  text,
} from '../site/reader/json-blocks.ts';
import { readDocumentStats } from '../src/document-stats.ts';
import { defaultEditorMessages } from '../src/editor-messages.tsx';
import { equationOptions } from '../src/equation-options.ts';
import {
  DocumentReader,
  documentExcerpt,
  documentOutline,
  documentStats,
  headingAnchors,
  loadReaderFeatures,
  renderDocumentHtml,
} from '../src/reader.tsx';
import { textFormatBits } from '../src/reader-inline.tsx';
import type { ReaderNode } from '../src/reader-json.ts';
import { renderMath } from '../src/reader-math.ts';
import { readerMessageDefaults } from '../src/reader-messages.ts';
import { renderReader } from '../src/reader-render.tsx';
import { kebab, textStyle } from '../src/reader-style.ts';
import { textStyleProperties } from '../src/text-style-policy.ts';
import { fullEditor } from './reader-editor.ts';

const source = join(import.meta.dir, '../src');
const html = (...blocks: Json[]) => renderDocumentHtml(documentOf(...blocks));
const articles = { zh: readerArticleZh, en: readerArticleEn };

describe('HTML string', () => {
  for (const [name, article] of Object.entries(articles))
    test(`${name} article equals React's own server output`, async () => {
      const options = { embeds: true, ...(await loadReaderFeatures(article)) };
      const expected = renderToStaticMarkup(
        renderReader(article, options, false)
      );
      // React keeps its own spelling of these; HTML ignores the case.
      const normal = expected.replace(
        / (?:referrerPolicy|allowFullScreen|playsInline)=/g,
        (name) => name.toLowerCase()
      );
      expect(renderDocumentHtml(article, options)).toBe(normal);
    });

  // A server gets only a reference to a client component and cannot call it.
  test('never calls a component from a client module', async () => {
    const files = [...new Bun.Glob('reader*.tsx').scanSync(source)];
    const client = new Set<unknown>();
    for (const file of files) {
      const path = join(source, file);
      if ((await Bun.file(path).text()).startsWith("'use client'"))
        for (const value of Object.values(await import(path)))
          client.add(value);
    }
    expect(client.size).toBeGreaterThan(2);
    const called: string[] = [];
    const visit = (node: ReactNode) => {
      if (Array.isArray(node)) node.forEach(visit);
      if (!isValidElement<{ children?: ReactNode }>(node)) return;
      const { type, props } = node;
      if (client.has(type)) called.push(String(type));
      else if (typeof type === 'function')
        visit((type as (value: typeof props) => ReactNode)(props));
      else visit(props.children);
    };
    for (const article of Object.values(articles)) {
      const features = await loadReaderFeatures(article);
      visit(renderReader(article, { embeds: true, ...features }, false));
    }
    expect(called).toEqual([]);
  });

  test('has no buttons that would do nothing', () => {
    expect(renderDocumentHtml(readerArticleZh)).not.toContain('<button');
  });
});

describe('what a document cannot do', () => {
  const urls = [
    'javascript:alert(1)',
    ' java\nscript:alert(1)',
    'JaVaScRiPt:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'vbscript:msgbox(1)',
    'file:///etc/passwd',
  ];
  for (const url of urls)
    test(`${JSON.stringify(url)} is not a link, image or frame`, () => {
      const out = html(
        p(link(url, 'label')),
        { type: 'image', src: url, altText: 'alt', version: 1 },
        { type: 'media-embed', url, version: 1 }
      );
      expect(out).toContain('label');
      expect(out).not.toMatch(/ (?:href|src)=/);
      expect(out).not.toContain('<script');
    });

  test('text, code, alt text and titles stay text', () => {
    const attack = '"><img src=x onerror=alert(1)><script>alert(1)</script>';
    const out = html(
      heading(2, attack),
      p(attack),
      code(attack, attack),
      { type: 'image', src: 'https://a.test/a.png', altText: attack },
      p({ ...link('https://a.test', 'x'), title: attack }),
      { type: attack, text: attack }
    );
    expect(out).not.toContain('<script');
    expect(out.match(/<img /g)).toHaveLength(1);
    expect(out).not.toMatch(/<[^>"]*(?:"[^"]*"[^>"]*)*\sonerror=/);
  });

  test('inline styles cannot add rules, requests or layout', () => {
    const style = (css: string) => html(p(text('x', [], css)));
    expect(style('color: red')).toContain('style="color:red"');
    for (const css of [
      'position: fixed; inset: 0',
      'background-color: url(https://a.test/track)',
      'color: red}body{display:none',
      'color: \\75rl(x)',
      'background-image: url(x)',
    ])
      expect(style(css)).not.toMatch(/style="[^"]*(?:url|fixed|75rl|body)/);
  });

  test('inline styles follow the policy of the editor surface', () => {
    for (const name of textStyleProperties) {
      const value = name === 'line-height' ? '24px' : 'inherit';
      const css = name === 'white-space' ? 'pre-wrap' : value;
      expect(kebab(Object.keys(textStyle(`${name}: ${css}`) ?? {})[0])).toBe(
        name
      );
    }
    for (const css of ['font-size: 9999px', 'letter-spacing: 900px'])
      expect(textStyle(css)).toBeUndefined();
    expect(textStyle('color: red !important')).toEqual({ color: 'red' });
  });

  test('equations cannot carry links or markup', () => {
    for (const latex of [
      '\\href{javascript:alert(1)}{x}',
      '\\htmlClass{evil}{x}',
      '\\includegraphics{https://a.test/a.png}',
      '\\text{<img src=x onerror=alert(1)>}',
    ]) {
      const out = renderToStaticMarkup(<>{renderMath(latex, true)}</>);
      expect(out).not.toMatch(/ (?:href|src)="|class="evil|<img|<mglyph/);
    }
  });
});

describe('damaged input', () => {
  const broken: [string, unknown][] = [
    ['nothing', undefined],
    ['null', null],
    ['a number', 7],
    ['an empty string', ''],
    ['cut off JSON', JSON.stringify(readerArticleZh).slice(0, 900)],
    ['no root', {}],
    ['a root without children', { root: {} }],
    ['children that are not a list', { root: { children: 'x' } }],
    ['nodes that are not nodes', { root: { children: [null, 3, [], {}] } }],
  ];
  for (const [name, input] of broken)
    test(`${name} renders an empty document`, () => {
      expect(renderDocumentHtml(input)).toMatch(/^<div [^>]*><\/div>$/);
      expect(documentOutline(input)).toEqual([]);
      expect(documentExcerpt(input)).toBe('');
      expect(documentStats(input)).toEqual({
        isEmpty: true,
        words: 0,
        characters: 0,
        minutes: 0,
      });
    });

  test('every field of every block may hold the wrong type', async () => {
    const wrong = [null, -1, 1e9, 'x', {}, [], [null], true];
    const features = await loadReaderFeatures(readerArticleZh);
    let checked = 0;
    const visit = (node: ReaderNode) => {
      for (const field of Object.keys(node)) {
        if (field === 'type') continue;
        const saved = node[field];
        for (const value of wrong) {
          node[field] = value;
          const root = { root: { type: 'root', children: [node] } };
          expect(() => renderDocumentHtml(root, features)).not.toThrow();
          expect(() => documentOutline(root)).not.toThrow();
          expect(() => documentExcerpt(root)).not.toThrow();
          expect(() => documentStats(root)).not.toThrow();
          checked++;
        }
        node[field] = saved;
      }
      if (Array.isArray(node.children)) node.children.forEach(visit);
    };
    const { root } = structuredClone(readerArticleZh);
    const kinds = new Set<string>();
    for (const child of root.children) {
      if (kinds.has(child.type)) continue;
      kinds.add(child.type);
      visit({ ...child });
    }
    expect(checked).toBeGreaterThan(1000);
  });

  test('nesting far past any real document keeps its text', () => {
    let node: Json = p('deepest');
    for (let i = 0; i < 5000; i++) node = { type: 'quote', children: [node] };
    expect(html(node)).toContain('deepest');
  });

  test('unknown blocks show their text', () => {
    const out = html(
      { type: 'host-card', children: [p('inside a card')] },
      { type: 'host-note', text: 'a note' },
      p('before ', { type: 'host-mention', text: '@someone' }),
      { type: 'host-widget', id: 4 },
      { type: 'constructor', text: 'not a prototype' }
    );
    for (const shown of ['inside a card', 'a note', '@someone', 'a prototype'])
      expect(out).toContain(shown);
  });
});

describe('host options', () => {
  test('a host can replace any block and keep the original', () => {
    const out = renderToStaticMarkup(
      <DocumentReader
        document={documentOf(
          heading(2, 'Title'),
          p('One', text(' two', ['bold'])),
          { type: 'product', sku: 'A-1' }
        )}
        components={{
          heading: ({ id, original }) => (
            <header data-anchor={id}>{original}</header>
          ),
          paragraph: ({ children }) => <p className="lead">{children}</p>,
          product: ({ node }) => <aside>{String(node.sku)}</aside>,
        }}
      />
    );
    expect(out).toContain('<header data-anchor="title"><h2 id="title"');
    expect(out).toContain('<p class="lead">One<strong');
    expect(out).toContain('<aside>A-1</aside>');
  });

  test('copy, language and direction', () => {
    const out = renderToStaticMarkup(
      <DocumentReader
        document={documentOf(code(null, 'x'))}
        lang="zh-CN"
        dir="rtl"
        className="max-w-prose"
        messages={{ code: { copy: '复制', copyAria: '复制代码' } }}
      />
    );
    expect(out).toMatch(/^<div lang="zh-CN" dir="rtl" class="[^"]*max-w-prose/);
    expect(out).toContain('复制');
  });

  test('images load late, keep their space and hide the page address', () => {
    const out = html({
      type: 'image',
      src: 'https://a.test/a.png',
      altText: 'A',
      width: 1440,
      height: 720,
    });
    for (const part of [
      'width="1440"',
      'height="720"',
      'loading="lazy"',
      'referrerpolicy="no-referrer"',
    ])
      expect(out.toLowerCase()).toContain(part);
  });

  test('suggestions follow `pending`, comments leave no trace', () => {
    const mark = (role: string, value: string): Json => ({
      type: 'heroui-suggestion-mark',
      role,
      scope: 'inline',
      id: 's',
      version: 1,
      children: [text(value)],
    });
    const saved = documentOf(p('a ', mark('insert', 'new')));
    expect(renderDocumentHtml(saved)).toContain('new');
    expect(renderDocumentHtml(saved, { pending: 'baseline' })).not.toContain(
      'new'
    );
  });
});

describe('outline, excerpt and counts', () => {
  test('headings get readable, unique ids that match the page', () => {
    const saved = documentOf(
      heading(1, '先定 行宽！'),
      heading(2, 'Line-height & size'),
      heading(2, 'Line height, size'),
      heading(3, '???'),
      heading(2, ' ')
    );
    const outline = documentOutline(saved, { idPrefix: 'doc-' });
    expect(outline).toEqual([
      { id: 'doc-先定-行宽', level: 1, text: '先定 行宽！' },
      { id: 'doc-line-height-size', level: 2, text: 'Line-height & size' },
      { id: 'doc-line-height-size-2', level: 2, text: 'Line height, size' },
      { id: 'doc-section', level: 3, text: '???' },
    ]);
    const page = renderDocumentHtml(saved, { idPrefix: 'doc-' });
    for (const { id } of outline) expect(page).toContain(` id="${id}"`);
  });

  test('the shared anchor rule keeps positions and never repeats an id', () => {
    const texts = ['A', '', 'a', 'A 2', 'a', '中文'];
    const ids = headingAnchors(texts, 'x-');
    expect(ids).toEqual([
      'x-a',
      undefined,
      'x-a-2',
      'x-a-2-2',
      'x-a-3',
      'x-中文',
    ]);
  });

  test('an excerpt is prose, cut at a word', () => {
    const saved = documentOf(
      heading(1, 'Title'),
      p('One two three four five six'),
      code('ts', 'const skipped = 1'),
      list('bullet', [item('seven')])
    );
    expect(documentExcerpt(saved)).toBe('One two three four five six seven');
    expect(documentExcerpt(saved, { length: 21 })).toBe('One two three four…');
    expect(
      documentExcerpt(documentOf(p('一二三四，五六')), { length: 5 })
    ).toBe('一二三四…');
  });

  for (const [name, article] of Object.entries(articles))
    test(`${name} counts equal the editor's status bar`, () => {
      const state = fullEditor(article).getEditorState();
      const { minutes, ...stats } = documentStats(state.toJSON());
      expect(stats).toEqual(readDocumentStats(state));
      expect(minutes).toBeGreaterThan(1);
    });
});

test('a document is empty by the same rule as in the editor', () => {
  const line = (...children: Json[]) => ({ type: 'paragraph', children });
  const text = (value: string) => ({ type: 'text', text: value });
  const samples: Json[][] = [
    [line()],
    [line(text('  '), { type: 'linebreak' })],
    [line(text('Hello'))],
    [line(), line()],
    [{ type: 'heading', tag: 'h1', children: [] }],
    [{ type: 'horizontalrule' }],
  ];
  for (const children of samples) {
    const state = fullEditor(documentOf(...children)).getEditorState();
    expect(documentStats(state.toJSON()).isEmpty).toBe(
      readDocumentStats(state).isEmpty
    );
  }
});

describe('shared with the editor', () => {
  test('copy equals the editor defaults', () => {
    for (const [group, messages] of Object.entries(readerMessageDefaults)) {
      const source =
        defaultEditorMessages[group as keyof typeof readerMessageDefaults];
      expect(source).toMatchObject(messages);
    }
  });

  test('text format bits equal Lexical', () => {
    expect(TEXT_TYPE_TO_FORMAT).toMatchObject(textFormatBits);
  });

  test('the sample articles are what the editor would save', () => {
    for (const article of Object.values(articles)) {
      const saved = fullEditor(article).getEditorState().toJSON();
      expect(renderDocumentHtml(saved)).toBe(renderDocumentHtml(article));
    }
  });

  test('tables keep headers and merged cells', () => {
    const block = table([['a', 'b']], true) as Json & {
      children: { children: Json[] }[];
    };
    block.children[0].children[0].colSpan = 2;
    expect(html(block)).toMatch(/<th [^>]*scope="col" colspan="2"/i);
  });

  for (const latex of [
    'x',
    '\\frac{a}{b} < c',
    '\\begin{aligned}a&=b\\\\c&=d\\end{aligned}',
    '\\boxed{x}\\pmb{x}',
    '\\fcolorbox{red}{blue}{x}',
    '\\text{中文 "q"}',
    '\\sqrt[3]{x^2_1}\\sum_{i=0}^n\\hat{x}\\overbrace{ab}',
    '\\tag{1} x',
  ])
    test(`math equals KaTeX: ${latex}`, () => {
      const normal = (markup: string) =>
        markup
          .replaceAll(' class ="', ' class="')
          .replaceAll(': ', ':')
          .replace(/<(\w+)([^>]*)\/>/g, '<$1$2></$1>');
      const raw = katex.renderToString(latex, equationOptions(false));
      const ours = renderToStaticMarkup(<>{renderMath(latex, false)}</>);
      expect(normal(ours)).toBe(normal(raw));
    });
});
