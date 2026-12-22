import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  assert,
  checkOverflow,
  launchBrowser,
  trackErrors,
} from './support.mjs';

const base = process.env.BASE_URL ?? 'http://127.0.0.1:5273';
const fixture =
  '/@fs' +
  fileURLToPath(new URL('./trigger-menu-fixture.html', import.meta.url));
const output = fileURLToPath(
  new URL('../../artifacts/trigger-menus/', import.meta.url)
);
mkdirSync(output, { recursive: true });
const browser = await launchBrowser();
const report = [];

async function current(page) {
  return page.evaluate(() => {
    const root = document.querySelector('[contenteditable]');
    const list = document.querySelector('[data-editor-suggestion-menu]');
    const active = document.getElementById(
      root.getAttribute('aria-activedescendant')
    );
    const rect = list?.getBoundingClientRect();
    return {
      text: window.fixture.text(),
      focused: document.activeElement === root,
      controls: root.getAttribute('aria-controls'),
      listId: list?.id,
      label: list?.getAttribute('aria-label'),
      active: active?.textContent,
      activeTitle: active?.querySelector('span')?.firstChild?.textContent,
      selected: active?.getAttribute('aria-selected'),
      left: rect?.left,
      right: rect?.right,
      height: rect?.height,
      viewport: window.innerWidth,
      scrollTop: list?.scrollTop,
    };
  });
}

async function replace(page, value) {
  const editor = page.locator('[contenteditable]');
  // The first line: an open menu covers the middle.
  await editor.click({ position: { x: 24, y: 12 } });
  await page.keyboard.press('Control+a');
  await page.keyboard.type(value);
  // Lexical's built-in typeahead commits its selection and replacement range after render.
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve))
      )
  );
  return editor;
}

async function keyboardAndScroll(page, menu, width) {
  await replace(page, '#');
  await menu.waitFor();
  const initial = await current(page);
  assert(
    initial.focused && initial.controls === initial.listId,
    'editor controls the open menu'
  );
  assert(
    initial.label === 'Trigger choices' && initial.selected === 'true',
    'localized label and selection'
  );
  assert(
    initial.left >= 0 && initial.right <= width && initial.height <= 181,
    'menu fits viewport and maxHeight'
  );
  for (let i = 0; i < 31; i += 1) await page.keyboard.press('ArrowDown');
  const last = await current(page);
  assert(
    last.active.startsWith('Topic 31') && last.scrollTop > 0 && last.focused,
    'keyboard scroll retains focus'
  );
  await menu.hover();
  await page.mouse.wheel(0, -100);
  await page.waitForFunction(
    (before) =>
      document.querySelector('[data-editor-suggestion-menu]')?.scrollTop <
      before,
    last.scrollTop
  );
  assert(await menu.isVisible(), 'internal wheel keeps menu open');
  await page.screenshot({ path: output + `menu-${width}.png` });
  const beforeSelect = await current(page);
  await page.keyboard.press('Enter');
  await menu.waitFor({ state: 'detached' });
  const inserted = await current(page);
  assert(
    inserted.text === beforeSelect.activeTitle && inserted.focused,
    'Enter removes trigger and inserts highlighted command'
  );
  await page.keyboard.press('Control+z');
  await page.waitForFunction(() => window.fixture.text() === '#');
  report.push({ width, scenario: 'keyboard-aria-scroll-undo', initial, last });
}

async function pointerAndDismiss(page, menu, width) {
  await replace(page, '#0');
  await menu.getByRole('option').first().waitFor();
  await menu.getByRole('option').first().click();
  await menu.waitFor({ state: 'detached' });
  assert(
    (await current(page)).text === 'Topic 0',
    'click selects initially highlighted option'
  );
  assert((await current(page)).focused, 'click keeps editor focus');
  await replace(page, '#absent');
  await menu.getByText('Nothing found').waitFor();
  assert(!(await current(page)).active, 'empty menu has no active descendant');
  await page.keyboard.press('Escape');
  await menu.waitFor({ state: 'detached' });
  await page.keyboard.press('ArrowLeft');
  await menu.waitFor();
  await page.keyboard.press('Escape');
  await replace(page, '#');
  await menu.waitFor();
  await page.mouse.click(width - 3, 470);
  await menu.waitFor({ state: 'detached' });
  assert(
    (await current(page)).focused,
    'outside non-focusable click keeps focus'
  );
  await replace(page, '#1');
  await menu.waitFor();
  await page.evaluate(() => window.scrollBy(0, 100));
  await menu.waitFor({ state: 'detached' });
  assert((await current(page)).focused, 'outside scroll keeps focus');
  await page.evaluate(() => window.scrollTo(0, 0));
  report.push({ width, scenario: 'pointer-empty-dismiss' });
}

async function asyncAndGating(page, menu, width) {
  await replace(page, '$a');
  await page.keyboard.type('b');
  await page.evaluate(() => window.fixture.resolve('ab', ['New']));
  await menu.getByText('New', { exact: true }).waitFor();
  await page.evaluate(async () => {
    window.fixture.resolve('a', ['Old']);
    await Promise.resolve();
  });
  assert(
    (await menu.innerText()) === 'New',
    'old async response cannot replace new results'
  );
  await page.keyboard.press('Enter');
  await menu.waitFor({ state: 'detached' });
  const selection = await page.evaluate(() => window.fixture.selections.at(-1));
  assert(
    selection.query === 'ab' && selection.before === '',
    'onSelect receives clean document and query'
  );
  await replace(page, '$closed');
  await page.keyboard.press('Escape');
  await page.evaluate(async () => {
    window.fixture.resolve('closed', ['Closed']);
    await Promise.resolve();
  });
  assert(
    (await menu.count()) === 0,
    'dismissed async request cannot reopen menu'
  );
  await verifyGating(page, menu);
  report.push({
    width,
    scenario: 'async-race-selection-readonly-disabled',
    selection,
  });
}

async function verifyGating(page, menu) {
  await replace(page, '$readonly');
  await page.evaluate(() => window.fixture.setReadOnly(true));
  await page.locator('[contenteditable="false"]').waitFor();
  await menu.waitFor({ state: 'detached' });
  assert(
    await page.evaluate(() => window.fixture.requests.at(-1).signal.aborted),
    'readOnly aborts pending query'
  );
  await page.evaluate(() => window.fixture.setReadOnly(false));
  await page.locator('[contenteditable="true"]').waitFor();
  await replace(page, '#');
  await menu.waitFor();
  await page.evaluate(() => window.fixture.setDisabled(true));
  await menu.waitFor({ state: 'detached' });
  await page.evaluate(() => window.fixture.setDisabled(false));
}

async function builtinsAndTab(page, menu, width) {
  await replace(page, '@Mi');
  await page.getByRole('option', { name: 'Mina', exact: true }).waitFor();
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.fixture.text() === '@Mina ');
  assert(
    (await current(page)).text === '@Mina ',
    'built-in mentions still insert tokens'
  );
  await replace(page, 'rel');
  await page
    .getByRole('option', { name: 'release notes', exact: true })
    .waitFor();
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.fixture.text() === 'release notes');
  assert(
    (await current(page)).text === 'release notes',
    'built-in completions still work'
  );
  await replace(page, '/h2');
  await page.locator('[data-editor-slash-menu]').waitFor();
  await page.keyboard.press('Enter');
  assert(
    (await page.locator('[contenteditable] h2').count()) === 1,
    'built-in slash still inserts headings'
  );
  await replace(page, '::');
  await menu.getByRole('option', { name: /^Double colon/ }).waitFor();
  await page.keyboard.press('Enter');
  assert(
    (await current(page)).text === 'Double colon',
    'literal multicharacter trigger replaces entire match'
  );
  await page.evaluate(() => window.fixture.setCustomSlash(true));
  await replace(page, '/');
  await menu.getByRole('option', { name: /^Custom slash/ }).waitFor();
  assert(
    (await page.locator('[data-editor-slash-menu]').count()) === 0,
    'custom slash replaces built-in menu'
  );
  await page.keyboard.press('Escape');
  await verifyTab(page, menu);
  report.push({ width, scenario: 'builtins-custom-slash-multichar-tab' });
}

async function verifyTab(page, menu) {
  await replace(page, '#');
  await menu.waitFor();
  await page.keyboard.press('Shift+Tab');
  await menu.waitFor({ state: 'detached' });
  assert(
    (await page.locator('[role=option]:focus').count()) === 0,
    'Shift+Tab never focuses an option'
  );
  await replace(page, '#1');
  await menu.waitFor();
  await page.keyboard.press('Tab');
  await menu.waitFor({ state: 'detached' });
  assert(
    (await page.locator('[role=option]:focus').count()) === 0,
    'Tab never focuses an option'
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
    const menu = page.locator('[data-editor-suggestion-menu]');
    await keyboardAndScroll(page, menu, width);
    await pointerAndDismiss(page, menu, width);
    await asyncAndGating(page, menu, width);
    await builtinsAndTab(page, menu, width);
    await checkOverflow(page, `trigger menus at ${width}`);
    assert(errors.length === 0, `browser errors: ${errors.join('; ')}`);
    await context.close();
  }
  writeFileSync(
    output + 'results.json',
    JSON.stringify({ base, cases: report }, null, 2)
  );
  process.stdout.write(
    `Passed ${report.length} trigger menu E2E cases; artifacts in ${output}\n`
  );
} finally {
  await browser.close();
}
