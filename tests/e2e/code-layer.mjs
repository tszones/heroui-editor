/** Run against a production build of the browser scenes on loopback. */
import assert from 'node:assert/strict';
import { EditorPage } from '../browsers/editor-page.mjs';
import { launchBrowser } from './support.mjs';

const base = new URL(process.env.CODE_BASE_URL ?? 'http://127.0.0.1:4173');
assert.equal(base.protocol, 'http:');
assert.equal(base.hostname, '127.0.0.1');

async function check(browser, narrow, fail) {
  const context = await browser.newContext({
    viewport: { width: narrow ? 390 : 1440, height: 900 },
    serviceWorkers: 'block',
  });
  const release = Promise.withResolvers();
  let requests = 0;
  let navigations = 0;
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== base.origin) return route.abort();
    if (route.request().isNavigationRequest()) navigations++;
    if (/\/code-layer-[\w-]{8}\.js$/.test(url.pathname)) {
      if (++requests === 1) {
        await release.promise;
        if (fail) return route.fulfill({ status: 503 });
      }
    }
    return route.continue();
  });
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(8_000);
    const t = new EditorPage({ page, browser: {}, base: base.origin });
    const language = narrow ? 'zh-cn' : 'en';
    await t.open({ language, theme: narrow ? 'dark' : 'light', markdown: 'Start' });
    await t.click('Start', 5);
    assert.equal(requests, 0);
    const pending = page.waitForRequest(/\/code-layer-[\w-]{8}\.js$/);
    await t.press('Enter');
    await t.type('```js ');
    await pending;
    await t.type('let a = 1');
    const source = await t.markdown();
    assert.match(source, /let a = 1/);
    const header = t.editor.locator('[data-code-header] button');
    assert.equal(await header.count(), 0);
    release.resolve();
    if (fail) {
      const alert = page.locator('[data-editor-overlay][role=alert]');
      await alert.getByRole('button', { name: narrow ? '重试' : 'Try again' }).click();
      await alert.waitFor({ state: 'detached' });
    }
    await header.first().waitFor();
    assert.equal(await t.markdown(), source);
    assert(await t.editor.evaluate((root) => root.contains(document.activeElement)));
    await t.type(';');
    assert.match(await t.markdown(), /let a = 1;/);
    assert.equal(navigations, 1);
    assert.equal(requests, fail ? 2 : 1);
    console.log(language, fail ? 'retry' : 'late', requests, 'requests');
  } finally {
    release.resolve();
    await context.close();
  }
}

const browser = await launchBrowser({ channel: undefined });
try {
  for (const narrow of [false, true]) {
    for (const fail of [false, true]) await check(browser, narrow, fail);
  }
} finally {
  await browser.close();
}
