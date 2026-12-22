import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  assertMobileExamplePager,
  verifyExamplePager,
} from './examples-navigation-support.mjs';
import { assert, launchBrowser, trackErrors } from './support.mjs';

const baseUrl =
  process.env.EXAMPLES_DOCS_SHELL_URL ??
  process.env.BASE_URL ??
  'http://127.0.0.1:5273';
const outputDir = fileURLToPath(
  new URL(
    process.env.EXAMPLES_DOCS_SHELL_ARTIFACTS ??
      '../../../../artifacts/examples-docs-shell/',
    import.meta.url
  )
);
mkdirSync(outputDir, { recursive: true });
const checks = [];
const screenshots = [];
function pass(name) {
  checks.push(name);
}
async function waitForExample(page, title) {
  await page.locator('.docs-article > section h1').waitFor();
  await page.locator('.docs-example-card').waitFor();
  if (title) {
    assert(
      (await page.locator('.docs-article > section h1').innerText()) === title,
      `example heading is ${title}`
    );
  }
}
async function verifyRoutes(page) {
  for (const [route, expected] of [
    ['/examples', '/examples/basic-editor'],
    ['/zh-CN/examples', '/zh-CN/examples/basic-editor'],
  ]) {
    await page.goto(baseUrl + route, { waitUntil: 'domcontentloaded' });
    await page.waitForURL((url) => url.pathname === expected);
    pass(`${route} redirects to ${expected}`);
  }
  await page.goto(baseUrl + '/examples', { waitUntil: 'domcontentloaded' });
  await page.waitForURL((url) => url.pathname === '/examples/basic-editor');
  await waitForExample(page, 'Editor');
  pass('legacy /examples renders basic-editor inside DocsShell');
  await page.goto(baseUrl + '/examples/no-such-example-123', {
    waitUntil: 'domcontentloaded',
  });
  await page
    .getByRole('heading', { name: 'This page could not be found.' })
    .waitFor();
  pass('invalid example slug renders NotFound');
  await page.goto(baseUrl + '/zh-CN/examples/no-such-example-123', {
    waitUntil: 'domcontentloaded',
  });
  await page.getByRole('heading', { name: '找不到这个页面。' }).waitFor();
  pass('invalid localized example slug renders NotFound');
  for (const path of [
    '/examples',
    '/zh-CN/examples',
    '/examples/tables',
    '/zh-CN/examples/tables',
  ]) {
    const response = await page.request.get(baseUrl + path);
    assert(response.ok(), `${path} responds 200`);
    assert(
      (response.headers()['content-type'] ?? '').includes('text/html'),
      `${path} serves the app shell`
    );
  }
  pass('example deep links return the SPA shell with 200');
}
async function verifyExampleContent(page) {
  await page.goto(baseUrl + '/examples/basic-editor', {
    waitUntil: 'domcontentloaded',
  });
  await waitForExample(page, 'Editor');
  assert((await page.locator('.docs-shell').count()) === 1, 'DocsShell');
  assert((await page.locator('.examples-page').count()) === 0, 'no gallery');
  assert(
    (await page.locator('.docs-example-card').count()) === 1,
    'single example card'
  );
  assert(
    (await page.locator('.docs-toc').count()) === 0 &&
      (await page.locator('.docs-toc-bar').count()) === 0,
    'no empty TOC column or bar'
  );
  const body = await page.locator('.docs-article').innerText();
  for (const forbidden of [
    'Try a feature in a live editor',
    'Showing 34 of 34',
    'Related',
  ]) {
    assert(!body.includes(forbidden), `example page omits ${forbidden}`);
  }
  pass('single example page has no gallery or explanatory copy');
  await page.locator('.docs-example-view-code').click();
  const dialog = page.getByRole('dialog', { name: 'Editor source' });
  await dialog.waitFor();
  assert(
    (await dialog.locator('.docs-example-source').count()) === 1,
    'source'
  );
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  pass('View code opens the example source dialog');
  await page.goto(baseUrl + '/examples/tables', {
    waitUntil: 'domcontentloaded',
  });
  await waitForExample(page, 'Tables');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await waitForExample(page, 'Tables');
  assert(
    new URL(page.url()).pathname === '/examples/tables',
    'reload keeps example path'
  );
  await page.goto(baseUrl + '/zh-CN/examples/tables', {
    waitUntil: 'domcontentloaded',
  });
  await waitForExample(page, '表格');
  pass('example deep links survive refresh and localize');
}
async function verifySidebar(page) {
  await page.goto(baseUrl + '/examples/basic-editor', {
    waitUntil: 'domcontentloaded',
  });
  await waitForExample(page, 'Editor');
  const nav = page.locator('.docs-sidebar nav[data-section="examples"]');
  assert((await nav.count()) === 1, 'examples sidebar rendered');
  assert(
    (await nav.locator('a[href^="/examples/"]').count()) === 34,
    'examples sidebar lists all 34 examples'
  );
  const trigger = page.locator('.docs-sidebar [data-slot="select-trigger"]');
  assert(
    (await trigger.innerText()).trim() === 'Examples',
    'trigger shows Examples'
  );
  for (const category of ['Writing', 'Formatting', 'Blocks', 'Document']) {
    assert(
      (await nav.locator('.docs-nav-group', { hasText: category }).count()) ===
        1,
      `category ${category}`
    );
  }
  assert(
    (await nav.locator('a[aria-current="page"]').count()) === 1 &&
      (await nav
        .locator('a[href="/examples/basic-editor"][aria-current="page"]')
        .count()) === 1,
    'active example marked'
  );
  assert(
    (await page.locator('.docs-sidebar .docs-templates-links').count()) === 0,
    'examples sidebar hides docs templates'
  );
  pass('examples sidebar groups 34 examples and marks active item');
}
async function verifySectionSwitch(page) {
  await page.goto(baseUrl + '/docs/introduction', {
    waitUntil: 'domcontentloaded',
  });
  await page.locator('.docs-prose h2[id]').first().waitFor();
  assert(
    (await page.locator('.docs-sidebar nav[data-section="docs"]').count()) ===
      1 &&
      (await page.locator('.docs-sidebar .docs-templates-links').count()) === 1,
    'docs sidebar starts with Templates and docs groups'
  );
  const trigger = page.locator('.docs-sidebar [data-slot="select-trigger"]');
  await trigger.click();
  const options = page.locator('[data-slot="select-popover"] [role="option"]');
  await options.first().waitFor();
  await options.nth(1).click();
  await page.waitForURL('**/examples/basic-editor');
  await waitForExample(page, 'Editor');
  assert(
    (await page
      .locator('.docs-sidebar nav[data-section="examples"]')
      .count()) === 1 &&
      (await page.locator('.docs-sidebar .docs-templates-links').count()) ===
        0 &&
      (await page
        .locator('.docs-sidebar a[href="/docs/introduction"]')
        .count()) === 0,
    'selecting Examples swaps the sidebar'
  );
  await trigger.click();
  await options.first().waitFor();
  await options.nth(0).click();
  await page.waitForURL('**/docs/introduction');
  await page.locator('.docs-prose h2[id]').first().waitFor();
  assert(
    (await page.locator('.docs-sidebar nav[data-section="docs"]').count()) ===
      1 &&
      (await page.locator('.docs-sidebar .docs-templates-links').count()) ===
        1 &&
      (await page.locator('.docs-sidebar a[href^="/examples/"]').count()) === 0,
    'selecting Documentation restores the docs sidebar'
  );
  pass('Documentation and Examples dropdown swaps independent sidebars');
}
async function verifyPageActions(page) {
  await page.goto(baseUrl + '/examples/basic-editor', {
    waitUntil: 'domcontentloaded',
  });
  await waitForExample(page, 'Editor');
  const trigger = page.locator('.docs-page-actions .docs-page-trigger');
  await trigger.click();
  const menu = page.getByRole('menu', { name: 'Page actions' });
  await menu.waitFor();
  const markdownLink = menu.locator('a[href="/examples/basic-editor.md"]');
  assert((await markdownLink.count()) === 1, 'View as Markdown example path');
  assert(
    (await markdownLink.getAttribute('target')) === '_blank',
    'markdown opens in new tab'
  );
  for (const [label, origin] of [
    ['ChatGPT', 'https://chatgpt.com'],
    ['Claude', 'https://claude.ai'],
  ]) {
    const link = menu.locator(`a[href^="${origin}"]`);
    const href = await link.getAttribute('href');
    assert(
      href && decodeURIComponent(href).includes('/examples/basic-editor'),
      `${label} URL`
    );
  }
  await menu.getByRole('menuitem', { name: /Copy page/ }).click();
  await page.waitForFunction(() =>
    document
      .querySelector('.docs-page-actions .docs-page-trigger')
      ?.textContent?.includes('Copied')
  );
  const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  assert(clipboard.startsWith('# Editor'), 'Copy page copies example markdown');
  for (const path of [
    '/examples/basic-editor.md',
    '/zh-CN/examples/basic-editor.md',
  ]) {
    const response = await page.request.get(baseUrl + path);
    assert(response.ok(), `${path} 200`);
    assert(
      (response.headers()['content-type'] ?? '').includes('text/markdown'),
      `${path} markdown content type`
    );
  }
  pass('example page actions use /examples markdown and assistant URLs');
}
async function verifyDocsAndTemplateHeaderPager(page) {
  const headerPager = () => page.locator('.docs-page-actions nav');
  await page.goto(baseUrl + '/docs/introduction', {
    waitUntil: 'domcontentloaded',
  });
  await page.locator('.docs-prose h2[id]').first().waitFor();
  assert(
    (await headerPager().count()) === 1 &&
      (await headerPager().getAttribute('aria-label')) === 'Adjacent pages',
    'docs header pager rendered beside the title'
  );
  assert(
    (await headerPager().locator('a[aria-label^="Previous page"]').count()) ===
      0 &&
      (await headerPager()
        .locator('a[aria-label="Next page: Installation"]')
        .getAttribute('href')) === '/docs/installation',
    'docs first page header pager keeps Next only'
  );
  await page.goto(baseUrl + '/docs/installation', {
    waitUntil: 'domcontentloaded',
  });
  await page.locator('.docs-prose h2[id]').first().waitFor();
  assert(
    (await headerPager()
      .locator('a[aria-label="Previous page: Introduction"]')
      .getAttribute('href')) === '/docs/introduction' &&
      (await headerPager()
        .locator('a[aria-label="Next page: Quick start"]')
        .getAttribute('href')) === '/docs/quick-start',
    'docs header pager keeps Previous and Next'
  );
  await page.goto(baseUrl + '/blocks/click-to-edit', {
    waitUntil: 'domcontentloaded',
  });
  await page.locator('.docs-article > section h1').first().waitFor();
  assert(
    (await headerPager().locator('a[aria-label^="Previous page"]').count()) ===
      0 &&
      (await headerPager()
        .locator('a[aria-label="Next page: Sheet editor"]')
        .getAttribute('href')) === '/blocks/sheet-editor',
    'template first page header pager keeps Next only'
  );
  await page.goto(baseUrl + '/blocks/sheet-editor', {
    waitUntil: 'domcontentloaded',
  });
  await page.locator('.docs-article > section h1').first().waitFor();
  assert(
    (await headerPager()
      .locator('a[aria-label="Previous page: Click to edit"]')
      .getAttribute('href')) === '/blocks/click-to-edit' &&
      (await headerPager().locator('a[aria-label^="Next page"]').count()) === 0,
    'template last page header pager keeps Previous only'
  );
  pass('docs and template header pagers keep their existing arrows');
}
async function verifyMobileDrawer(browser) {
  const page = await browser.newPage({ viewport: { width: 390, height: 900 } });
  const errors = trackErrors(page);
  await page.goto(baseUrl + '/examples/basic-editor', {
    waitUntil: 'domcontentloaded',
  });
  await waitForExample(page, 'Editor');
  await assertMobileExamplePager(page);
  await page.locator('.docs-mobile-bar button').last().click();
  const dialog = page.getByRole('dialog');
  await dialog.waitFor();
  const nav = dialog.locator('nav[data-section="examples"]');
  assert((await nav.count()) === 1, 'mobile drawer uses examples sidebar');
  assert(
    (await nav.locator('a[href^="/examples/"]').count()) === 34,
    'mobile drawer lists all examples'
  );
  assert(
    (await dialog
      .locator('a[href="/examples/basic-editor"][aria-current="page"]')
      .count()) === 1,
    'mobile drawer marks active example'
  );
  assert(
    (await dialog.locator('.docs-templates-links').count()) === 0,
    'mobile drawer hides docs templates'
  );
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth
  );
  assert(overflow <= 1, `mobile drawer overflow ${overflow}`);
  await page.screenshot({
    path: join(outputDir, 'examples-mobile-drawer-390.png'),
    animations: 'disabled',
  });
  screenshots.push('examples-mobile-drawer-390.png');
  assert(errors.length === 0, 'mobile console errors: ' + errors.join('; '));
  await page.close();
  pass('mobile DocsMobileBar drawer uses the examples sidebar');
}
function slugFor(preset, mode, locale, width) {
  return `examples-${locale}-${preset}-${mode}-${width}.png`;
}
async function verifyScreenshotMatrix(browser) {
  const presets = ['default', 'glass', 'brutalism'];
  const modes = ['light', 'dark'];
  const locales = [
    { locale: 'en', prefix: '' },
    { locale: 'zh-CN', prefix: '/zh-CN' },
  ];
  const widths = [1296, 1024, 390, 360];
  const errors = [];
  for (const item of locales) {
    const context = await browser.newContext({
      viewport: { width: 1296, height: 900 },
    });
    await context.addInitScript((locale) => {
      localStorage.setItem('heroui-editor-locale', locale);
    }, item.locale);
    const page = await context.newPage();
    const pageErrors = trackErrors(page);
    errors.push(...pageErrors);
    for (const preset of presets) {
      for (const mode of modes) {
        for (const width of widths) {
          await page.setViewportSize({ width, height: 900 });
          const url =
            `${baseUrl}${item.prefix}/examples/basic-editor` +
            `?design-system=${preset}&scheme=${mode}`;
          await page.goto(url, { waitUntil: 'domcontentloaded' });
          await page.locator('.docs-article > section h1').waitFor();
          await page.waitForFunction(
            ({ preset, mode }) =>
              document.documentElement.dataset.themePreset === preset &&
              document.documentElement.dataset.themeResolved === mode,
            { preset, mode }
          );
          const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - window.innerWidth
          );
          assert(
            overflow <= 1,
            `${item.locale} ${preset} ${mode} ${width} overflow ${overflow}`
          );
          const name = slugFor(preset, mode, item.locale, width);
          await page.screenshot({
            path: join(outputDir, name),
            animations: 'disabled',
          });
          screenshots.push(name);
        }
      }
    }
    assert(
      pageErrors.length === 0,
      `matrix console errors (${item.locale}): ${pageErrors.join('; ')}`
    );
    await context.close();
  }
  pass('en/zh light/dark default/glass/brutalism 1296/1024/390/360 matrix');
}
function writeReport() {
  writeFileSync(
    join(outputDir, 'report.json'),
    JSON.stringify(
      {
        checkedAt: new Date().toISOString(),
        baseUrl,
        checks,
        screenshots,
        passed: checks.length,
      },
      null,
      2
    )
  );
  writeFileSync(
    join(outputDir, 'report.md'),
    [
      '# Examples in DocsShell verification',
      '',
      `Base URL: ${baseUrl}`,
      `Checks: ${checks.length}`,
      `Screenshots: ${screenshots.length}`,
      '',
      ...checks.map((name) => `- PASS — ${name}`),
      '',
    ].join('\n')
  );
}
const browser = await launchBrowser();
try {
  const context = await browser.newContext({
    viewport: { width: 1296, height: 900 },
    permissions: ['clipboard-read', 'clipboard-write'],
  });
  const page = await context.newPage();
  const errors = trackErrors(page);
  await verifyRoutes(page);
  await verifyExampleContent(page);
  await verifyExamplePager(page, baseUrl, pass);
  await verifySidebar(page);
  await verifySectionSwitch(page);
  await verifyPageActions(page);
  await verifyDocsAndTemplateHeaderPager(page);
  assert(
    errors.length === 0,
    'functional console errors: ' + errors.join('; ')
  );
  await context.close();
  await verifyMobileDrawer(browser);
  await verifyScreenshotMatrix(browser);
  writeReport();
  process.stdout.write(
    `Verified ${checks.length} examples DocsShell checks and ${screenshots.length} screenshots in ${outputDir}\n`
  );
} finally {
  await browser.close();
}
