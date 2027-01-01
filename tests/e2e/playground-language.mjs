/** Run against a loopback preview of the built site so Chromium retries hashed chunks. */
import assert from 'node:assert/strict';
import { launchBrowser } from './support.mjs';

const base = new URL(process.env.PLAYGROUND_BASE_URL ?? 'http://127.0.0.1:4173');
assert.equal(base.protocol, 'http:');
assert.equal(base.hostname, '127.0.0.1');
const isMenu = (request) =>
  /\/language-menu-[\w-]{8}\.js$/.test(new URL(request.url()).pathname);
const popover = '.header-language-popover';
const desktop = '.site-header-utilities .header-language-trigger';
const mobile = '.site-drawer-tools .header-language-trigger';
const drawer = '.site-menu-trigger';
const editor = '.playground-editor [contenteditable=true]';

async function open(page, width) {
  await page.setViewportSize({ width, height: 900 });
  if (width === 1440) {
    await page.locator(desktop).press('ArrowDown');
  } else {
    await page.locator(drawer).tap();
    await page.locator(mobile).tap();
  }
  await page.locator(popover).waitFor();
}

async function close(page, width, selected = false) {
  if (!selected) await page.keyboard.press('Escape');
  await page.locator(popover).waitFor({ state: 'detached' });
  if (!selected) {
    await page.waitForFunction(
      (selector) => document.activeElement?.matches(selector),
      width === 1440 ? desktop : mobile
    );
  }
  if (width !== 1440) {
    assert.equal(await page.locator(drawer).getAttribute('aria-expanded'), 'true');
    await page.keyboard.press('Escape');
    await page.locator(mobile).waitFor({ state: 'hidden' });
  }
}

function snapshot(page) {
  return page.locator(editor).evaluate((node) => ({
    text: node.textContent,
    bold: Array.from(node.querySelectorAll('strong, b'), (part) => part.textContent),
    guarded: !dispatchEvent(new Event('beforeunload', { cancelable: true })),
    href: location.href,
    entry: history.state?.playgroundEntry,
    length: history.length,
    preference: localStorage.getItem('heroui-editor-locale'),
  }));
}

async function changeDraft(page, edit) {
  await page.locator(`${editor} p`).first().click();
  await page.keyboard.press('Home');
  if (edit === 'bold') {
    await page.keyboard.press('Shift+End');
    await page.keyboard.press('Control+b');
    await page.keyboard.press('ArrowRight');
  } else {
    await page.keyboard.insertText('Temporary draft 临时稿');
  }
}

// The native key often arrives after focus is restored. Dispatch a separate
// DOM event at removal to exercise only the body-targeted gap deterministically.
async function dismissDuringFocusReturn(page, current) {
  await page.evaluate((selector) => {
    const observer = new MutationObserver(() => {
      if (document.querySelector(selector) || document.activeElement !== document.body) return;
      observer.disconnect();
      const event = new KeyboardEvent('keydown', {
        key: 'Escape', bubbles: true, cancelable: true,
      });
      document.body.dispatchEvent(event);
      window.bodyEscape = event.target === document.body && event.defaultPrevented;
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }, popover);
  await current.tap();
  await page.waitForFunction(() => window.bodyEscape);
  await page.locator(mobile).waitFor({ state: 'hidden' });
  await page.waitForFunction((selector) => document.activeElement?.matches(selector), drawer);
}

async function recover(browser, ui, locale, scheme, first, second, edit, failures = 1) {
  const context = await browser.newContext({
    viewport: { width: first, height: 900 },
    hasTouch: true,
    serviceWorkers: 'block',
  });
  let requests = 0;
  const late = edit === 'late';
  const held = (late || edit === 'during') && Promise.withResolvers();
  await context.route('**/*', async (route) => {
    if (new URL(route.request().url()).origin !== base.origin) return route.abort();
    if (isMenu(route.request())) {
      if (++requests <= failures) return route.abort();
      if (held && requests === 2) await held.promise;
    }
    return route.continue();
  });
  const page = await context.newPage();
  page.setDefaultTimeout(8_000);
  const prefix = locale === 'en' ? '' : '/zh-CN';
  await page.goto(`${base.origin}${prefix}/playground?ui=${ui}&scheme=${scheme}#sample`);
  await page.locator(editor).waitFor();
  await page.waitForFunction(([ui, locale, scheme]) => {
    const { dataset, lang } = document.documentElement;
    return history.state?.playgroundEntry && dataset.library === ui &&
      lang === locale && dataset.themeResolved === scheme;
  }, [ui, locale, scheme]);
  const original = await page.locator(desktop).elementHandle();
  const documentNode = await page.locator(editor).elementHandle();
  const initial = await snapshot(page);
  if (edit && !held) await changeDraft(page, edit);
  let before = await snapshot(page);
  assert.equal(before.guarded, !!edit && !held);
  const menu = page.locator(popover);
  const error = menu.locator('[role="alert"]');
  const choices = menu.getByRole('menuitemradio');
  await open(page, first);
  await error.waitFor();
  await close(page, first);
  assert.equal(requests, 1);
  assert.deepEqual(await snapshot(page), before);
  if (late) {
    // Dismiss the drawer before its request finishes. Reopen the original
    // header error and keep it open while the other trigger recovers.
    const pending = page.waitForRequest(isMenu);
    await open(page, second);
    await pending;
    await close(page, second);
    await page.setViewportSize({ width: first, height: 900 });
    await changeDraft(page, 'bold');
    before = await snapshot(page);
    assert(before.guarded);
    await open(page, first);
    const retry = menu.getByRole('menuitem');
    await retry.waitFor();
    await retry.focus();
    const overlay = await menu.elementHandle();
    const finished = page.waitForEvent('requestfinished', isMenu);
    held.resolve();
    await finished;
    await choices.nth(1).waitFor();
    assert(await overlay.evaluate((node) => node.isConnected));
    assert.equal(await error.count(), 0);
    await menu.locator('[role="menuitemradio"]:focus').waitFor();
    assert.equal(await page.locator(drawer).getAttribute('aria-expanded'), 'false');
  } else if (held) {
    // A focus prefetch can outlive the user's interest in the desktop trigger.
    await page.setViewportSize({ width: second, height: 900 });
    const pending = page.waitForRequest(isMenu);
    await page.locator(desktop).focus();
    await pending;
    await changeDraft(page, edit);
    before = await snapshot(page);
    assert(before.guarded);
    const finished = page.waitForEvent('requestfinished', isMenu);
    held.resolve();
    await finished;
    await page.evaluate(() => new Promise((done) =>
      requestAnimationFrame(() => requestAnimationFrame(done))
    ));
    assert(await page.locator(editor).evaluate((node) =>
      node.contains(document.activeElement)
    ));
    assert.equal(await menu.count(), 0);
  }
  if (!late) await open(page, second);
  if (failures > 1) {
    await error.waitFor();
    await close(page, second);
    await open(page, first);
    await error.waitFor();
    assert.equal(requests, 2);
    const retry = menu.getByRole('menuitem');
    const third = page.waitForEvent('requestfailed', isMenu);
    await retry.click();
    await third;
    await error.waitFor();
    assert.equal(requests, 3);
    await retry.click();
    await choices.nth(1).waitFor();
  } else if (!late) {
    const current = menu.getByRole('menuitemradio', { checked: true });
    await current.waitFor();
    assert.equal(await current.innerText(), locale === 'en' ? 'English' : '简体中文');
    if (second === 320) {
      await dismissDuringFocusReturn(page, current);
    } else {
      if (second === 1440) await current.press('Enter');
      else await current.tap();
      await close(page, second, true);
    }
    // Capture transient content as well as the eventual result. Ignore empty positioning nodes.
    await page.evaluate((selector) => {
      window.menuStates = [];
      new MutationObserver(() => {
        const node = document.querySelector(selector);
        if (node?.querySelector('[role="alert"]')) window.menuStates.push('retry');
        if (node?.querySelector('[aria-busy="true"], [data-key="loading"]')) {
          window.menuStates.push('loading');
        }
        if (node?.querySelector('[role="menuitemradio"]')) window.menuStates.push('choices');
      }).observe(document.body, {
        subtree: true, childList: true, attributeFilter: ['aria-busy'],
      });
    }, popover);
    await open(page, first);
    await choices.nth(1).waitFor();
    if (first === 1440) await menu.locator('[role="menuitemradio"]:focus').waitFor();
    assert.deepEqual(await page.evaluate(() => [...new Set(window.menuStates)]), ['choices']);
  }
  assert.deepEqual(await choices.allInnerTexts(), ['English', '简体中文']);
  await close(page, first);
  assert.equal(requests, failures + 1);
  assert(await original.evaluate((node) => node.isConnected));
  assert(await documentNode.evaluate((node) => node.isConnected));
  assert.deepEqual(await snapshot(page), before);
  if (edit) {
    await page.locator(editor).focus();
    await page.keyboard.press('Control+z');
    const undone = await snapshot(page);
    assert.equal(undone.text, initial.text);
    assert.deepEqual(undone.bold, initial.bold);
    await page.keyboard.press('Control+Shift+z');
    assert.deepEqual(await snapshot(page), before);
  }
  if (first === 1440 && edit) {
    await page.locator('.library-switch [aria-pressed="false"]').click();
    const other = ui === 'hero' ? 'shadcn' : 'hero';
    await page.locator(`html[data-library="${other}"]`).waitFor();
    const switched = await snapshot(page);
    assert.equal(switched.text, before.text);
    assert.deepEqual(switched.bold, before.bold);
    assert.equal(switched.entry, before.entry);
    await page.goBack();
    await page.locator(`html[data-library="${ui}"]`).waitFor();
    assert.deepEqual(await snapshot(page), { ...before, length: switched.length });
    assert.equal(requests, failures + 1);
  }
  await context.close();
}

const browser = await launchBrowser({ channel: undefined });
try {
  await recover(browser, 'hero', 'en', 'light', 1440, 390, 'late');
  await recover(browser, 'shadcn', 'zh-CN', 'dark', 1440, 320, 'late');
  await recover(browser, 'hero', 'en', 'light', 1440, 390, 'text');
  await recover(browser, 'hero', 'zh-CN', 'dark', 320, 1440, 'bold');
  await recover(browser, 'shadcn', 'zh-CN', 'light', 1440, 320, 'bold');
  await recover(browser, 'shadcn', 'en', 'dark', 390, 1440, 'during');
  await recover(browser, 'hero', 'en', 'light', 1440, 390, null, 3);
} finally {
  await browser.close();
}
