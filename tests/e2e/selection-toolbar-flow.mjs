/**
 * The default selection toolbar in the situations people meet while writing.
 * BASE_URL=http://localhost:5293 node tests/e2e/selection-toolbar-flow.mjs
 */
import { fileURLToPath } from 'node:url';
import { assert, launchBrowser, trackErrors } from './support.mjs';

const base = process.env.BASE_URL ?? 'http://127.0.0.1:5273';
const fixture =
  '/@fs' +
  fileURLToPath(new URL('./selection-toolbar-fixture.html', import.meta.url));
const OPEN = '[data-editor-floating-toolbar][data-state="open"]';

async function openFixture(browser, query = '', options = {}) {
  const context = await browser.newContext({
    viewport: { width: 1000, height: 700 },
    ...options,
  });
  const page = await context.newPage();
  const errors = trackErrors(page);
  await page.goto(`${base}${fixture}?${query}`);
  const editor = page.locator('[contenteditable]').first();
  await editor.waitFor();
  await page.waitForTimeout(400);
  return { page, editor, errors, toolbar: page.locator(OPEN) };
}

const tags = (editor) =>
  editor.evaluate((root) =>
    [...root.children].slice(0, 3).map((block) => block.tagName)
  );
const selected = (page) => page.evaluate(() => getSelection().toString());

async function selectLine(page, editor, index = 0) {
  await editor.locator('p').nth(index).click();
  await page.keyboard.press('Home');
  await page.keyboard.press('Shift+End');
  await page.waitForTimeout(300);
}

async function acrossBlocks({ page, editor, toolbar }) {
  await selectLine(page, editor);
  await page.keyboard.press('Shift+ArrowDown');
  await page.keyboard.press('Shift+ArrowDown');
  await page.keyboard.press('Shift+End');
  await page.waitForTimeout(250);
  const before = await selected(page);
  assert(before.split('\n').filter(Boolean).length === 3, 'three selected');
  await toolbar.getByRole('button', { name: /^Block type/ }).click();
  await page.getByRole('menuitemradio', { name: 'Heading 2' }).click();
  await page.waitForTimeout(250);
  assert((await tags(editor)).join() === 'H2,H2,H2', 'all blocks convert');
  const words = (text) => text.split(/\s+/).join(' ');
  assert(words(await selected(page)) === words(before), 'selection stays');
  await page.keyboard.press('Control+z');
  assert((await tags(editor)).join() === 'P,P,P', 'one undo restores all');
}

async function fiveChanges({ page, editor }) {
  await selectLine(page, editor);
  const seen = [await tags(editor)];
  for (const key of ['1', '2', '3', '4', '0']) {
    await page.keyboard.press(`Control+Alt+${key}`);
    await page.waitForTimeout(60);
    seen.push(await tags(editor));
  }
  assert(
    seen.map(([first]) => first).join() === 'P,H1,H2,H3,H4,P',
    `five changes: ${seen.map(([first]) => first)}`
  );
  for (const expected of seen.slice(0, -1).reverse()) {
    await page.keyboard.press('Control+z');
    await page.waitForTimeout(60);
    const now = await tags(editor);
    assert(now.join() === expected.join(), `undo to ${expected}, got ${now}`);
  }
}

async function insideTable({ page, editor, toolbar }) {
  await editor.locator('td, th').first().click();
  await page.keyboard.type('Cell text');
  await page.keyboard.press('Shift+Home');
  await page.waitForTimeout(300);
  await toolbar.waitFor();
  await page.keyboard.press('Control+Alt+2');
  await page.waitForTimeout(150);
  const cell = editor.locator('td, th').first();
  assert((await cell.locator('h2').count()) === 1, 'heading inside a cell');
  assert((await editor.locator('table').count()) === 1, 'the table stays');

  const last = editor.locator('td, th').last();
  await last.click();
  await page.keyboard.type('More');
  await cell.hover();
  await page.mouse.down();
  await last.hover();
  await page.mouse.up();
  await page.waitForTimeout(400);
  await toolbar.waitFor();
  const button = (name) => toolbar.getByRole('button', { name });
  assert((await button(/^Block type/).count()) === 0, 'cells: no block type');
  assert((await button(/^Link/).count()) === 0, 'cells: no link');
  await button(/^Bold/).click();
  await page.waitForTimeout(150);
  const bold = editor.locator('table').locator('strong, b');
  assert((await bold.count()) === 2, 'bold in every selected cell');
  await button(/^Bold/).click();
  await page.waitForTimeout(150);
  assert((await bold.count()) === 0, 'bold leaves every selected cell');
}

/** At the edges and while scrolling it never covers the words. */
async function edges({ page, editor, toolbar }) {
  const clear = async (label) => {
    const bar = await toolbar.boundingBox();
    const line = await page.evaluate(() => {
      const rect = getSelection().getRangeAt(0).getBoundingClientRect();
      return { top: rect.top, bottom: rect.bottom };
    });
    const { height } = page.viewportSize();
    assert(bar && bar.y >= 0 && bar.y + bar.height <= height, `${label}: on`);
    assert(
      bar.y + bar.height <= line.top + 1 || bar.y >= line.bottom - 1,
      `${label}: covers the text`
    );
    return bar.y > line.top ? 'below' : 'above';
  };
  await selectLine(page, editor);
  assert((await clear('top')) === 'below', 'opens below at the top edge');
  await editor.locator('p').nth(16).scrollIntoViewIfNeeded();
  await selectLine(page, editor, 16);
  await clear('lower edge');
  await page.mouse.move(500, 400);
  for (let step = 0; step < 6; step += 1) {
    await page.mouse.wheel(0, 40);
    await page.waitForTimeout(120);
    if (await toolbar.count()) await clear(`scroll ${step}`);
  }
}

/** Half the CSS width is what a 200% browser zoom leaves. */
async function zoomed({ page, editor, toolbar }) {
  await selectLine(page, editor);
  const box = await toolbar.boundingBox();
  assert(box.x >= 0 && box.x + box.width <= 500, 'fits at 200%');
  await toolbar.getByRole('button', { name: /^More/ }).click();
  await page.getByRole('menu').waitFor();
  const extra = await page.evaluate(
    () => document.documentElement.scrollWidth - innerWidth
  );
  assert(extra <= 0, `overflow at 200%: ${extra}`);
}

async function composing({ page, editor, toolbar }) {
  await selectLine(page, editor);
  const client = await page.context().newCDPSession(page);
  await client.send('Input.imeSetComposition', {
    text: 'ni',
    selectionStart: 0,
    selectionEnd: 2,
  });
  await page.waitForTimeout(250);
  assert((await toolbar.count()) === 0, 'hidden while composing');
  await client.send('Input.insertText', { text: '你好' });
  await page.waitForTimeout(100);
  const text = await editor.locator('p').first().innerText();
  assert(text.trim() === '你好', `composed text: ${text}`);
}

async function rightToLeft({ page, editor, toolbar }) {
  await selectLine(page, editor);
  await toolbar.waitFor();
  await page.keyboard.press('Alt+F10');
  const at = () =>
    page.evaluate(() => document.activeElement.getBoundingClientRect().left);
  const first = await at();
  await page.keyboard.press('ArrowLeft');
  assert((await at()) < first, 'ArrowLeft goes to the next control');
  await page.keyboard.press('Escape');
  assert(
    await editor.evaluate((root) => root === document.activeElement),
    'Escape returns to the text'
  );
}

async function readOnly({ page, editor, toolbar }) {
  await editor.locator('p').first().click({ clickCount: 3 });
  await page.waitForTimeout(400);
  assert((await selected(page)).trim().length > 0, 'text can be selected');
  assert((await toolbar.count()) === 0, 'no toolbar when read-only');
  await page.keyboard.press('Control+Alt+1');
  assert((await tags(editor))[0] === 'P', 'shortcut changes nothing');
}

const cases = [
  [acrossBlocks],
  [fiveChanges],
  [insideTable, 'table'],
  [edges, 'long&pad=0'],
  [zoomed, '', { viewport: { width: 500, height: 350 }, deviceScaleFactor: 2 }],
  [composing],
  [rightToLeft, 'dir=rtl'],
  [readOnly, 'readonly'],
];

const browser = await launchBrowser();
try {
  const results = await Promise.allSettled(
    cases.map(async ([run, query, options]) => {
      const fixturePage = await openFixture(browser, query, options);
      await run(fixturePage);
      assert(fixturePage.errors.length === 0, fixturePage.errors.join('\n'));
    })
  );
  results.forEach(({ status, reason }, index) => {
    const detail = reason ? String(reason).slice(0, 400) : '';
    console.log(
      status === 'fulfilled' ? 'PASS' : 'FAIL',
      cases[index][0].name,
      detail
    );
  });
  assert(
    results.every(({ status }) => status === 'fulfilled'),
    'cases failed'
  );
} finally {
  await browser.close();
}
