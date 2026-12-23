import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { type ComponentType, createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { type Locale, localizePath } from '../site/i18n/config.ts';
import { messages } from '../site/i18n/messages/index.ts';
import { structuredData } from '../site/i18n/structured-data.ts';
import { docCatalog } from '../site/lib/doc-catalog.ts';
import { docFile } from '../site/lib/doc-file.ts';
import {
  faqEntries,
  faqEntriesFromSource,
} from '../site/lib/faq-data.ts';
import { pageProblems, plainText } from '../site/lib/page-check.ts';
import { PUBLIC_SITE_ORIGIN } from '../site/lib/site-origin.ts';

type Node = Record<string, unknown>;

function graphOf(data: Record<string, unknown>): Node[] {
  expect(data['@context']).toBe('https://schema.org');
  const graph = data['@graph'];
  expect(Array.isArray(graph)).toBe(true);
  return graph as Node[];
}

function typeOf(graph: Node[], type: string): Node | undefined {
  return graph.find((node) => node['@type'] === type);
}

function uniqueTypes(graph: Node[]): string[] {
  const types = graph
    .map((node) => node['@type'])
    .filter((type): type is string => typeof type === 'string');
  expect(new Set(types).size).toBe(types.length);
  return types;
}

describe('docs BreadcrumbList', () => {
  for (const locale of ['en', 'zh-CN'] as const) {
    test(`every docs page has Home → Docs → Page in ${locale}`, () => {
      const labels = locale === 'en' ? ['Home', 'Docs'] : ['首页', '文档'];
      const docsUrl =
        PUBLIC_SITE_ORIGIN + localizePath(locale, '/docs/introduction');
      const homeUrl = PUBLIC_SITE_ORIGIN + localizePath(locale, '/');
      for (const page of docCatalog) {
        const data = structuredData({
          title: `${page.title} | HeroUI Editor`,
          description: page.description,
          locale,
          path: `/docs/${page.slug}`,
          type: 'article',
        });
        expect(JSON.parse(JSON.stringify(data))).toEqual(data);
        const graph = graphOf(data);
        uniqueTypes(graph);
        const article = typeOf(graph, 'TechArticle');
        const url = PUBLIC_SITE_ORIGIN + localizePath(locale, `/docs/${page.slug}`);
        expect(article).toMatchObject({
          '@type': 'TechArticle',
          url,
          inLanguage: locale,
          mainEntityOfPage: url,
        });
        const breadcrumbs = graph.filter(
          (node) => node['@type'] === 'BreadcrumbList'
        );
        expect(breadcrumbs).toHaveLength(1);
        const items = breadcrumbs[0]?.itemListElement as Node[];
        expect(items).toHaveLength(3);
        expect(items.map((item) => item.position)).toEqual([1, 2, 3]);
        expect(items.map((item) => item.name)).toEqual([
          labels[0],
          labels[1],
          messages[locale].docMeta[page.slug as keyof (typeof messages)['en']['docMeta']]
            .title,
        ]);
        expect(items.map((item) => item.item)).toEqual([homeUrl, docsUrl, url]);
        for (const item of items) {
          expect(String(item.item)).toStartWith(PUBLIC_SITE_ORIGIN + '/');
          expect(item['@type']).toBe('ListItem');
        }
        if (page.slug === 'faq') expect(typeOf(graph, 'FAQPage')).toBeDefined();
        else expect(typeOf(graph, 'FAQPage')).toBeUndefined();
      }
    });
  }

  test('non-docs pages keep their page node without breadcrumb or FAQ schema', () => {
    const data = structuredData({
      title: 'Pricing | HeroUI Editor',
      description: 'pricing',
      locale: 'en',
      path: '/pricing',
      type: 'website',
    });
    const graph = graphOf(data);
    expect(uniqueTypes(graph)).toEqual(['WebPage']);
    expect(graph).toHaveLength(1);
  });
});

describe('FAQPage structured data', () => {
  for (const locale of ['en', 'zh-CN'] as const) {
    test(`${locale} FAQPage carries every visible question and its answer`, () => {
      const data = structuredData({
        title: 'FAQ | HeroUI Editor',
        description: 'Answers',
        locale,
        path: '/docs/faq',
        type: 'article',
      });
      expect(JSON.parse(JSON.stringify(data))).toEqual(data);
      const graph = graphOf(data);
      const types = uniqueTypes(graph);
      expect(types).toEqual(['TechArticle', 'BreadcrumbList', 'FAQPage']);
      const faq = typeOf(graph, 'FAQPage');
      const entities = faq?.mainEntity as Node[];
      const source = readFileSync(
        new URL(`../${docFile(locale, 'faq')}`, import.meta.url),
        'utf8'
      );
      expect(entities).toHaveLength(
        source.match(/^###\s+/gm)?.length ?? 0
      );
      expect(entities).toHaveLength(20);
      const seen = new Set<string>();
      for (const entity of entities) {
        expect(entity['@type']).toBe('Question');
        const question = String(entity.name);
        const answer = entity.acceptedAnswer as Node;
        expect(answer['@type']).toBe('Answer');
        const text = String(answer.text);
        expect(question.trim().length).toBeGreaterThan(0);
        expect(text.trim().length).toBeGreaterThan(0);
        expect(seen.has(question)).toBe(false);
        seen.add(question);
        expect(question).not.toContain('{#');
        expect(question).not.toMatch(/\]\(/);
        expect(text).not.toContain('{#');
        expect(text).not.toMatch(/\]\(/);
        expect(text).not.toContain('`');
        expect(text).not.toMatch(/\s{2,}/);
        if (locale === 'zh-CN') expect(question).toMatch(/[\u4e00-\u9fff]/);
      }
      expect(entities).toEqual(
        faqEntries(locale).map(({ question, answer }) => ({
          '@type': 'Question',
          name: question,
          acceptedAnswer: { '@type': 'Answer', text: answer },
        }))
      );
    });
  }

  test('FAQ parsing keeps code spans and removes Markdown around visible copy', () => {
    const entries = faqEntriesFromSource(`# FAQ

Intro text.

## Group \\{#group}

### First question? \\{#first}

Yes. Use \`# \`, \`- \` and \`**bold**\` with [a link](/docs/example).

### Second *question*? \\{#second}

A line
wrapped with **bold** and a [label](/docs/other).
`);
    expect(entries).toEqual([
      {
        question: 'First question?',
        answer:
          'Yes. Use # , - and **bold** with a link.',
      },
      {
        question: 'Second question?',
        answer: 'A line wrapped with bold and a label.',
      },
    ]);
  });

  test('rendered FAQ text matches FAQPage questions and answers in both locales', async () => {
    const vite = await createServer({
      configFile: fileURLToPath(new URL('../vite.config.ts', import.meta.url)),
      server: { middlewareMode: true },
      optimizeDeps: { noDiscovery: true },
      appType: 'custom',
      logLevel: 'error',
    });
    try {
      const visible = (html: string) =>
        plainText(html.replace(/<[^>]*>/g, ''))
          .replace(/\s+/g, ' ')
          .trim();
      for (const locale of ['en', 'zh-CN'] as Locale[]) {
        const module = (await vite.ssrLoadModule(
          locale === 'en' ? '/docs/faq.mdx' : '/docs/zh-CN/faq.mdx'
        )) as { default: ComponentType<Record<string, unknown>> };
        const html = renderToStaticMarkup(
          createElement(module.default, {})
        );
        const rendered: { question: string; answer: string }[] = [];
        let current: { question: string; paragraphs: string[] } | undefined;
        const blocks = /<(h2|h3|p)\b[^>]*>([\s\S]*?)<\/\1>/g;
        for (const [, tag, content = ''] of html.matchAll(blocks)) {
          if (tag === 'h3') {
            current = { question: visible(content), paragraphs: [] };
            rendered.push({ question: current.question, answer: '' });
          } else if (tag === 'p' && current) {
            current.paragraphs.push(visible(content));
            const last = rendered[rendered.length - 1];
            if (last) last.answer = current.paragraphs.join('\n\n');
          } else if (tag === 'h2') {
            current = undefined;
          }
        }
        const data = structuredData({
          title: 'FAQ | HeroUI Editor',
          description: 'Answers',
          locale,
          path: '/docs/faq',
          type: 'article',
        });
        const faq = typeOf(graphOf(data), 'FAQPage');
        const entities = faq?.mainEntity as Node[];
        expect(
          entities.map((entity) => ({
            question: entity.name,
            answer: (entity.acceptedAnswer as Node).text,
          }))
        ).toEqual(rendered);
      }
    } finally {
      await vite.close();
    }
  }, 120_000);
});

describe('JSON-LD page checks', () => {
  const shell = (script: string) =>
    `<html lang="en"><head><title>A</title><meta name="description" content="About A"><meta property="og:title" content="A"><meta property="og:description" content="About A"><meta name="twitter:card" content="summary"><meta property="og:image" content="${PUBLIC_SITE_ORIGIN}/share/home-en.png"><link rel="canonical" href="${PUBLIC_SITE_ORIGIN}/a"><link rel="alternate" hreflang="en" href="${PUBLIC_SITE_ORIGIN}/a"><link rel="alternate" hreflang="zh-CN" href="${PUBLIC_SITE_ORIGIN}/zh-CN/a"><link rel="alternate" hreflang="x-default" href="${PUBLIC_SITE_ORIGIN}/a">${script}</head><h1>A</h1></html>`;

  test('every JSON-LD script must parse and no @type may repeat', () => {
    const valid = `<script type="application/ld+json">${JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [{ '@type': 'WebPage' }],
    })}</script>`;
    const duplicate = `<script type="application/ld+json">${JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [{ '@type': 'WebPage' }, { '@type': 'WebPage' }],
    })}</script>`;
    const broken = '<script type="application/ld+json">{"@type":</script>';
    expect(
      pageProblems([{ locale: 'en', path: '/a', html: shell(valid) }], () => true)
    ).toEqual([]);
    expect(
      pageProblems(
        [{ locale: 'en', path: '/a', html: shell(duplicate) }],
        () => true
      )
    ).toEqual(['/a: duplicate WebPage structured data']);
    expect(
      pageProblems([{ locale: 'en', path: '/a', html: shell(broken) }], () => true)
    ).toEqual(['/a: structured data is not valid JSON']);
  });
});
