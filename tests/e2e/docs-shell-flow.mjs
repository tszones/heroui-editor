import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { assertExamplePage } from './examples-docs-shell-support.mjs';
import { verifySiteChrome } from './site-chrome.mjs';
import { assert, launchBrowser, MODES, PRESETS } from './support.mjs';

const origin = process.env.DOCS_SHELL_URL ?? 'http://localhost:5285';
const output = process.env.DOCS_SHELL_ARTIFACTS ?? 'artifacts/docs-shell';
const results = [];
await mkdir(output, { recursive: true });
const browser = await launchBrowser();

async function measureColdLoad(width) {
  const page = await browser.newPage({
    viewport: { width, height: 900 },
    reducedMotion: 'reduce',
  });
  await page.route('**/assets/content-*.js', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 2200));
    await route.continue();
  });
  await page.goto(`${origin}/docs/blocks`, { waitUntil: 'domcontentloaded' });
  await page.locator('.docs-loading-feedback').waitFor({ state: 'visible' });
  const before = await page.locator('h1').first().boundingBox();
  await page.screenshot({ path: join(output, `loading-${width}.png`) });
  assert(
    (await page.locator('output[aria-live="polite"]').count()) === 1,
    'polite loading status'
  );
  await page.locator('.docs-body-loading').waitFor({ state: 'detached' });
  await page.locator('h2[id]').first().waitFor();
  const after = await page.locator('h1').first().boundingBox();
  assert(Math.abs(before.x - after.x) < 1, 'title horizontal position');
  assert(Math.abs(before.y - after.y) < 1, 'title vertical position');
  assert((await page.locator('.docs-toc a').count()) > 0, 'deferred headings');
  assert(await noOverflow(page), `cold-load overflow at ${width}`);
  await page.screenshot({ path: join(output, `loaded-${width}.png`) });
  results.push({ test: 'cold-load', width, before, after });
  await page.close();
}

function noOverflow(page) {
  return page.evaluate(
    () => document.documentElement.scrollWidth <= innerWidth
  );
}

async function captureSizes(page, prefix) {
  for (const width of [1296, 390, 360]) {
    await page.setViewportSize({ width, height: 900 });
    assert(await noOverflow(page), `${prefix} ${width} overflow`);
    if (width < 768) {
      await page.locator('.docs-mobile-bar button').last().click();
      await page.getByRole('dialog').waitFor();
      await waitForDrawerSettled(page);
      assert(await noOverflow(page), 'drawer overflow');
    }
    await page.screenshot({
      path: join(output, `${prefix}-${width}.png`),
      animations: 'disabled',
    });
    if (width < 768) await page.keyboard.press('Escape');
  }
}

async function assertSidebarBrowse(page, locale) {
  const links = page.locator('.docs-sidebar .docs-browse-links a');
  assert((await links.count()) === 3, 'Browse keeps Playground/Pricing/AI');
  const hrefs = await links.evaluateAll((nodes) =>
    nodes.map((node) => new URL(node.href).pathname.replace(/^\/zh-CN/, ''))
  );
  assert(
    JSON.stringify(hrefs) ===
      JSON.stringify(['/playground', '/pricing', '/docs/ai-tools']),
    'Browse does not duplicate Examples or the Templates group'
  );
  const sectionTrigger = page.locator('.docs-sidebar .docs-section-trigger');
  await sectionTrigger.waitFor();
  assert(
    (await sectionTrigger.count()) === 1 &&
      (await sectionTrigger.getAttribute('aria-expanded')) === 'false' &&
      (await sectionTrigger.evaluate((node) => node.textContent?.trim())) ===
        (locale === 'en' ? 'Documentation' : '文档'),
    'compact section dropdown trigger'
  );
  return links;
}
async function matrix() {
  for (const locale of ['en', 'zh-CN']) {
    const base = locale === 'en' ? '' : '/zh-CN';
    for (const preset of PRESETS) {
      for (const mode of MODES) {
        const page = await browser.newPage({
          viewport: { width: 1296, height: 900 },
        });
        await page.addInitScript(
          ({ preset, mode, locale }) => {
            localStorage.setItem(
              'heroui-editor-theme',
              JSON.stringify({ preset, mode })
            );
            localStorage.setItem('heroui-editor-locale', locale);
          },
          { preset, mode, locale }
        );
        await page.goto(`${origin}${base}/docs/installation`);
        await page.locator('.docs-body-loading').waitFor({ state: 'detached' });
        const links = await assertSidebarBrowse(page, locale);
        const boxes = await links.evaluateAll((nodes) =>
          nodes.map((node) => {
            const r = node.getBoundingClientRect();
            return { x: r.x, y: r.y, height: r.height };
          })
        );
        assert(
          boxes.every((box) => box.x === boxes[0].x),
          'single aligned column'
        );
        assert(
          boxes.every((box) => box.height === boxes[0].height),
          'no wrapped pill'
        );
        const active = page.locator(
          '.docs-sidebar .docs-nav-row[aria-current="page"]'
        );
        assert((await active.count()) === 1, 'current page');
        assert(
          (await active.evaluate(
            (node) => getComputedStyle(node).boxShadow
          )) === 'none',
          'no curved accent'
        );
        await active.focus();
        assert(
          (await active.evaluate(
            (node) => getComputedStyle(node).outlineStyle
          )) !== 'none',
          'keyboard focus'
        );
        await captureSizes(page, `${locale}-${preset}-${mode}`);
        results.push({ test: 'theme-locale', locale, preset, mode, boxes });
        await page.close();
      }
    }
  }
}

async function navigation() {
  const page = await browser.newPage({
    viewport: { width: 1296, height: 900 },
  });
  const chunks = [];
  page.on('request', (request) => {
    if (/\/assets\/content-.*\.js/.test(request.url()))
      chunks.push(request.url());
  });
  await page.goto(`${origin}/`);
  assert(chunks.length === 0, 'landing does not eagerly request MDX');
  await page.locator('a[href="/docs/introduction"]').first().click();
  await page.locator('.docs-prose h2[id]').first().waitFor();
  assert(chunks.length === 1, 'first docs entry loads one body chunk');
  assert(
    (await page.locator('.docs-sidebar .docs-section-switch').count()) === 0,
    'sidebar has no Docs / Editor components section switch'
  );
  assert(
    (await page.locator('.docs-sidebar .docs-sidebar-brand').count()) === 1 &&
      (await page.locator('.docs-sidebar .docs-site-links').count()) === 1 &&
      (await page.locator('.docs-sidebar .docs-section-trigger').count()) === 1,
    'sidebar keeps brand, section dropdown and Browse links'
  );
  const sidebar = await page.locator('.docs-sidebar').boundingBox();
  await page.locator('.docs-sidebar a[href="/docs/installation"]').click();
  await page.locator('.docs-prose h2[id]').first().waitFor();
  assert(
    JSON.stringify(await page.locator('.docs-sidebar').boundingBox()) ===
      JSON.stringify(sidebar),
    'sidebar stable on route change'
  );
  await page.goBack();
  assert(new URL(page.url()).pathname === '/docs/introduction', 'back');
  await page.goForward();
  assert(new URL(page.url()).pathname === '/docs/installation', 'forward');
  assert(chunks.length === 1, 'warm routes reuse loaded body');
  await page.goto(`${origin}/zh-CN/docs/installation#requirements`);
  assert(
    (await page.locator('html').getAttribute('lang')) === 'zh-CN',
    'Chinese language'
  );
  await page.goto(`${origin}/docs/missing-document`);
  await page
    .getByRole('heading', { name: 'This page could not be found.' })
    .waitFor();
  results.push({ test: 'navigation', chunks, sidebar });
  await page.close();
}

async function shortLoad() {
  const page = await browser.newPage();
  await page.addInitScript(() => {
    const observer = new MutationObserver(() => {
      const feedback = document.querySelector('.docs-loading-feedback');
      if (feedback && !window.initialLoadingVisibility) {
        window.initialLoadingVisibility = getComputedStyle(feedback).visibility;
      }
    });
    observer.observe(document, { childList: true, subtree: true });
  });
  await page.goto(`${origin}/docs/introduction`);
  await page.locator('.docs-prose h2[id]').first().waitFor();
  assert(
    (await page.evaluate(() => window.initialLoadingVisibility)) === 'hidden',
    'short loads begin without visible placeholder'
  );
  results.push({ test: 'short-load', initiallyHidden: true });
  await page.close();
}

async function failureAndRecovery() {
  const page = await browser.newPage();
  await page.route('**/assets/content-*.js', (route) => route.abort());
  await page.goto(`${origin}/docs/introduction`);
  await page.getByRole('alert').waitFor();
  assert(
    await page.locator('.docs-sidebar').isVisible(),
    'error retains navigation'
  );
  await page.screenshot({ path: join(output, 'load-error.png') });
  await page.unroute('**/assets/content-*.js');
  await page.getByRole('button', { name: 'Reload page', exact: true }).click();
  await page.locator('.docs-prose h2[id]').first().waitFor();
  assert((await page.getByRole('alert').count()) === 0, 'reload recovers');
  results.push({ test: 'failure-recovery', recovered: true });
  await page.close();
}

async function waitForDrawerSettled(page) {
  await page.waitForFunction(() => {
    const backdrop = document.querySelector('.docs-drawer-backdrop');
    const content = backdrop?.querySelector('.drawer__content');
    return Boolean(
      backdrop &&
        content &&
        content.getAttribute('data-entering') !== 'true' &&
        getComputedStyle(content).animationName === 'none' &&
        Number(getComputedStyle(backdrop).opacity) === 1
    );
  });
}

async function assertTemplatesNav(page, slug) {
  const links = page.locator('.docs-templates-links a');
  assert((await links.count()) === 4, 'four catalog templates');
  const hrefs = await links.evaluateAll((nodes) =>
    nodes.map((node) => new URL(node.href).pathname.replace(/^\/zh-CN/, ''))
  );
  assert(
    JSON.stringify(hrefs) ===
      JSON.stringify([
        '/blocks/click-to-edit',
        '/blocks/sheet-editor',
        '/blocks/flashcards',
        '/blocks/workspace',
      ]),
    'template order follows the block catalog'
  );
  assert(
    (await page.locator('.docs-templates-links .docs-nav-pro').count()) === 2,
    'only Pro previews have a Pro mark'
  );
  const boxes = await links.evaluateAll((nodes) =>
    nodes.map((node) => {
      const rect = node.getBoundingClientRect();
      return { x: rect.x, y: rect.y, height: rect.height };
    })
  );
  assert(
    boxes.every((box) => box.x === boxes[0].x),
    'templates are one aligned column'
  );
  const groupLink = page.locator(
    '.docs-sidebar .docs-nav-section:has(.docs-templates-links) > a'
  );
  assert(
    (await groupLink.count()) === 1 &&
      (await groupLink.getAttribute('href')) === '/blocks' &&
      (await groupLink.getAttribute('aria-current')) === null,
    'Templates group links to the index and is not current on a detail page'
  );
  const active = page.locator('.docs-templates-links a[aria-current="page"]');
  assert(
    (await active.count()) === 1 &&
      (await active.getAttribute('href'))?.endsWith(`/blocks/${slug}`),
    'current template is marked'
  );
  await active.focus();
  assert(
    (await active.evaluate((node) => getComputedStyle(node).outlineStyle)) !==
      'none',
    'template keyboard focus'
  );
  return { boxes };
}

async function assertTemplatesIndex(page) {
  await page.goto(`${origin}/blocks`, { waitUntil: 'domcontentloaded' });
  await page.locator('.docs-article > section h1').first().waitFor();
  assert(new URL(page.url()).pathname === '/blocks', 'templates index URL');
  assert(
    (await page.locator('.docs-article > section h1').innerText()) ===
      'Templates',
    'templates index title'
  );
  assert(
    (
      await page.locator('link[rel="canonical"]').getAttribute('href')
    )?.endsWith('/blocks'),
    'templates index canonical'
  );
  assert(
    (await page.locator('.template-card').count()) === 4 &&
      (await page.locator('.template-card .docs-nav-pro').count()) === 2,
    'templates index lists four entries with two Pro previews'
  );
  const indexGroup = page.locator(
    '.docs-sidebar .docs-nav-section:has(.docs-templates-links) > a'
  );
  assert(
    (await indexGroup.getAttribute('aria-current')) === 'page' &&
      (await page
        .locator('.docs-templates-links a[aria-current="page"]')
        .count()) === 0,
    'Templates group is current on the index'
  );
  await page.locator('.docs-page-actions .docs-page-trigger').click();
  const pageMenu = page.getByRole('menu', { name: 'Page actions' });
  await pageMenu.waitFor();
  assert(
    (await pageMenu.locator('a[href="/blocks.md"]').count()) === 1,
    'templates index Copy page menu points at /blocks.md'
  );
  await page.keyboard.press('Escape');
  await pageMenu.waitFor({ state: 'hidden' });
  await page.screenshot({ path: join(output, 'templates-index-1296.png') });
}

async function templates() {
  const page = await browser.newPage({
    viewport: { width: 1296, height: 900 },
  });
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  await assertTemplatesIndex(page);
  await page.goto(`${origin}/blocks/click-to-edit`, {
    waitUntil: 'domcontentloaded',
  });
  await page.locator('.docs-article > section h1').first().waitFor();
  await page.locator('.docs-body-loading').waitFor({ state: 'detached' });
  const { boxes } = await assertTemplatesNav(page, 'click-to-edit');
  assert(
    (await page.locator('.docs-article > section h1').innerText()) ===
      'Click to edit',
    'template title in the docs header'
  );
  await page.screenshot({ path: join(output, 'templates-1296.png') });
  const sidebar = await page.locator('.docs-sidebar').boundingBox();
  const stableSidebar = async () =>
    assert(
      JSON.stringify(await page.locator('.docs-sidebar').boundingBox()) ===
        JSON.stringify(sidebar),
      'sidebar consistent across templates and docs'
    );
  await page
    .locator('.docs-templates-links a[href="/blocks/sheet-editor"]')
    .click();
  await page
    .locator('.docs-article > section h1', { hasText: 'Sheet editor' })
    .waitFor();
  await page.locator('.docs-body-loading').waitFor({ state: 'detached' });
  await stableSidebar();
  await page.goBack();
  await page
    .locator('.docs-article > section h1', { hasText: 'Click to edit' })
    .waitFor();
  await page.locator('.docs-sidebar a[href="/docs/blocks"]').click();
  await page.locator('.docs-prose h2[id]').first().waitFor();
  await stableSidebar();
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto(`${origin}/blocks/workspace`);
  await page.locator('.docs-article > section h1').first().waitFor();
  await page.locator('.docs-body-loading').waitFor({ state: 'detached' });
  assert(await noOverflow(page), 'template 390 overflow');
  await page.locator('.docs-mobile-bar button').last().click();
  await page.getByRole('dialog').waitFor();
  await waitForDrawerSettled(page);
  assert(
    (await page.locator('.docs-drawer .docs-templates-links a').count()) === 4,
    'mobile drawer includes templates'
  );
  assert(
    (await page.locator('.docs-drawer .docs-section-switch').count()) === 0,
    'mobile drawer has no Docs / Editor components section switch'
  );
  assert(
    (await page.locator('.docs-drawer .docs-section-trigger').count()) === 1 &&
      (await page.locator('.docs-drawer .docs-browse-links a').count()) === 3,
    'mobile drawer keeps section dropdown and three Browse links'
  );
  assert(await noOverflow(page), 'template drawer overflow');
  await page.screenshot({ path: join(output, 'templates-390-drawer.png') });
  await page.keyboard.press('Escape');
  await page.getByRole('dialog').waitFor({ state: 'detached' });
  assert(
    await page
      .locator('.docs-mobile-bar button')
      .last()
      .evaluate((node) => node === document.activeElement),
    'drawer close returns focus to menu trigger'
  );
  assert(errors.length === 0, 'no uncaught errors on templates');
  results.push({ test: 'templates', boxes, sidebar });
  await page.close();
}

async function assertSectionItems(items, labels, activeIndex = 0) {
  assert((await items.count()) === labels.length, 'section menu destinations');
  for (const [index, label] of labels.entries()) {
    assert(
      (await items.nth(index).innerText()) === label &&
        (await items.nth(index).getAttribute('aria-checked')) ===
          String(index === activeIndex),
      `section menu item ${label}`
    );
  }
}

async function sectionMenu() {
  const page = await browser.newPage({
    viewport: { width: 1296, height: 900 },
  });
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.goto(`${origin}/docs/introduction`, {
    waitUntil: 'domcontentloaded',
  });
  await page.locator('.docs-prose h2[id]').first().waitFor();
  const trigger = page.locator('.docs-sidebar .docs-section-trigger');
  assert(
    (await trigger.getAttribute('aria-haspopup')) !== null,
    'section trigger exposes popup semantics'
  );
  await trigger.focus();
  await page.keyboard.press('Enter');
  const menu = page.getByRole('menu', { name: 'Documentation sections' });
  await menu.waitFor();
  assert(
    (await trigger.getAttribute('aria-expanded')) === 'true',
    'section menu opens from keyboard'
  );
  const items = page.locator('.docs-section-menu [role="menuitemradio"]');
  await assertSectionItems(items, ['Documentation', 'Examples']);
  await page.keyboard.press('Escape');
  await menu.waitFor({ state: 'hidden' });
  assert(
    (await trigger.getAttribute('aria-expanded')) === 'false' &&
      (await trigger.evaluate((node) => node === document.activeElement)),
    'Escape closes section menu and restores trigger focus'
  );
  await trigger.click();
  await menu.waitFor();
  await page.mouse.click(1000, 500);
  await menu.waitFor({ state: 'hidden' });
  assert(
    (await trigger.getAttribute('aria-expanded')) === 'false',
    'clicking outside closes section menu'
  );
  await trigger.click();
  await menu.waitFor();
  await page
    .locator('.docs-section-menu [role="menuitemradio"]')
    .nth(1)
    .click();
  await assertExamplePage(page, '**/examples/basic-editor', 'Editor');
  await page.goto(`${origin}/zh-CN/docs/installation`, {
    waitUntil: 'domcontentloaded',
  });
  await page.locator('.docs-prose h2[id]').first().waitFor();
  const zhTrigger = page.locator('.docs-sidebar .docs-section-trigger');
  assert(
    (await zhTrigger.innerText()).trim() === '文档',
    'zh section trigger label'
  );
  await zhTrigger.click();
  const zhItems = page.locator('.docs-section-menu [role="menuitemradio"]');
  await zhItems.first().waitFor();
  await assertSectionItems(zhItems, ['文档', '示例']);
  await zhItems.nth(1).click();
  await assertExamplePage(page, '**/zh-CN/examples/basic-editor', '编辑器');
  assert(errors.length === 0, 'no uncaught errors on section menu');
  results.push({ test: 'section-menu', desktop: true, zh: true });
  await page.close();
}

try {
  for (const width of [1296, 390, 360]) await measureColdLoad(width);
  if (process.env.DOCS_SHELL_FOCUSED !== '1') await matrix();
  await navigation();
  await shortLoad();
  await failureAndRecovery();
  await verifySiteChrome(browser, origin, results);
  await templates();
  await sectionMenu();
  await writeFile(
    join(output, 'results.json'),
    JSON.stringify(results, null, 2)
  );
  console.log(`Passed ${results.length} docs-shell cases; evidence: ${output}`);
} finally {
  await browser.close();
}
