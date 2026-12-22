import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { assert, launchBrowser, trackErrors } from './support.mjs';

const base = process.env.BASE_URL ?? 'http://127.0.0.1:5273';
const fixture =
  '/@fs' +
  fileURLToPath(new URL('./trigger-menu-fixture.html', import.meta.url));
const output = fileURLToPath(
  new URL('../../artifacts/menu-session/', import.meta.url)
);
mkdirSync(output, { recursive: true });
const browser = await launchBrowser();
const results = [];

async function write(page, value) {
  // The first line: an open menu covers the middle.
  await page.locator('[contenteditable]').click({ position: { x: 24, y: 12 } });
  await page.evaluate((value) => window.fixture.write(value), value);
  await page.locator('[data-editor-menu-kind]').waitFor();
}

async function state(page) {
  return page.evaluate(() => {
    const root = document.querySelector('[contenteditable]');
    const menus = document.querySelectorAll('[data-editor-menu-kind]');
    const active = document.getElementById(
      root.getAttribute('aria-activedescendant')
    );
    return {
      count: menus.length,
      kind: menus[0]?.getAttribute('data-editor-menu-kind'),
      controlled: root.getAttribute('aria-controls') === menus[0]?.id,
      activeOwned: menus[0]?.contains(active),
      selected: active?.getAttribute('aria-selected'),
      focused: document.activeElement === root,
      text: window.fixture.text(),
    };
  });
}

async function verifySharedLifecycle(page, value, kind) {
  const menu = page.locator('[data-editor-menu-kind]');
  await write(page, value);
  const initial = await state(page);
  assert(
    initial.count === 1 && initial.kind === kind,
    `${value}: exactly one menu`
  );
  assert(
    initial.controlled && initial.activeOwned && initial.selected === 'true',
    `${value}: owned ARIA option`
  );
  assert(initial.focused, `${value}: focus remains in editor`);
  await page.locator('[contenteditable]').evaluate((root) => {
    root.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Enter',
        code: 'Enter',
        keyCode: 229,
        isComposing: true,
        bubbles: true,
      })
    );
  });
  assert(
    (await state(page)).text.trim() === value,
    `${value}: IME Enter never accepts a menu item`
  );
  await page.keyboard.press('Escape');
  await menu.waitFor({ state: 'detached' });
  assert(
    (await page.locator('[contenteditable]').getAttribute('aria-controls')) ===
      null,
    `${value}: close clears ARIA`
  );
  await page.keyboard.press('ArrowRight');
  assert(
    (await menu.count()) === 0,
    `${value}: unchanged dismissed match stays closed`
  );
  await verifyDismissSources(page, value);
  return initial;
}

async function verifyDismissSources(page, value) {
  const menu = page.locator('[data-editor-menu-kind]');
  await write(page, value);
  // The menu leaves when the text moves away under it.
  for (const [type, space] of [
    ['resize', '12px'],
    ['scroll', '0px'],
  ]) {
    await page.evaluate(
      ([event, top]) => {
        document.body.style.paddingTop = top;
        window.dispatchEvent(new Event(event));
      },
      [type, space]
    );
    await menu.waitFor({ state: 'detached' });
    await write(page, value);
  }
  await page.mouse.click(3, 460);
  await menu.waitFor({ state: 'detached' });
  assert((await state(page)).focused, `${value}: outside click retains focus`);
  await write(page, value);
  await page.locator('#after').focus();
  await menu.waitFor({ state: 'detached' });
  await write(page, value);
  await page.locator('[contenteditable]').evaluate((root) => {
    root.dispatchEvent(
      new CompositionEvent('compositionstart', { bubbles: true })
    );
  });
  await menu.waitFor({ state: 'detached' });
  await page.locator('[contenteditable]').evaluate((root) => {
    root.dispatchEvent(
      new CompositionEvent('compositionend', { data: '', bubbles: true })
    );
  });
}

async function verifyAsyncSwitch(page) {
  for (const value of ['/h2', '@Mi', 'rel']) {
    await write(page, '$pending');
    await write(page, value);
    const current = await state(page);
    const aborted = await page.evaluate(async () => {
      const request = window.fixture.requests.at(-1);
      request.resolve([{ title: 'Stale', command() {} }]);
      await Promise.resolve();
      return request.signal.aborted;
    });
    assert(aborted, `${value}: switch aborts custom request`);
    const after = await state(page);
    assert(
      after.kind === current.kind && after.activeOwned && after.text === value,
      `${value}: stale result cannot replace built-in`
    );
    await page.keyboard.press('Escape');
  }
  await write(page, '$ime');
  await page.locator('[contenteditable]').evaluate((root) => {
    root.dispatchEvent(
      new CompositionEvent('compositionstart', { bubbles: true })
    );
  });
  const aborted = await page.evaluate(async () => {
    const request = window.fixture.requests.at(-1);
    request.resolve([{ title: 'Late', command() {} }]);
    await Promise.resolve();
    return request.signal.aborted;
  });
  assert(
    aborted && (await page.locator('[data-editor-menu-kind]').count()) === 0,
    'composition aborts async session'
  );
}

try {
  for (const width of [390, 1296]) {
    const context = await browser.newContext({
      viewport: { width, height: 640 },
    });
    const page = await context.newPage();
    const errors = trackErrors(page);
    await page.goto(base + fixture, { waitUntil: 'networkidle' });
    await page.locator('[contenteditable]').waitFor();
    for (const [query, kind] of [
      ['/h2', 'slash'],
      ['@Mi', 'suggestion'],
      ['rel', 'suggestion'],
      [':wave', 'suggestion'],
      ['#1', 'custom'],
    ]) {
      const initial = await verifySharedLifecycle(page, query, kind);
      results.push({ width, query, initial });
    }
    await verifyAsyncSwitch(page);
    await page.screenshot({ path: output + `session-${width}.png` });
    assert(errors.length === 0, `browser errors: ${errors.join('; ')}`);
    await context.close();
  }
  writeFileSync(
    output + 'results.json',
    JSON.stringify({ base, cases: results }, null, 2)
  );
  process.stdout.write(
    `Passed ${results.length} shared menu lifecycle cases and async/IME switches\n`
  );
} finally {
  await browser.close();
}
