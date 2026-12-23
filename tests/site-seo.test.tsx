import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { version } from '../package.json';
import { StageText } from '../site/components/styles/stage-text.tsx';
import { embedArticle } from '../site/examples/use-reader-article.ts';
import { searchTitles } from '../site/i18n/messages/en/search-titles.ts';
import { templateStyles } from '../site/i18n/messages/en/templates.ts';
import { structuredData } from '../site/i18n/structured-data.ts';
import { readerArticleEn } from '../site/reader/article.en.ts';

test('sample document headings sit below the page heading', () => {
  const html = renderToStaticMarkup(
    <StageText document={{ heading: 'Sample title', body: ['Words'] }} />
  );
  expect(html).toContain('<h2');
  expect(html).not.toContain('<h1');
});

test('an embedded reader article keeps its h1 until it is embedded', () => {
  expect(JSON.stringify(readerArticleEn)).toContain('"tag":"h1"');
  const embedded = JSON.stringify(embedArticle(readerArticleEn));
  expect(embedded).toContain('"tag":"h2"');
  expect(embedded).not.toContain('"tag":"h1"');
});

test('the homepage structured data names the source and free app', () => {
  const page = structuredData({
    title: 'HeroUI Editor',
    description: 'A React block editor',
    locale: 'en',
    path: '/',
    type: 'website',
  });
  const graph = page['@graph'] as Record<string, unknown>[];
  const source = graph.find((node) => node['@type'] === 'SoftwareSourceCode');
  const app = graph.find((node) => node['@type'] === 'SoftwareApplication');
  expect(source?.sameAs).toEqual([
    'https://github.com/tszones/heroui-editor',
    'https://www.npmjs.com/package/heroui-editor',
  ]);
  expect(app).toMatchObject({
    applicationCategory: 'DeveloperApplication',
    operatingSystem: 'Web browser',
    softwareVersion: version,
  });
  expect(app?.offers).toMatchObject({
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
  });
});

test('the three core pages keep search titles within 60 characters', () => {
  const docs = `${searchTitles.docs.compare.title} | HeroUI`;
  const tests = `${searchTitles.docs['how-we-test'].title} | HeroUI`;
  expect(docs.length).toBeLessThanOrEqual(60);
  expect(tests.length).toBeLessThanOrEqual(60);
  expect(templateStyles.metaTitle.length).toBeLessThanOrEqual(60);
});
