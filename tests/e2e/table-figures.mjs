/** Exercise the hashed modules of a local production build. */
import assert from 'node:assert/strict';
import { launchBrowser } from './support.mjs';

const base = new URL(process.env.TABLE_BASE_URL ?? 'http://127.0.0.1:4173');
assert.equal(base.protocol, 'http:');
assert.equal(base.hostname, '127.0.0.1');

async function check(browser, ui, failure) {
  const narrow = ui === 'shadcn';
  const context = await browser.newContext({
    viewport: { width: narrow ? 390 : 1440, height: 900 },
    serviceWorkers: 'block',
  });
  const held = Promise.withResolvers();
  let requests = 0;
  let figures = 0;
  let navigations = 0;
  let restored = false;
  const errors = [];
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== base.origin) return route.abort();
    if (route.request().isNavigationRequest() && url.pathname.endsWith('/components')) {
      navigations++;
    }
    if (/\/table-figures-[\w-]{8}\.js$/.test(url.pathname)) {
      figures++;
      if (!restored && (failure === 'both' || failure === 'figures')) {
        return route.fulfill({ status: 503 });
      }
    }
    if (/\/document-parts-[\w-]{8}\.js$/.test(url.pathname)) {
      requests++;
      await held.promise;
      if (failure === 'document' || failure === 'both') {
        return route.fulfill({ status: 503 });
      }
    }
    return route.continue();
  });
  try {
    const page = await context.newPage();
    page.on('pageerror', (error) => errors.push(error.message));
    page.setDefaultTimeout(12_000);
    const path = narrow ? '/zh-CN/components' : '/components';
    const scheme = narrow ? 'dark' : 'light';
    await page.goto(`${base.origin}${path}?ui=${ui}&scheme=${scheme}#tables`, {
      waitUntil: 'domcontentloaded',
    });
    const [initial, value, before, after] = narrow
      ? ['11,400', '11,500.25', '23,500.50', '23,600.75']
      : ['12,000', '12,017', '26,300', '26,317'];
    // Other previews contain the same amounts. Pin the grid before the
    // gallery scrolls to its hash and check the actual selection below.
    const grid = page.locator('[data-style=table-grid] table').first();
    const cell = grid.locator('tr').nth(1).locator('td').nth(narrow ? 2 : 1);
    await cell.scrollIntoViewIfNeeded();
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => new Promise((done) =>
      requestAnimationFrame(() => requestAnimationFrame(done))
    ));
    assert.equal(await cell.innerText(), initial);
    await cell.click();
    const table = await grid.elementHandle();
    const entry = await page.locator('html').elementHandle();
    const totals = () => table.evaluate((element) =>
      [...element.querySelectorAll('[data-table-total]')].map((item) => item.textContent)
    );
    const expectSum = async (sum) => {
      try {
        await page.waitForFunction(({ table, sum }) =>
          Array.from(table.querySelectorAll('[data-table-total]')).some((item) => item.textContent === sum),
          { table, sum }
        );
      } catch (error) {
        console.error(ui, failure, sum, {
          figures, requests, navigations, errors,
          totals: await totals(),
          connected: await table.evaluate((node) => node.isConnected),
          notices: await page.locator('[data-editor-overlay][role=alert]').allTextContents(),
        });
        throw error;
      }
      assert.equal(await table.evaluate((element) => element.querySelectorAll('[data-table-totals]').length), 1);
      assert(await table.evaluate((element) => !!element.querySelector('td[data-numeric]')));
    };
    await page.keyboard.press('Home');
    await page.keyboard.press('Shift+End');
    assert.deepEqual(await cell.evaluate((node) => {
      const range = getSelection();
      return [node.contains(range.anchorNode), node.contains(range.focusNode), String(range)];
    }), [true, true, initial]);
    await page.keyboard.insertText(value);
    assert.equal(await cell.innerText(), value);
    assert.equal(requests, 1);
    assert.deepEqual(await totals(), []);
    held.resolve();
    if (failure === 'both' || failure === 'figures') {
      const alert = page.locator('[data-editor-overlay][role=alert]');
      const retry = alert.getByRole('button', { name: narrow ? '重试' : 'Try again' });
      await retry.waitFor();
      assert.equal(await alert.count(), 1);
      // Preload, the document's own dependency and the independent import
      // may each reach the server. The notice itself should not keep trying.
      const failedFigures = figures;
      assert(failedFigures > 0 && failedFigures <= 3, String(failedFigures));
      await page.evaluate(() => new Promise((done) =>
        requestAnimationFrame(() => requestAnimationFrame(done))
      ));
      assert.equal(figures, failedFigures);
      assert.deepEqual(await totals(), []);
      restored = true;
      await retry.click();
      await expectSum(after);
      await alert.waitFor({ state: 'detached' });
      assert.equal(figures, failedFigures + 1);
    }
    await expectSum(after);
    assert(await table.evaluate((element) => element.contains(getSelection()?.anchorNode)));
    await page.keyboard.press('Control+z');
    await expectSum(before);
    await page.keyboard.press('Control+Shift+z');
    await expectSum(after);
    assert(await entry.evaluate((element) => element === document.documentElement));
    assert.equal(requests, 1);
    assert.deepEqual(errors, []);
    assert.equal(navigations, 1);
    console.log(ui, failure, after, before, after, 'navigations', navigations, 'figures', figures);
  } finally {
    held.resolve();
    await context.close();
  }
}

// Unlike the renderer, column calculations are also a static dependency of
// HTML export. No editor can mount until the route has its shared scripts.
async function checkSharedScript(browser, narrow) {
  const context = await browser.newContext({
    viewport: narrow ? { width: 390, height: 844 } : { width: 1440, height: 940 },
    serviceWorkers: 'block',
  });
  let navigations = 0;
  let refused = 0;
  let restored = false;
  try {
    await context.route('**/*', (route) => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.origin !== base.origin) return route.abort();
      if (request.isNavigationRequest() && url.pathname.endsWith('/components'))
        navigations++;
      if (!restored && /\/table-columns-[\w-]{8}\.js$/.test(url.pathname)) {
        refused++;
        return route.fulfill({ status: 503 });
      }
      return route.continue();
    });
    const page = await context.newPage();
    page.setDefaultTimeout(12_000);
    const url = narrow ? '/zh-CN/components?ui=shadcn&scheme=dark#tables'
      : '/components?ui=hero&scheme=light#tables';
    await page.goto(new URL(url, base).href, { waitUntil: 'domcontentloaded' });
    const reload = page.getByRole('button', { name: narrow ? '重新加载页面' : 'Reload page' });
    await reload.waitFor();
    // A locator click can scroll a hidden control out from under the header.
    // Check where the fragment actually left the page before moving the mouse.
    const point = await reload.evaluate(async (button) => {
      await document.fonts.ready;
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      const header = document.querySelector('.site-header-inner').getBoundingClientRect();
      const error = button.parentElement.querySelector('[role=alert]').getBoundingClientRect();
      const box = button.getBoundingClientRect();
      const x = box.x + box.width / 2;
      const y = box.y + box.height / 2;
      return { x, y, top: error.top, bar: header.bottom, bottom: box.bottom,
        height: innerHeight, hit: button.contains(document.elementFromPoint(x, y)) };
    });
    assert(point.top >= point.bar && point.bottom <= point.height && point.hit, JSON.stringify(point));
    assert(refused >= 2);
    assert.equal(navigations, 1);
    restored = true;
    await page.mouse.click(point.x, point.y);
    await page.locator('[data-style=table-grid] [data-table-total]').filter({ hasText: '23,500.50' }).first().waitFor();
    assert.equal(navigations, 2);
    console.log('shared columns', refused, 'failed calls, recovered by one explicit reload');
  } finally {
    await context.close();
  }
}

// Test the installed Chrome as well as Playwright's bundled Chromium. Their
// native module maps can disagree on whether a failed URL is fetched again.
const browser = await launchBrowser(
  process.env.TABLE_BROWSER === 'chrome'
    ? { channel: 'chrome', chromiumSandbox: true, args: ['--disable-background-networking'] }
    : { channel: undefined }
);
console.log('Browser', browser.version());
try {
  for (const ui of ['hero', 'shadcn']) {
    for (const failure of ['both', 'figures', 'document', 'delayed']) {
      await check(browser, ui, failure);
    }
  }
  await checkSharedScript(browser, false);
  await checkSharedScript(browser, true);
} finally {
  await browser.close();
}
