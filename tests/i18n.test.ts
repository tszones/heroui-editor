import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { Editor, EditorMessagesProvider } from 'heroui-editor';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import { MarkdownAlternate } from '../site/components/markdown-alternate.tsx';
import {
  localeBase,
  locales,
  localizePath,
  stripLocale,
} from '../site/i18n/config.ts';
import { SiteI18nProvider } from '../site/i18n/provider.tsx';
import { editorMessagesFor } from '../site/i18n/editor-messages.ts';
import {
  localizedAgentPrompts,
  localizedBlocks,
  localizedExamples,
  localizedRegistryItems,
} from '../site/i18n/localized-catalog.ts';
import { messages } from '../site/i18n/messages/index.ts';
import { agentFiles, siteOrigin } from '../site/lib/agent-content.ts';
import { agentPrompts } from '../site/lib/agent-prompts.ts';
import { blockCatalog } from '../site/lib/block-catalog.ts';
import { docCatalog } from '../site/lib/doc-catalog.ts';
import { proPages } from '../site/lib/doc-catalog-pro.ts';
import { docFile } from '../site/lib/doc-file.ts';
import { createDocSearchIndex } from '../site/lib/doc-search.ts';
import { exampleCatalog } from '../site/lib/example-catalog.ts';
import { assertMessageParity } from '../site/lib/i18n-check.ts';
import {
  browserRoutes,
  discoveryLinks,
  pageMarkdown,
} from '../site/lib/markdown-routes.ts';
import { registryItems } from '../site/lib/registry-catalog.ts';

const root = new URL('../', import.meta.url);

function fences(source: string): string[] {
  return source.match(/^```[^\n]*\n[\s\S]*?^```\s*$/gm) ?? [];
}

function indexPath(locale: 'en' | 'zh-CN', slug: string) {
  return new URL(docFile(locale, slug), root);
}

describe('locale routing', () => {
  test('English keeps unprefixed URLs and every other locale is prefixed', () => {
    expect(localizePath('en', '/')).toBe('/');
    expect(localizePath('en', '/docs/blocks')).toBe('/docs/blocks');
    expect(localizePath('zh-CN', '/')).toBe('/zh-CN');
    expect(localizePath('zh-CN', '/docs/blocks')).toBe('/zh-CN/docs/blocks');
    expect(stripLocale('/zh-CN')).toEqual({ locale: 'zh-CN', path: '/' });
    expect(stripLocale('/zh-CN/docs/blocks')).toEqual({
      locale: 'zh-CN',
      path: '/docs/blocks',
    });
    expect(stripLocale('/pricing')).toEqual({ locale: 'en', path: '/pricing' });
    for (const locale of locales) {
      expect(stripLocale(localizePath(locale, '/blocks')).locale).toBe(locale);
    }
  });

  test('every page route has localized Markdown and a localized browser path', () => {
    expect(pageMarkdown('/docs/blocks')).toBe('/docs/blocks.md');
    expect(pageMarkdown('/zh-CN/docs/blocks')).toBe('/zh-CN/docs/blocks.md');
    expect(pageMarkdown('/zh-CN')).toBe('/zh-CN/index.md');
    expect(pageMarkdown('/zh-CN/docs')).toBe('/zh-CN/docs/introduction.md');
    expect(pageMarkdown('/zh-CN/components')).toBe('/zh-CN/components.md');
    expect(pageMarkdown('/zh-CN/blocks/unknown')).toBeUndefined();
    for (const locale of locales)
      for (const route of [
        '/',
        '/examples',
        '/playground',
        '/pricing',
        '/docs',
      ])
        expect(browserRoutes).toContain(localizePath(locale, route));
  });
});

describe('Markdown alternate link', () => {
  function alternate(locale: (typeof locales)[number], path: string) {
    return renderToStaticMarkup(
      createElement(SiteI18nProvider, {
        locale,
        path,
        children: createElement(Router, {
          base: localeBase(locale),
          ssrPath: localizePath(locale, path),
          children: createElement(MarkdownAlternate),
        }),
      })
    );
  }

  test('Chinese pages point at their Chinese Markdown, like the Link header', () => {
    expect(alternate('zh-CN', '/docs/faq')).toBe(
      '<link rel="alternate" type="text/markdown" href="/zh-CN/docs/faq.md"/>'
    );
    expect(alternate('zh-CN', '/')).toBe(
      '<link rel="alternate" type="text/markdown" href="/zh-CN/index.md"/>'
    );
    expect(discoveryLinks('/zh-CN/docs/faq')).toContain(
      '</zh-CN/docs/faq.md>; rel="alternate"'
    );
  });

  test('English pages keep the unprefixed Markdown link', () => {
    expect(alternate('en', '/docs/faq')).toBe(
      '<link rel="alternate" type="text/markdown" href="/docs/faq.md"/>'
    );
    expect(alternate('en', '/page-without-markdown')).toBe('');
    expect(alternate('zh-CN', '/page-without-markdown')).toBe('');
  });
});

describe('message catalog parity', () => {
  test('English and Chinese catalogs have identical keys and no empty copy', () => {
    expect(() => assertMessageParity()).not.toThrow();
    expect(messages['zh-CN'].docGroups['Getting started']).toBe('入门');
  });

  test('catalog metadata covers every example, block, prompt, registry item and doc', () => {
    for (const entry of exampleCatalog) {
      expect(
        messages.en.exampleMeta[
          entry.id as keyof typeof messages.en.exampleMeta
        ].title.length
      ).toBeGreaterThan(0);
      expect(
        messages['zh-CN'].exampleMeta[
          entry.id as keyof (typeof messages)['zh-CN']['exampleMeta']
        ].title.length
      ).toBeGreaterThan(0);
    }
    for (const entry of blockCatalog) {
      expect(messages.en.blockMeta[entry.id]).toBeDefined();
      expect(messages['zh-CN'].blockMeta[entry.id]).toBeDefined();
    }
    for (const locale of locales) {
      const items = localizedRegistryItems(locale);
      expect(items).toHaveLength(registryItems.length);
      for (const { title, description } of items)
        expect(title && description).toBeTruthy();
    }
    for (const entry of agentPrompts) {
      expect(messages.en.agentPromptsMeta[entry.id]).toBeDefined();
      expect(messages['zh-CN'].agentPromptsMeta[entry.id]).toBeDefined();
    }
    for (const page of docCatalog) {
      expect(messages.en.docMeta[page.slug]).toBeDefined();
      expect(messages['zh-CN'].docMeta[page.slug].title.length).toBeGreaterThan(
        0
      );
    }
    expect(localizedExamples('zh-CN')[0].title).toBe('编辑器');
    expect(localizedBlocks('zh-CN')[0].title).toBe('点击即编辑');
  });

  test('English and Chinese catalogs resolve to translated display copy', () => {
    expect(messages['zh-CN'].header.nav.docs).toBe('文档');
    expect(messages['zh-CN'].theme.modes.dark).toBe('深色');
    expect(messages['zh-CN'].examples.emptyMatch).toContain('{query}');
    expect(messages['zh-CN'].pager.next).toContain('{title}');
  });

  test('footer and sidebar keep Playground and Examples', () => {
    expect(messages.en.header.nav.playground).toBe('Playground');
    expect(messages['zh-CN'].header.nav.playground).toBe('Playground');
    expect(messages.en.footer.playground).toBe('Playground');
    expect(messages['zh-CN'].footer.playground).toBe('Playground');
    expect(messages.en.header.nav.playground).not.toBe('');
    expect(messages['zh-CN'].header.nav.playground).not.toBe('');
    expect(messages.en.footer.examples).toBe('Examples');
    expect(messages['zh-CN'].footer.examples).toBe('示例');
    // "Templates" is the page in the header; the pages under /blocks are layouts.
    expect(messages.en.templates.title).toBe('Layouts');
    expect(messages['zh-CN'].templates.title).toBe('布局');
    expect(messages.en.shell.layouts).toBe('Layouts');
    expect(messages['zh-CN'].shell.layouts).toBe('布局');
    expect(messages.en.header.nav).not.toHaveProperty('blocks');
    expect(messages['zh-CN'].header.nav).not.toHaveProperty('blocks');
    expect(messages.en.shell).not.toHaveProperty('workflowBlocks');
    expect(messages['zh-CN'].shell).not.toHaveProperty('workflowBlocks');
    expect(messages.en.shell).not.toHaveProperty('templatesNote');
    expect(messages['zh-CN'].shell).not.toHaveProperty('templatesNote');
  });
});

test('header links Components, Docs, Templates, Playground and Pricing in each locale', () => {
  for (const locale of locales) {
    expect(Object.keys(messages[locale].header.nav)).toEqual([
      'components',
      'docs',
      'templates',
      'playground',
      'pricing',
      // Shown only while the paid editor is on sale.
      'pro',
    ]);
    expect(messages[locale].header).not.toHaveProperty('moreMenu');
  }
  expect(messages.en.header.nav.pricing).toBe('Pricing');
  expect(messages['zh-CN'].header.nav.pricing).toBe('定价');
});

describe('Chinese documentation', () => {
  test('every English guide has a Chinese translation with identical code fences', () => {
    // docCatalog leaves the paid editor's pages out until it is on sale.
    for (const page of [...docCatalog, ...proPages]) {
      const en = readFileSync(indexPath('en', page.slug), 'utf8');
      const zh = readFileSync(indexPath('zh-CN', page.slug), 'utf8');
      expect(fences(zh)).toEqual(fences(en));
      expect(zh).toMatch(/[\u4e00-\u9fff]/);
      expect(zh).not.toMatch(/TODO|待翻译|PLACEHOLDER/);
    }
  });

  test('Agent prompt copy has one English source and no repeated instructions', () => {
    expect(localizedAgentPrompts('en')).toEqual(
      agentPrompts.map(({ id, title, text }) => ({ id, title, text }))
    );
    const persistEn =
      agentPrompts.find((prompt) => prompt.id === 'persist')?.text ?? '';
    const persistZh =
      localizedAgentPrompts('zh-CN').find((prompt) => prompt.id === 'persist')
        ?.text ?? '';
    expect(
      (persistEn.match(/Use the existing storage layer\./g) ?? []).length
    ).toBe(1);
    expect((persistZh.match(/使用现有存储层。/g) ?? []).length).toBe(1);
    for (const prompt of localizedAgentPrompts('zh-CN'))
      expect(prompt.text).toMatch(/[\u4e00-\u9fff]/);
  });

  test('Chinese headings keep the exact same anchor IDs as English', () => {
    const sources = (locale: 'en' | 'zh-CN') =>
      Object.fromEntries(
        docCatalog.map(({ slug }) => [
          `../docs/${slug}.mdx`,
          readFileSync(indexPath(locale, slug), 'utf8'),
        ])
      );
    const en = createDocSearchIndex(docCatalog, sources('en'));
    const zh = createDocSearchIndex(docCatalog, sources('zh-CN'));
    for (const page of docCatalog) {
      const enIds = en
        .find((item) => item.page.slug === page.slug)
        ?.sections.slice(1)
        .map((section) => section.id);
      const zhIds = zh
        .find((item) => item.page.slug === page.slug)
        ?.sections.slice(1)
        .map((section) => section.id);
      expect(zhIds).toEqual(enIds);
      for (const section of zh
        .find((item) => item.page.slug === page.slug)
        ?.sections.slice(1) ?? []) {
        expect(section.title).toMatch(
          /[\u4e00-\u9fff]|Markdown|Mermaid|API|UI|CSS|HTML|heroui|Lexical|Tiptap|BlockNote/i
        );
      }
    }
  });
});

describe('bilingual static resources', () => {
  const origin = siteOrigin();
  const files = agentFiles(origin);

  test('sitemap lists both languages with mutual hreflang links', () => {
    const sitemap = files.get('/sitemap.xml') ?? '';
    expect(sitemap).toContain(`<loc>${origin}/</loc>`);
    expect(sitemap).toContain(`<loc>${origin}/zh-CN</loc>`);
    expect(sitemap).toContain(`<loc>${origin}/docs/blocks</loc>`);
    expect(sitemap).toContain(`<loc>${origin}/zh-CN/docs/blocks</loc>`);
    expect(sitemap).toMatch(
      new RegExp(
        `<loc>${origin}/zh-CN/docs/blocks<\\/loc><lastmod>\\d{4}-\\d{2}-\\d{2}<\\/lastmod><xhtml:link rel="alternate" hreflang="en" href="${origin}/docs/blocks"/>`
      )
    );
    expect(sitemap).toMatch(
      new RegExp(
        `<loc>${origin}/docs/blocks<\\/loc><lastmod>\\d{4}-\\d{2}-\\d{2}<\\/lastmod><xhtml:link rel="alternate" hreflang="en" href="${origin}/docs/blocks"/><xhtml:link rel="alternate" hreflang="zh-CN" href="${origin}/zh-CN/docs/blocks"/>`
      )
    );
    expect(sitemap).toContain('hreflang="x-default"');
    const urls = [...sitemap.matchAll(/<url>[\s\S]*?<\/url>/g)].map(
      ([url]) => url
    );
    expect(urls.length).toBeGreaterThan(200);
    for (const url of urls)
      expect(url).toMatch(/<lastmod>[0-9]{4}-[0-9]{2}-[0-9]{2}<\/lastmod>/);
  });

  test('localized Markdown, redirects and headers exist for Chinese routes', () => {
    expect(files.has('/zh-CN/index.md')).toBe(true);
    expect(files.get('/zh-CN/docs/blocks.md')).toStartWith('# 块与格式\n');
    expect(files.get('/zh-CN/pricing.md')).toContain('MIT 许可，免费使用');
    expect(files.get('/zh-CN/pricing.md')).not.toContain('Blocks Pro');
    expect(files.get('/_redirects')).toContain(
      '/zh-CN/docs/blocks/ /zh-CN/docs/blocks 301\n'
    );
    expect(files.get('/_headers')).toContain(
      '/zh-CN/docs/:page\n  Link: </zh-CN/docs/:page.md>'
    );
  });
});

describe('site document shell and editor labels', () => {
  test('index.html leaves page tags to Seo and keeps language detection', () => {
    const html = readFileSync(
      new URL('../site/index.html', import.meta.url),
      'utf8'
    );
    expect(html).not.toContain('rel="canonical"');
    expect(html).not.toContain('property="og:');
    expect(html).toContain('heroui-editor-locale');
  });

  test('static 404 includes localized Chinese recovery copy and language detection', () => {
    const html = readFileSync(
      new URL('../site/public/404.html', import.meta.url),
      'utf8'
    );
    expect(html).toContain('data-404-lang="zh-CN"');
    expect(html).toContain('找不到这个页面。');
    expect(html).toContain('href="/zh-CN/docs/introduction"');
    expect(html).toContain("root.lang = zh ? 'zh-CN' : 'en'");
  });

  test('Chinese editor message overrides fill the package groups', () => {
    const override = editorMessagesFor('zh-CN');
    expect(override?.commands?.undo).toBe('撤销');
    expect(override?.blocks?.h2).toBe('标题 2');
    expect(override?.suggestions?.acceptAll).toBe('全部接受');
    expect(override?.comments?.confirmDeleteThread).toContain('讨论');
    expect(editorMessagesFor('en')).toBeUndefined();
  });

  test('outer editor message provider reaches Editor without a messages prop', () => {
    const nested = renderToStaticMarkup(
      createElement(
        EditorMessagesProvider,
        { messages: { commands: { undo: '撤销' } } } as never,
        createElement(Editor)
      )
    );
    expect(nested).toContain('aria-label="撤销"');
    expect(renderToStaticMarkup(createElement(Editor))).toContain(
      'aria-label="Undo"'
    );
  });
});
