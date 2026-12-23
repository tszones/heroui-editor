import { describe, expect, test } from 'bun:test';
import { fileURLToPath } from 'node:url';
import mdx from '@mdx-js/rollup';
import { build, normalizePath, type Plugin } from 'vite';
import { locales } from '../site/i18n/config.ts';
import type { LocaleData } from '../site/i18n/locale-data.ts';
import type { Messages } from '../site/i18n/messages/index.ts';
import { docCatalog } from '../site/lib/doc-catalog.ts';
import { docFile } from '../site/lib/doc-file.ts';
import type { DocPage } from '../site/lib/doc-pages.ts';
import { type DocSearchEntry, searchDocs } from '../site/lib/doc-search.ts';
import { searchPlugin } from '../site/lib/search-plugin.ts';

const siteRoot = fileURLToPath(new URL('../site/', import.meta.url));
const entry = normalizePath(
  fileURLToPath(new URL('../site/lib/search-index.ts', import.meta.url))
);
const virtualId = 'virtual:editor-doc-search';
const resolvedId = '\0' + virtualId;

const localeData = normalizePath(
  fileURLToPath(new URL('../site/i18n/locale-data.ts', import.meta.url))
);
const zhMessages = normalizePath(
  fileURLToPath(
    new URL('../site/i18n/messages/zh-CN/index.ts', import.meta.url)
  )
);

// Keep the real client index entry; isolate only the unrelated page presentation.
const pagePresentation: Plugin = {
  name: 'test-doc-page-presentation',
  enforce: 'pre',
  transform(code, id) {
    if (normalizePath(id) !== entry) return;
    // The browser entry loads Chinese before rendering. The isolated bundle
    // has no entry loader, so expose the registry to fill it the same way.
    return `${code}
export { registerLocale } from ${JSON.stringify(localeData)};
export { zhCN } from ${JSON.stringify(zhMessages)};
`;
  },
  resolveId(source, importer) {
    if (source === './doc-pages.ts' && importer === entry)
      return '\0test-doc-pages';
  },
  load(id) {
    if (id === '\0test-doc-pages')
      return `export const docPages = ${JSON.stringify(docCatalog)}.map(page => ({
        ...page, icon: () => null, content: () => null
      }));`;
  },
};

async function builtSearchIndex() {
  const result = await build({
    configFile: false,
    root: siteRoot,
    publicDir: false,
    logLevel: 'silent',
    plugins: [pagePresentation, searchPlugin(), { enforce: 'pre', ...mdx() }],
    build: {
      write: false,
      minify: false,
      lib: { entry, formats: ['es'] },
    },
  });
  const bundle = Array.isArray(result) ? result[0] : result;
  if (!bundle || !('output' in bundle))
    throw new Error('Expected a production search bundle');
  const chunk = bundle.output.find((output) => output.type === 'chunk');
  if (!chunk || chunk.type !== 'chunk')
    throw new Error('Missing search bundle');
  // MDX component loading must never supply the text consumed by the indexer.
  expect(
    Object.keys(chunk.modules).filter((id) => /\.mdx(?:\?|$)/.test(id))
  ).toEqual([]);
  const module = await import(
    `data:text/javascript;base64,${Buffer.from(chunk.code).toString('base64')}`
  );
  const built = module as unknown as {
    docSearchIndex: DocSearchEntry<DocPage>[];
    siteSearchIndexFor: (locale: 'en' | 'zh-CN') => DocSearchEntry<DocPage>[];
    registerLocale: (locale: 'zh-CN', data: LocaleData) => void;
    zhCN: Messages;
  };
  built.registerLocale('zh-CN', {
    messages: built.zhCN,
    editorMessages: undefined,
  });
  return built;
}

describe('production documentation search', () => {
  test('initializes under the MDX plugin and finds feature sections', async () => {
    const built = await builtSearchIndex();
    const index = built.docSearchIndex;
    expect(index.map(({ page }) => page.slug)).toEqual(
      docCatalog.map(({ slug }) => slug)
    );
    for (const { page, sections } of index) {
      expect(typeof page.icon).toBe('function');
      expect(
        sections.every((section) => typeof section.text === 'string')
      ).toBe(true);
    }
    for (const [query, href] of [
      ['mermaid', '/docs/blocks#mermaid-diagrams'],
      ['undo', '/docs/keyboard-shortcuts#undo'],
      ['Find and replace', '/docs/toolbar#find-and-replace'],
      ['mention', '/docs/editor#writing-tools'],
      ['embed', '/docs/blocks#media-previews'],
      ['installation', '/docs/installation'],
      ['localization', '/docs/localization'],
      ['frequently asked questions', '/docs/faq'],
      ['accessibility', '/docs/accessibility'],
    ]) {
      expect(searchDocs(index, query)[0]?.href).toBe(href);
    }
    const tables = searchDocs(index, 'table');
    for (const slug of ['blocks', 'toolbar', 'commands']) {
      expect(tables.some((page) => page.slug === slug)).toBe(true);
    }
    expect(new Set(tables.map(({ slug }) => slug)).size).toBe(tables.length);

    const examples = searchDocs(
      built.siteSearchIndexFor('en'),
      'right-to-left'
    );
    expect(examples[0]).toMatchObject({
      href: '/examples/right-to-left',
      title: 'Right-to-left writing',
    });
    expect(
      searchDocs(built.siteSearchIndexFor('en'), 'sheet').some(
        (hit) => hit.href === '/blocks/sheet-editor'
      )
    ).toBe(true);
    const zh = built.siteSearchIndexFor('zh-CN');
    expect(searchDocs(zh, '侧边面板').map(({ href }) => href)).toEqual([
      '/blocks/sheet-editor',
    ]);
    const comments = searchDocs(zh, '评论').map(({ href }) => href);
    // The paid editor's manual is found too, while that is on sale.
    expect(comments.filter((href) => !href.includes('/pro-'))).toEqual([
      '/docs/comments',
      '/docs/review-a-document',
      '/docs/store-comments',
      '/examples/comments',
      '/components#commentPanels',
      '/docs/react-rich-text-editor#scenarios',
      '/docs/source-registry#link-find-outline-and-comment-panels',
    '/docs/faq#comments-and-suggestions',
      '/docs/build-a-notion-like-editor#extensions',
      '/docs/draft-js-alternatives#free-comments-and-suggested-changes',
      '/docs/tiptap-alternatives#free-comments-and-suggested-changes',
      '/docs/blocknote-alternatives#does-blocknote-have-comments',
      '/docs/quill-alternatives#free-comments-and-suggested-changes',
      '/docs/tinymce-alternatives#free-comments-and-suggested-changes',
      '/docs/ckeditor-alternatives#free-comments-and-suggested-changes',
      '/docs/froala-alternatives#free-comments-and-suggested-changes',
      '/docs/editorjs-alternatives#free-comments-and-suggested-changes',
      '/docs/slate-alternatives#free-comments-and-suggested-changes',
      '/docs/prosemirror-alternatives#free-comments-and-suggested-changes',
      '/docs/lexical-alternatives#free-comments-and-suggested-changes',
      '/docs/plate-alternatives#free-comments-and-suggested-changes',
      '/docs/wangeditor-alternatives#free-comments-and-suggested-changes',
      '/docs/umo-editor-alternatives#free-comments-and-suggested-changes',
      '/docs/vditor-alternatives#free-comments-and-suggested-changes',
      '/templates#comments',
      '/docs/heroui-editor-vs-heroui-lexical-editor',
      '/docs/api-review',
    ]);
    // A guide comes before the reference, unless the name is typed in full.
    const en = built.siteSearchIndexFor('en');
    expect(searchDocs(en, 'undo')[0].href).toBe(
      '/docs/keyboard-shortcuts#undo'
    );
    expect(searchDocs(en, 'setLink')[0].href).toBe('/docs/api-text#setlink');
    expect(searchDocs(zh, 'LinkPanel')[0].href).toBe(
      '/docs/api-text#linkpanel'
    );
    // About 3 seconds; the limit only has to catch a build that never ends.
  }, 120_000);
});

function hook<T>(value: T | { handler: T }): T {
  return typeof value === 'object' && value !== null && 'handler' in value
    ? value.handler
    : value;
}

test('watches every indexed source and leaves unrelated modules alone', async () => {
  const plugin = searchPlugin();
  type LooseHook = (
    this: { addWatchFile: (file: string) => void },
    value: string
  ) => unknown;
  const rawResolve: unknown = hook(plugin.resolveId);
  const rawLoad: unknown = hook(plugin.load);
  const resolve = rawResolve as LooseHook;
  const load = rawLoad as LooseHook;
  if (!resolve || !load) throw new Error('Missing search plugin hooks');
  const files: string[] = [];
  const context = { addWatchFile: (file: string) => files.push(file) };
  expect(await resolve.call(context, virtualId)).toBe(resolvedId);
  expect(await resolve.call(context, '/other-module.ts')).toBeUndefined();
  expect(await load.call(context, '/other-module.ts')).toBeUndefined();
  const source = await load.call(context, resolvedId);
  expect(typeof source).toBe('string');
  expect(new Set(files)).toEqual(
    new Set(
      locales.flatMap((locale) =>
        docCatalog.map(({ slug }) =>
          fileURLToPath(new URL(`../${docFile(locale, slug)}`, import.meta.url))
        )
      )
    )
  );
});

test('invalidates the virtual index when documentation changes', () => {
  const rawUpdate: unknown = hook(searchPlugin().handleHotUpdate);
  const update = rawUpdate as (context: unknown) => unknown;
  if (!update) throw new Error('Missing search update hook');
  const indexModule = { id: resolvedId };
  const docModule = { id: 'rendered-doc' };
  const invalidated: unknown[] = [];
  const moduleGraph = {
    getModuleById: (id: string) =>
      id === resolvedId ? indexModule : undefined,
    invalidateModule: (module: unknown) => invalidated.push(module),
  };
  const context = {
    file: fileURLToPath(
      new URL('../site/docs/zh-CN/blocks.mdx', import.meta.url)
    ),
    modules: [docModule],
    server: { moduleGraph },
  };
  expect(update(context)).toEqual([docModule, indexModule]);
  expect(invalidated).toEqual([indexModule]);
  expect(update({ ...context, file: '/unrelated.ts' })).toBeUndefined();
  expect(invalidated).toHaveLength(1);
});
