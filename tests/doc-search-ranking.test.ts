import { expect, test } from 'bun:test';
import {
  createDocSearchIndex,
  type DocSearchEntry,
  searchDocs,
} from '../site/lib/doc-search.ts';

type Page = {
  slug: string;
  title: string;
  description: string;
  keywords?: string;
};

function entry(
  slug: string,
  fields: Partial<Page> = {},
  text = ''
): DocSearchEntry<Page> {
  return {
    page: { slug, title: 'Guide', description: '', ...fields },
    sections: [{ title: '', id: '', aliases: '', text }],
  };
}

test.each([
  ['title', { title: '侧边面板编辑器' }],
  ['description', { description: '打开侧边面板编辑文档。' }],
  ['keywords', { keywords: 'drawer 侧边面板' }],
])('%s matches exclude incidental prose mentions', (_field, metadata) => {
  const index = [
    entry('incidental', {}, 'A guide that also mentions 侧边面板。'),
    entry('focused', metadata),
  ];
  expect(searchDocs(index, '侧边面板').map(({ slug }) => slug)).toEqual([
    'focused',
  ]);
});

test('section headings and aliases are explicit matches and keep deep links', () => {
  const index = [entry('incidental', {}, 'Try undo, redo and comments.')];
  index.push({
    page: { slug: 'focused', title: 'Guide', description: '' },
    sections: [
      {
        title: 'History',
        id: 'history',
        aliases: 'undo redo 撤销 重做',
        text: '',
      },
    ],
  });
  for (const query of ['history', 'undo', '撤销']) {
    expect(searchDocs(index, query).map(({ href }) => href)).toEqual([
      '/docs/focused#history',
    ]);
  }
});

test('falls back to prose when there is no explicit match, without dropping pages', () => {
  const index = [
    entry('first', {}, 'Fresh text across lines.'),
    entry('second', {}, 'More fresh text across lines.'),
    entry('unrelated'),
  ];
  expect(
    searchDocs(index, 'fresh text across lines').map(({ slug }) => slug)
  ).toEqual(['first', 'second']);
  expect(searchDocs(index, '').map(({ slug }) => slug)).toEqual([
    'first',
    'second',
    'unrelated',
  ]);
});

test('short Latin tokens cannot match inside words, but feature prefixes still work', () => {
  const index = [
    entry('plain', { title: 'Plain email Mermaid' }),
    entry('ai', { title: 'AI suggestions' }),
    entry('tables', { title: 'Tables' }),
    entry('installation', { title: 'Installation' }),
    entry('details', {}, 'Details about email and Mermaid.'),
  ];
  expect(searchDocs(index, 'ai').map(({ slug }) => slug)).toEqual(['ai']);
  expect(searchDocs(index, 'stall')).toEqual([]);
  expect(searchDocs(index, 'table')[0]?.slug).toBe('tables');
  expect(searchDocs(index, 'install')[0]?.slug).toBe('installation');
});

test('escapes literal regex syntax and preserves hyphenated and Chinese phrases', () => {
  const index = [
    entry('direction', { keywords: 'right-to-left' }),
    entry('literal', { title: 'A+B (C++) [D]' }),
    entry('chinese', { title: '在侧边面板中编辑' }),
  ];
  for (const [query, slug] of [
    ['right-to-left', 'direction'],
    ['a+b', 'literal'],
    ['(c++)', 'literal'],
    ['[d]', 'literal'],
    ['侧边面板', 'chinese'],
  ]) {
    expect(searchDocs(index, query)[0]?.slug).toBe(slug);
  }
});

test('indexes new prose as a fallback without requiring catalog aliases', () => {
  const index = createDocSearchIndex(
    [{ slug: 'new', title: 'New guide', description: '' }],
    {
      '../docs/new.mdx': '## Details\n\nA newly documented feature.',
    }
  );
  expect(searchDocs(index, 'newly documented')[0]?.href).toBe(
    '/docs/new#details'
  );
});
