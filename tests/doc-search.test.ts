import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { docCatalog } from '../site/lib/doc-catalog.ts';
import { docFile } from '../site/lib/doc-file.ts';
import { createDocSearchIndex, searchDocs } from '../site/lib/doc-search.ts';
import { navigateToDocSearchResult } from '../site/lib/search-navigation.ts';

const sources = Object.fromEntries(
  docCatalog.map(({ slug }) => [
    `../docs/${slug}.mdx`,
    readFileSync(new URL(`../${docFile('en', slug)}`, import.meta.url), 'utf8'),
  ])
);
const index = createDocSearchIndex(docCatalog, sources);

describe('documentation search', () => {
  test.each([
    ['mermaid', '/docs/blocks#mermaid-diagrams', 'Mermaid diagrams'],
    ['undo', '/docs/keyboard-shortcuts#undo', 'Undo'],
    ['Find and replace', '/docs/toolbar#find-and-replace', 'Find and replace'],
    ['mention', '/docs/editor#writing-tools', 'Writing tools'],
    ['embed', '/docs/blocks#media-previews', 'Media previews'],
    [
      'bubble menu',
      '/docs/floating-toolbar#format-a-selection',
      'Format a selection',
    ],
    [
      'floating toolbar',
      '/docs/floating-toolbar#format-a-selection',
      'Format a selection',
    ],
  ])('%s prioritizes its feature guide and section', (query, href, sectionTitle) => {
    expect(searchDocs(index, query)[0]).toMatchObject({ href, sectionTitle });
  });

  test('keeps installation and table queries, returning each page once', () => {
    expect(searchDocs(index, 'installation')[0].href).toBe(
      '/docs/installation'
    );
    const tables = searchDocs(index, 'table');
    for (const slug of ['blocks', 'toolbar', 'commands']) {
      expect(tables.some((page) => page.slug === slug)).toBe(true);
    }
    expect(tables.length).toBe(new Set(tables.map((page) => page.slug)).size);
  });

  test.each([
    'draft.js',
    'Draft.js',
    'react-draft-wysiwyg',
  ])('%s finds the guide for its documents and the page on what comes next', (query) => {
    const found = searchDocs(index, query).map(({ slug }) => slug);
    expect(found[0]).toBe('migrate-draft');
    if (/draft\.js/i.test(query))
      expect(found).toContain('draft-js-alternatives');
  });

  test('finds the page that tells heroui-editor apart from heroui-lexical-editor', () => {
    expect(searchDocs(index, 'heroui-lexical-editor')[0]).toMatchObject({
      slug: 'heroui-editor-vs-heroui-lexical-editor',
      href: '/docs/heroui-editor-vs-heroui-lexical-editor',
    });
    expect(searchDocs(index, 'dan6erbond').map(({ slug }) => slug)).toContain(
      'heroui-editor-vs-heroui-lexical-editor'
    );
  });

  test.each([
    ['tiptap alternatives', 'tiptap-alternatives'],
    ['blocknote alternatives', 'blocknote-alternatives'],
    ['quill alternatives', 'quill-alternatives'],
    ['tinymce alternatives', 'tinymce-alternatives'],
    ['ckeditor alternatives', 'ckeditor-alternatives'],
    ['froala alternatives', 'froala-alternatives'],
    ['editor.js alternatives', 'editorjs-alternatives'],
    ['slate alternatives', 'slate-alternatives'],
    ['prosemirror alternatives', 'prosemirror-alternatives'],
    ['lexical alternatives', 'lexical-alternatives'],
    ['plate alternatives', 'plate-alternatives'],
    ['wangeditor alternatives', 'wangeditor-alternatives'],
    ['umo editor alternatives', 'umo-editor-alternatives'],
    ['vditor alternatives', 'vditor-alternatives'],
  ] as const)('%s finds the alternatives guide first', (query, slug) => {
    expect(searchDocs(index, query)[0].slug).toBe(slug);
  });

  test('keeps migration and comparison pages alongside the alternatives pages', () => {
    const tiptap = searchDocs(index, 'tiptap').map(({ slug }) => slug);
    expect(tiptap[0]).toBe('migrate-tiptap');
    expect(tiptap).toContain('tiptap-alternatives');
    const blocknote = searchDocs(index, 'blocknote').map(({ slug }) => slug);
    expect(blocknote[0]).toBe('migrate-blocknote');
    expect(blocknote).toContain('blocknote-alternatives');
    const quill = searchDocs(index, 'quill').map(({ slug }) => slug);
    expect(quill[0]).toBe('migrate-quill');
    expect(quill).toContain('quill-alternatives');
    const editorjs = searchDocs(index, 'editor.js').map(({ slug }) => slug);
    expect(editorjs[0]).toBe('migrate-editorjs');
    expect(editorjs).toContain('editorjs-alternatives');
    const slate = searchDocs(index, 'slate').map(({ slug }) => slug);
    expect(slate[0]).toBe('migrate-slate');
    expect(slate).toContain('slate-alternatives');
    const prosemirror = searchDocs(index, 'prosemirror').map(({ slug }) => slug);
    expect(prosemirror[0]).toBe('migrate-prosemirror');
    expect(prosemirror).toContain('prosemirror-alternatives');
    expect(prosemirror).toContain('migrate-tiptap');
    const lexical = searchDocs(index, 'lexical').map(({ slug }) => slug);
    expect(lexical[0]).toBe('heroui-editor-vs-heroui-lexical-editor');
    expect(lexical).toContain('migrate-lexical');
    expect(lexical).toContain('lexical-alternatives');
    const plate = searchDocs(index, 'plate').map(({ slug }) => slug);
    expect(plate[0]).toBe('migrate-slate');
    expect(plate).toContain('plate-alternatives');
  });

  test('keeps wangEditor, Umo Editor and Vditor migration pages alongside alternatives', () => {
    const wangeditor = searchDocs(index, 'wangeditor').map(({ slug }) => slug);
    expect(wangeditor[0]).toBe('migrate-wangeditor');
    expect(wangeditor).toContain('wangeditor-alternatives');
    const umo = searchDocs(index, 'umo editor').map(({ slug }) => slug);
    expect(umo[0]).toBe('migrate-umo');
    expect(umo).toContain('umo-editor-alternatives');
    const vditor = searchDocs(index, 'vditor').map(({ slug }) => slug);
    expect(vditor[0]).toBe('migrate-vditor');
    expect(vditor).toContain('vditor-alternatives');
  });

  test('finds the HTML migration guide for TinyMCE, CKEditor and Froala HTML', () => {
    for (const query of [
      'migrating from tinymce',
      'from tinymce',
      'import the html',
    ])
      expect(searchDocs(index, query)[0]?.slug).toBe('migrate-html');
  });

  test('finds the Next.js and Vite integration guides', () => {
    expect(
      searchDocs(index, 'next.js rich text editor')[0]?.slug
    ).toBe('nextjs-rich-text-editor');
    expect(
      searchDocs(index, 'vite rich text editor')[0]?.slug
    ).toBe('vite-rich-text-editor');
  });

  test('finds the Remix, React Router and Astro integration guides', () => {
    expect(searchDocs(index, 'remix rich text editor')[0]?.slug).toBe(
      'remix-rich-text-editor'
    );
    expect(searchDocs(index, 'react router rich text editor')[0]?.slug).toBe(
      'remix-rich-text-editor'
    );
    expect(searchDocs(index, 'astro rich text editor')[0]?.slug).toBe(
      'astro-rich-text-editor'
    );
    expect(
      searchDocs(index, 'client:only')[0]?.href
    ).toBe('/docs/astro-rich-text-editor#directives');
  });

  test('finds the SvelteKit and Nuxt integration guides', () => {
    expect(searchDocs(index, 'sveltekit rich text editor')[0]?.slug).toBe(
      'sveltekit-rich-text-editor'
    );
    expect(searchDocs(index, 'nuxt rich text editor')[0]?.slug).toBe(
      'nuxt-rich-text-editor'
    );
    expect(searchDocs(index, 'onMount')[0]?.href).toBe(
      '/docs/sveltekit-rich-text-editor#mount'
    );
    expect(searchDocs(index, 'vue component')[0]?.href).toBe(
      '/docs/nuxt-rich-text-editor#mount'
    );
  });

  test('finds the React and Tailwind CSS integration guides', () => {
    expect(searchDocs(index, 'react rich text editor')[0]?.slug).toBe(
      'react-rich-text-editor'
    );
    expect(searchDocs(index, 'tailwind css rich text editor')[0]?.slug).toBe(
      'tailwind-rich-text-editor'
    );
    expect(searchDocs(index, 'admin form')[0]?.href).toBe(
      '/docs/react-rich-text-editor#scenarios'
    );
    expect(searchDocs(index, 'content scanning')[0]?.href).toBe(
      '/docs/tailwind-rich-text-editor#source'
    );
  });

  test('finds the Vue 3 and Angular integration guides', () => {
    expect(searchDocs(index, 'vue rich text editor')[0]?.slug).toBe(
      'vue-rich-text-editor'
    );
    expect(searchDocs(index, 'angular rich text editor')[0]?.slug).toBe(
      'angular-rich-text-editor'
    );
    expect(searchDocs(index, 'onMounted')[0]?.href).toBe(
      '/docs/vue-rich-text-editor#mount'
    );
    expect(searchDocs(index, 'ngAfterViewInit')[0]?.href).toBe(
      '/docs/angular-rich-text-editor#mount'
    );
  });

  test('finds the vanilla JavaScript and Electron integration guides', () => {
    expect(searchDocs(index, 'vanilla js rich text editor')[0]?.slug).toBe(
      'vanilla-js-rich-text-editor'
    );
    expect(searchDocs(index, 'electron rich text editor')[0]?.slug).toBe(
      'electron-rich-text-editor'
    );
    expect(searchDocs(index, 'unmountEditor')[0]?.href).toBe(
      '/docs/vanilla-js-rich-text-editor#mount'
    );
    expect(searchDocs(index, 'contextBridge')[0]?.href).toBe(
      '/docs/electron-rich-text-editor#preload'
    );
  });

  test('finds the Notion-like block editor guide', () => {
    expect(searchDocs(index, 'notion-like block editor')[0]?.slug).toBe(
      'build-a-notion-like-editor'
    );
    expect(searchDocs(index, 'custom blocks')[0]?.href).toBe(
      '/docs/build-a-notion-like-editor#extensions'
    );
  });

  test('finds the localization guide and its sections', () => {
    expect(searchDocs(index, 'localization')[0]?.slug).toBe('localization');
    expect(searchDocs(index, 'change a few labels')[0]?.href).toBe(
      '/docs/localization#partial-overrides'
    );
    expect(searchDocs(index, 'load a language on demand')[0]?.href).toBe(
      '/docs/localization#lazy-load'
    );
  });

  test('finds the FAQ and its answers', () => {
    expect(searchDocs(index, 'frequently asked questions')[0]?.slug).toBe(
      'faq'
    );
    expect(searchDocs(index, 'is heroui-editor free')[0]?.href).toBe(
      '/docs/faq#is-it-free'
    );
    expect(searchDocs(index, 'what versions do i need')[0]?.href).toBe(
      '/docs/faq#stack'
    );
    expect(searchDocs(index, 'migrate from another editor')[0]?.href).toBe(
      '/docs/faq#migrate-from-other-editors'
    );
  });

  test('finds the accessibility page and its sections', () => {
    expect(searchDocs(index, 'accessibility')[0]?.slug).toBe('accessibility');
    expect(searchDocs(index, 'polite live region')[0]?.href).toBe(
      '/docs/accessibility#screen-readers'
    );
    expect(searchDocs(index, 'theme and contrast')[0]?.href).toBe(
      '/docs/accessibility#theme-and-contrast'
    );
  });

  test('normalizes case and whitespace, and preserves catalog order when cleared', () => {
    expect(searchDocs(index, '  FIND   AND\nreplace  ')).toEqual(
      searchDocs(index, 'Find and replace')
    );
    expect(searchDocs(index, '   ').map(({ slug }) => slug)).toEqual(
      docCatalog.map(({ slug }) => slug)
    );
    expect(searchDocs(index, 'no-such-feature-23851')).toEqual([]);
  });
});

describe('documentation source indexing', () => {
  test('indexes prose as well as headings, including future documentation edits', () => {
    const pages = [
      { slug: 'guide', title: 'Guide', description: 'An example' },
    ];
    const entries = createDocSearchIndex(pages, {
      '../docs/guide.mdx':
        '## New feature\n\nSearchable **fresh text** across\nlines.\n\n### More details\n\nAdditional prose.',
    });
    expect(searchDocs(entries, 'fresh text across lines')[0].href).toBe(
      '/docs/guide#new-feature'
    );
    expect(searchDocs(entries, 'more details')[0].href).toBe(
      '/docs/guide#more-details'
    );
    expect(searchDocs(entries, 'fresh text across lines')[0].sectionTitle).toBe(
      'New feature'
    );
  });

  test('keeps rendered heading IDs unique and ignores headings inside code fences', () => {
    const entries = createDocSearchIndex(
      [{ slug: 'guide', title: 'Guide', description: '' }],
      {
        '../docs/guide.mdx':
          '## Links, images and `code`\nFirst.\n\n```md\n## Fake heading\n```\n\n## Links, images and `code`\nSecond occurrence.',
      }
    );
    expect(searchDocs(entries, 'fake heading')[0].href).toBe(
      '/docs/guide#links-images-and-code'
    );
    expect(searchDocs(entries, 'second occurrence')[0].href).toBe(
      '/docs/guide#links-images-and-code-1'
    );
  });

  test('fails visibly when a catalog page has no indexed source', () => {
    expect(() => createDocSearchIndex(docCatalog, {})).toThrow(
      'Missing search source'
    );
  });
});

test('opening a result navigates first, then scrolls to its rendered section', () => {
  const originalFrame = globalThis.requestAnimationFrame;
  const originalDocumentDescriptor = Object.getOwnPropertyDescriptor(
    globalThis,
    'document'
  );
  const actions: string[] = [];
  const frames: FrameRequestCallback[] = [];
  globalThis.requestAnimationFrame = (callback) => frames.push(callback);
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: {
      getElementById: (id: string) => ({
        scrollIntoView: () => actions.push(`scroll:${id}`),
      }),
    },
  });
  try {
    const href = searchDocs(index, 'mermaid')[0].href;
    navigateToDocSearchResult(href, (url) => actions.push(`navigate:${url}`));
    expect(actions).toEqual(['navigate:/docs/blocks#mermaid-diagrams']);
    frames[0](0);
    expect(actions[1]).toBe('scroll:mermaid-diagrams');
    navigateToDocSearchResult('/docs/installation', (url) =>
      actions.push(`navigate:${url}`)
    );
    expect(frames).toHaveLength(1);
    expect(actions.at(-1)).toBe('navigate:/docs/installation');
  } finally {
    globalThis.requestAnimationFrame = originalFrame;
    if (originalDocumentDescriptor) {
      Object.defineProperty(globalThis, 'document', originalDocumentDescriptor);
    } else {
      Reflect.deleteProperty(globalThis, 'document');
    }
  }
});
