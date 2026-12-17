import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { assert, launchBrowser } from './support.mjs';

const output = process.env.DOCS_BUNDLE_ARTIFACTS ?? 'artifacts/docs-bundle';
const baseline = process.env.DOCS_BUNDLE_BASELINE_URL;
const final = process.env.DOCS_BUNDLE_URL ?? 'http://localhost:5287';
const results = [];
await mkdir(output, { recursive: true });
const browser = await launchBrowser();

async function measureRequests(origin, path) {
  const page = await browser.newPage({
    viewport: { width: 1296, height: 900 },
  });
  const requests = [];
  page.on('response', (response) => {
    if (!/\/assets\/.*\.js(?:\?|$)/.test(response.url())) return;
    requests.push(
      response.body().then((body) => ({
        file: new URL(response.url()).pathname,
        decoded: body.length,
        gzip: gzipSync(body).length,
      }))
    );
  });
  await page.goto(`${origin}${path}`);
  await page
    .locator(
      path === '/' ? '.landing-demo [contenteditable]' : '.docs-prose h2[id]'
    )
    .first()
    .waitFor();
  await page.waitForLoadState('networkidle');
  const files = await Promise.all(requests);
  if (origin === final && path === '/') {
    const entry = files.find((file) => /\/index-[^/]+\.js$/.test(file.file));
    assert(entry?.decoded < 800000, 'final entry below 800KB decoded');
    assert(
      !files.some((file) => /\/(?:content|search-dialog)-/.test(file.file)),
      'homepage does not load docs body or full-text search'
    );
  }
  const totals = files.reduce(
    (sum, item) => ({
      decoded: sum.decoded + item.decoded,
      gzip: sum.gzip + item.gzip,
    }),
    { decoded: 0, gzip: 0 }
  );
  await page.close();
  return { origin, path, files, totals };
}

async function verifyBoundaries() {
  const page = await browser.newPage({
    viewport: { width: 1296, height: 900 },
  });
  const requests = [];
  const errors = [];
  page.on('request', (request) =>
    requests.push(new URL(request.url()).pathname)
  );
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.route('**/assets/content-*.js', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 2200));
    await route.continue();
  });
  await page.goto(`${final}/docs/blocks`, { waitUntil: 'domcontentloaded' });
  await page.locator('.docs-loading-feedback').waitFor({ state: 'visible' });
  const pending = await page
    .locator('.docs-article > section')
    .first()
    .boundingBox();
  const titleBefore = await page.locator('h1').first().boundingBox();
  const sidebarBefore = await page.locator('.docs-sidebar').boundingBox();
  assert(
    await page.locator('.docs-sidebar').isVisible(),
    'real sidebar during body loading'
  );
  await page.screenshot({ path: join(output, 'body-pending.png') });
  await page.locator('.docs-body-loading').waitFor({ state: 'detached' });
  const titleAfter = await page.locator('h1').first().boundingBox();
  assert(
    titleBefore.x === titleAfter.x && titleBefore.y === titleAfter.y,
    'stable title'
  );
  assert(
    !requests.some((url) => url.includes('search-dialog-')),
    'search stays unloaded until opened'
  );
  await page.route('**/assets/search-dialog-*.js', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 800));
    await route.continue();
  });
  await page
    .getByRole('button', { name: 'Search documentation', exact: true })
    .click();
  await page.getByRole('dialog').locator('output').waitFor();
  await page.getByRole('searchbox').waitFor();
  assert(
    await page
      .getByRole('searchbox')
      .evaluate((node) => node === document.activeElement),
    'search input receives focus after lazy dialog resolves'
  );
  await page.getByRole('searchbox').fill('keyboard');
  await page
    .getByRole('dialog')
    .getByRole('link', { name: /Keyboard shortcuts/ })
    .first()
    .waitFor();
  await page.keyboard.press('Enter');
  await page.waitForURL('**/docs/keyboard-shortcuts*');
  await page.locator('.docs-prose h2[id]').first().waitFor();
  assert(
    requests.some((url) => url.includes('search-dialog-')),
    'search chunk requested on demand'
  );
  await verifyChineseSearch(page);
  assert(errors.length === 0, 'no uncaught errors');
  results.push({
    test: 'boundaries',
    pending,
    titleBefore,
    titleAfter,
    sidebarBefore,
    requests,
    errors,
  });
  await page.close();
}

async function assertTemplateSidebar(page, slug, notice) {
  assert(
    await page.locator('.docs-sidebar').isVisible(),
    'template uses the shared docs sidebar'
  );
  const links = page.locator('.docs-templates-links a');
  assert((await links.count()) === 4, 'all four catalog templates present');
  assert(
    (await page.locator('.docs-templates-links .docs-nav-pro').count()) === 2,
    'only Pro previews carry the compact Pro mark'
  );
  const current = page.locator('.docs-templates-links a[aria-current="page"]');
  assert(
    (await current.count()) === 1 &&
      (await current.getAttribute('href'))?.endsWith(`/blocks/${slug}`),
    'active template is marked in the shared sidebar'
  );
  assert(
    (
      await page
        .locator(`.docs-templates-links a[href$="/blocks/${slug}"]`)
        .getAttribute('aria-label')
    )?.includes(notice),
    'Pro preview aria explains that sales have not opened'
  );
}

async function verifyTemplateBoundary() {
  const page = await browser.newPage({
    viewport: { width: 1296, height: 900 },
  });
  const requests = [];
  const errors = [];
  page.on('request', (request) =>
    requests.push(new URL(request.url()).pathname)
  );
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.route('**/assets/block-stage-*.js', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 2200));
    await route.continue();
  });
  await page.goto(`${final}/blocks/flashcards`, {
    waitUntil: 'domcontentloaded',
  });
  await page.locator('.docs-article > section h1').first().waitFor();
  await page.locator('.docs-loading-feedback').waitFor({ state: 'visible' });
  const titleBefore = await page
    .locator('.docs-article > section h1')
    .first()
    .boundingBox();
  const sidebarBefore = await page.locator('.docs-sidebar').boundingBox();
  const proseBefore = await page.locator('.docs-prose').boundingBox();
  await assertTemplateSidebar(page, 'flashcards', 'not yet on sale');
  assert(
    !requests.some((url) => url.includes('search-dialog-')),
    'template shell keeps search lazy'
  );
  await page.screenshot({ path: join(output, 'template-pending.png') });
  await page.locator('.docs-body-loading').waitFor({ state: 'detached' });
  await page.getByText('Sales have not opened yet.').first().waitFor();
  const titleAfter = await page
    .locator('.docs-article > section h1')
    .first()
    .boundingBox();
  const proseAfter = await page.locator('.docs-prose').boundingBox();
  assert(
    titleBefore.x === titleAfter.x && titleBefore.y === titleAfter.y,
    'stable template title'
  );
  assert(
    proseBefore.x === proseAfter.x && proseBefore.y === proseAfter.y,
    'stable template body origin'
  );
  assert(
    requests.some((url) => url.includes('block-stage-')),
    'template stage loads separately from the shell'
  );
  await page.goto(`${final}/blocks/click-to-edit`);
  await page
    .getByRole('button', { name: /View code/ })
    .first()
    .waitFor();
  assert(
    (await page.locator('.docs-templates-links .docs-nav-pro').count()) === 2,
    'free template keeps no badge'
  );
  await page.goto(`${final}/zh-CN/blocks/workspace`);
  await page.locator('.docs-article > section h1').first().waitFor();
  assert(
    (await page.locator('.docs-sidebar').innerText()).includes('模板'),
    'Chinese templates group'
  );
  await assertTemplateSidebar(page, 'workspace', '尚未开售');
  assert(errors.length === 0, 'no uncaught errors on templates');
  results.push({
    test: 'template-boundary',
    titleBefore,
    titleAfter,
    sidebarBefore,
    proseBefore,
    proseAfter,
    requests,
  });
  await page.close();
}
async function verifyChineseSearch(page) {
  await page.goto(`${final}/zh-CN/docs/installation`);
  await page.getByRole('button', { name: '搜索文档', exact: true }).click();
  await page.getByRole('searchbox').fill('表格');
  await page
    .getByRole('dialog')
    .getByRole('link', { name: /块与格式/ })
    .first()
    .waitFor();
  await page.keyboard.press('Escape');
  await page.getByRole('dialog').waitFor({ state: 'detached' });
  await page.waitForFunction(
    () => document.activeElement?.getAttribute('aria-label') === '搜索文档'
  );
  await page.getByRole('button', { name: '搜索文档', exact: true }).click();
  assert(
    (await page.getByRole('searchbox').inputValue()) === '',
    'reopening clears the query'
  );
  await page.keyboard.press('Escape');
}

async function verifyThrottled() {
  const page = await browser.newPage({
    viewport: { width: 1296, height: 900 },
  });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 300,
    downloadThroughput: 250000,
    uploadThroughput: 125000,
  });
  const started = Date.now();
  await page.goto(`${final}/docs/blocks`, { waitUntil: 'domcontentloaded' });
  await page.locator('.docs-loading-feedback').waitFor({ state: 'visible' });
  const shellMs = Date.now() - started;
  const before = await page.locator('h1').first().boundingBox();
  const proseBefore = await page.locator('.docs-prose').boundingBox();
  await page.screenshot({ path: join(output, 'throttled-shell.png') });
  await page.locator('.docs-body-loading').waitFor({ state: 'detached' });
  const bodyMs = Date.now() - started;
  const after = await page.locator('h1').first().boundingBox();
  const proseAfter = await page.locator('.docs-prose').boundingBox();
  assert(
    before.x === after.x && before.y === after.y,
    'throttled title coordinates'
  );
  assert(
    proseBefore.x === proseAfter.x && proseBefore.y === proseAfter.y,
    'throttled body origin'
  );
  results.push({
    test: 'throttled',
    shellMs,
    bodyMs,
    before,
    after,
    proseBefore,
    proseAfter,
  });
  await page.close();
}

try {
  for (const [label, origin] of [
    ['baseline', baseline],
    ['final', final],
  ]) {
    if (!origin) continue;
    for (const path of ['/', '/docs/blocks']) {
      results.push({
        test: 'actual-js',
        label,
        ...(await measureRequests(origin, path)),
      });
    }
  }
  await verifyBoundaries();
  await verifyTemplateBoundary();
  await verifyThrottled();
  await writeFile(
    join(output, 'results.json'),
    JSON.stringify(results, null, 2)
  );
  process.stdout.write(
    `Passed bundle and loading checks; evidence: ${output}\n`
  );
} finally {
  await browser.close();
}
