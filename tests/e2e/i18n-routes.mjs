import { exampleCatalog } from '../../site/lib/example-catalog.ts';
import { assert, trackErrors } from './support.mjs';

const DOC_SLUGS = [
  'introduction',
  'installation',
  'quick-start',
  'source-registry',
  'ai-tools',
  'blocks',
  'content-state',
  'uploads',
  'markdown',
  'theming',
  'extensions',
  'editor',
  'toolbar',
  'slash-menu',
  'floating-toolbar',
  'status-bar',
  'ai-diff',
  'comments',
  'commands',
  'keyboard-shortcuts',
  'roadmap',
];

export const localeCases = [
  {
    locale: 'en',
    prefix: '',
    lang: 'en',
    heading: 'Introduction',
    docsLabel: 'Documentation',
  },
  {
    locale: 'zh-CN',
    prefix: '/zh-CN',
    lang: 'zh-CN',
    heading: '简介',
    docsLabel: '文档',
  },
];

export async function waitForHeading(page, selector) {
  await page.locator(selector).first().waitFor({ timeout: 15000 });
  await page.waitForTimeout(120);
}

async function readMeta(page) {
  return page.evaluate(() => ({
    lang: document.documentElement.lang,
    title: document.title,
    description:
      document
        .querySelector('meta[name="description"]')
        ?.getAttribute('content') ?? '',
    canonical:
      document.querySelector('link[rel="canonical"]')?.getAttribute('href') ??
      '',
    alternateEn:
      document
        .querySelector('link[rel="alternate"][hreflang="en"]')
        ?.getAttribute('href') ?? '',
    alternateZh:
      document
        .querySelector('link[rel="alternate"][hreflang="zh-CN"]')
        ?.getAttribute('href') ?? '',
    alternateDefault:
      document
        .querySelector('link[rel="alternate"][hreflang="x-default"]')
        ?.getAttribute('href') ?? '',
    // The home page lists the site first, next to its source code.
    jsonLd: [
      JSON.parse(
        document.querySelector('script[type="application/ld+json"]')
          ?.textContent ?? '{}'
      ),
    ].flatMap((data) => data['@graph'] ?? data)[0],
    robots:
      document.querySelector('meta[name="robots"]')?.getAttribute('content') ??
      '',
    overflow: document.documentElement.scrollWidth - window.innerWidth,
  }));
}

async function checkSeo(page, expected) {
  const meta = await readMeta(page);
  assert(
    meta.lang === expected.lang,
    `${expected.path} html lang: ${meta.lang}`
  );
  assert(meta.title.length > 0, `${expected.path} has a title`);
  assert(
    meta.robots.includes('noindex') === Boolean(expected.hidden),
    `${expected.path} robots: ${meta.robots}`
  );
  // A page kept only for old links has no address for search engines.
  if (expected.hidden) return meta;
  assert(meta.description.length > 0, `${expected.path} has a description`);
  assert(
    meta.canonical.endsWith(expected.path),
    `${expected.path} canonical: ${meta.canonical}`
  );
  assert(
    meta.alternateEn.startsWith('http') &&
      meta.alternateEn.includes(expected.enPath),
    `${expected.path} en alternate: ${meta.alternateEn}`
  );
  assert(
    meta.alternateZh.includes('/zh-CN'),
    `${expected.path} zh alternate: ${meta.alternateZh}`
  );
  assert(
    meta.alternateDefault.includes(expected.enPath),
    `${expected.path} x-default`
  );
  const { inLanguage } = meta.jsonLd;
  assert(
    inLanguage === expected.lang,
    `${expected.path} JSON-LD inLanguage: ${inLanguage}`
  );
  assert(
    meta.overflow <= 1,
    `${expected.path} horizontal overflow ${meta.overflow}`
  );
  return meta;
}

async function verifyLanding(page, baseUrl, item) {
  const prefix = item.prefix;
  await page.goto(baseUrl + (prefix || '/'), { waitUntil: 'domcontentloaded' });
  await waitForHeading(page, 'h1');
  const meta = await checkSeo(page, {
    lang: item.lang,
    path: prefix || '/',
    enPath: '/',
  });
  const text = await page.locator('main').innerText();
  if (item.locale === 'zh-CN') {
    assert(text.includes('阅读安装指南'), 'zh landing copy');
    assert(!text.includes('install guide'), 'zh landing has no English');
  } else {
    assert(text.includes('Read the install guide'), 'en landing copy');
  }
  assert(meta.jsonLd['@type'] === 'WebSite', 'landing JSON-LD is WebSite');
}

async function verifyDocsPages(page, baseUrl, item) {
  const prefix = item.prefix;
  for (const slug of DOC_SLUGS) {
    const path = `${prefix}/docs/${slug}`;
    await page.goto(baseUrl + path, { waitUntil: 'domcontentloaded' });
    await waitForHeading(page, '.docs-article > section h1');
    const meta = await checkSeo(page, {
      lang: item.lang,
      path,
      enPath: `/docs/${slug}`,
    });
    assert(meta.jsonLd['@type'] === 'TechArticle', `${path} JSON-LD article`);
    const heading = await page
      .locator('.docs-article > section h1')
      .first()
      .innerText();
    assert(heading.length > 0, `${path} heading`);
    if (item.locale === 'zh-CN') {
      assert(
        /[\u4e00-\u9fff]/.test(heading) || heading === 'Markdown',
        `${path} localized heading: ${heading}`
      );
      const body = await page.locator('.docs-article').innerText();
      assert(!/\{#[\w-]+\}/.test(body), `${path} leaks explicit id marker`);
    }
    const nav = await page.locator('.docs-sidebar').innerText();
    assert(nav.includes(item.docsLabel), `${path} localized docs nav`);
  }
}

async function verifyExamples(page, baseUrl, item) {
  const index = `${item.prefix}/examples`;
  const path = `${index}/basic-editor`;
  await page.goto(`${baseUrl}${index}`, { waitUntil: 'domcontentloaded' });
  await waitForHeading(page, '.docs-article > section h1');
  await checkSeo(page, { lang: item.lang, path: index, enPath: '/examples' });
  const cards = page.locator('.docs-article a[href*="/examples/"]');
  assert(
    (await cards.count()) === exampleCatalog.length,
    `${index} lists every example`
  );
  await cards.and(page.locator(`[href="${path}"]`)).click();
  await page.waitForURL((url) => url.pathname === path);
  await page.locator('.docs-example-card').waitFor();
  await checkSeo(page, {
    lang: item.lang,
    path,
    enPath: '/examples/basic-editor',
  });
  assert(
    (await page.locator('.docs-shell').count()) === 1 &&
      (await page.locator('.examples-page').count()) === 0,
    `${path} uses DocsShell instead of the gallery`
  );
  const heading = await page.locator('.docs-article > section h1').innerText();
  assert(
    heading === (item.locale === 'zh-CN' ? '编辑器' : 'Editor'),
    `${path} title: ${heading}`
  );
  const sidebar = page.locator('.docs-sidebar');
  assert(
    (await sidebar
      .locator('nav[data-section="examples"] a[href*="/examples/"]')
      .count()) === exampleCatalog.length,
    `${path} examples sidebar lists every example`
  );
  assert(
    (await sidebar
      .locator(
        'nav[data-section="examples"] a[href$="/examples/basic-editor"][aria-current="page"]'
      )
      .count()) === 1 &&
      (await sidebar.locator('.docs-templates-links').count()) === 0,
    `${path} examples sidebar marks the current example and hides docs`
  );
  assert(
    (await page.locator('.docs-example-card').count()) === 1 &&
      (await page.locator('.docs-toc').count()) === 0 &&
      (await page.locator('.docs-toc-bar').count()) === 0,
    `${path} renders one example without an empty TOC`
  );
}

async function verifyBlocks(page, baseUrl, item) {
  const article = '.docs-article > section h1';
  const indexPath = `${item.prefix}/blocks`;
  await page.goto(baseUrl + indexPath, { waitUntil: 'domcontentloaded' });
  await waitForHeading(page, article);
  await checkSeo(page, {
    lang: item.lang,
    path: indexPath,
    enPath: '/blocks',
    hidden: true,
  });
  assert(
    (await page.locator(article).innerText()) ===
      (item.locale === 'zh-CN' ? '布局' : 'Layouts'),
    `${indexPath} title`
  );
  assert(
    (await page.locator('.template-card').count()) === 2,
    `${indexPath} lists the free templates`
  );
  assert(
    (await page.locator('.docs-browse-links a[href$="/blocks"]').count()) === 0,
    `${indexPath} Browse has no duplicate Blocks link`
  );
  for (const [slug, expectedTitle] of [
    ['click-to-edit', item.locale === 'zh-CN' ? '点击即编辑' : 'Click to edit'],
    ['flashcards', item.locale === 'zh-CN' ? '闪卡编辑器' : 'Flashcard editor'],
  ]) {
    const path = `${item.prefix}/blocks/${slug}`;
    await page.goto(baseUrl + path, { waitUntil: 'domcontentloaded' });
    await waitForHeading(page, '.docs-article > section h1');
    await checkSeo(page, {
      lang: item.lang,
      path,
      enPath: `/blocks/${slug}`,
      hidden: slug === 'flashcards',
    });
    assert(
      (await page.locator('.docs-article > section h1').innerText()) ===
        expectedTitle,
      `${path} title`
    );
  }
}

async function verifyPricing(page, baseUrl, item) {
  const path = `${item.prefix}/pricing`;
  await page.goto(baseUrl + path, { waitUntil: 'domcontentloaded' });
  await waitForHeading(page, 'h1');
  await checkSeo(page, { lang: item.lang, path, enPath: '/pricing' });
  const text = await page.locator('.pricing-page').innerText();
  if (item.locale === 'zh-CN') {
    assert(
      text.includes('免费，开源') && !text.includes('Blocks Pro'),
      'zh pricing'
    );
  } else {
    assert(
      text.includes('free and open source') && !text.includes('Blocks Pro'),
      'en pricing'
    );
  }
}

async function verifyNotFound(page, baseUrl, item) {
  const path = `${item.prefix}/missing-page-404`;
  await page.goto(baseUrl + path, { waitUntil: 'domcontentloaded' });
  // The static page holds both languages and shows one.
  await waitForHeading(page, 'h1:visible');
  await checkSeo(page, {
    lang: item.lang,
    path,
    enPath: '/missing-page-404',
    hidden: true,
  });
  const heading = await page.locator('h1:visible').first().innerText();
  assert(
    heading ===
      (item.locale === 'zh-CN'
        ? '找不到这个页面。'
        : 'This page could not be found.'),
    `${path} heading: ${heading}`
  );
}

async function verifyAliases(page, baseUrl) {
  for (const [route, expected] of [
    ['/zh-CN/docs', '/zh-CN/docs/introduction'],
  ]) {
    await page.goto(baseUrl + route, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(300);
    assert(
      new URL(page.url()).pathname === expected,
      `${route} alias -> ${page.url()}`
    );
  }
}

async function verifyMajorRoutes(page, baseUrl) {
  const errors = trackErrors(page, /missing-page-404/);
  for (const item of localeCases) {
    await verifyLanding(page, baseUrl, item);
    await verifyDocsPages(page, baseUrl, item);
    const blocksPath = `${item.prefix}/docs/blocks`;
    await page.goto(baseUrl + blocksPath, { waitUntil: 'domcontentloaded' });
    await waitForHeading(page, '.docs-article > section h1');
    await page.locator('#tables').waitFor();
    assert(
      (await page.locator('#tables').count()) === 1,
      `${blocksPath} keeps #tables`
    );
    assert(
      (await page.locator('#mermaid-diagrams').count()) === 1,
      `${blocksPath} keeps #mermaid-diagrams`
    );
    await verifyExamples(page, baseUrl, item);
    await verifyBlocks(page, baseUrl, item);
    await verifyPricing(page, baseUrl, item);
    await verifyNotFound(page, baseUrl, item);
  }
  await verifyAliases(page, baseUrl);
  assert(errors.length === 0, 'route console errors: ' + errors.join('; '));
}

export async function verifyI18nRoutes(browser, baseUrl) {
  const context = await browser.newContext({
    viewport: { width: 1296, height: 900 },
    locale: 'en-US',
  });
  const page = await context.newPage();
  try {
    await verifyMajorRoutes(page, baseUrl);
  } finally {
    await context.close();
  }
}
