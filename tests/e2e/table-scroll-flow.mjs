/** The header and the first column of a long table while it scrolls. */
import { assert } from './support.mjs';
import {
  assertEqual,
  boxOf,
  choose,
  click,
  engine,
  hover,
  launchEngine,
  openGrip,
  openTables,
  read,
  saved,
  settle,
  undo,
} from './table-tools-support.mjs';

const browser = await launchEngine();
const passed = [];
const step = (name) => passed.push(name);
const near = (a, b, by = 1) => Math.abs(a - b) <= by;

/** Scrolls the page, or the document when it has a height of its own. */
const scrollTo = async (page, top) => {
  await page.evaluate((y) => {
    const root = document.querySelector('[role=textbox]');
    const own = root.closest('[data-editor-scroll]');
    const isPage = own.scrollHeight <= own.clientHeight + 1;
    (isPage ? document.scrollingElement : own).scrollTop = y;
  }, top);
  await settle(page);
};
const sideways = async (page, left) => {
  await page.evaluate((x) => {
    const table = document.querySelector('[role=textbox] table');
    table.parentElement.scrollLeft = x;
  }, left);
  await settle(page);
};

/** The shown copy next to the header it stands for. */
const pinned = (page) =>
  page.evaluate(() => {
    const host = document.querySelector('[data-table-pinned]:not([hidden])');
    if (!host) return null;
    const lefts = (cells) =>
      [...cells].map((cell) => Math.round(cell.getBoundingClientRect().left));
    const root = document.querySelector('[role=textbox]');
    const own = root.closest('[data-editor-scroll]').getBoundingClientRect();
    const { top, height } = host.getBoundingClientRect();
    const toolbar = document.querySelector('[data-editor-head]');
    return {
      top,
      height,
      start: Math.max(0, own.top, toolbar.getBoundingClientRect().bottom),
      text: [...host.querySelectorAll('th')].map((cell) => cell.textContent),
      copy: lefts(host.querySelectorAll('th')),
      real: lefts(root.querySelectorAll('th')),
    };
  });

async function checkHeader(query, name) {
  const { page, errors, context } = await openTables(browser, { query });
  assertEqual(await pinned(page), null, 'shown before the page scrolls');
  const before = await boxOf(page, 'Task 30');
  await scrollTo(page, 600);
  const head = await pinned(page);
  assert(head, 'no header after scrolling');
  assert(near(head.top, head.start), `header at ${head.top}`);
  assertEqual(head.copy, head.real, 'columns of the copy');
  assertEqual(head.text[1], 'Owner', 'text of the copy');
  const after = await boxOf(page, 'Task 30');
  assert(near(before.y - after.y, 600), 'the header moved the rows');
  await sideways(page, 130);
  const moved = await pinned(page);
  assertEqual(moved.copy, moved.real, 'columns after scrolling sideways');
  await scrollTo(page, 0);
  assertEqual(await pinned(page), null, 'still shown at the top');
  await context.close();
  assertEqual(errors, [], 'errors');
  step(`the header stays, ${name}`);
}

async function checkEnd() {
  const { page, context } = await openTables(browser, {
    query: { size: '30x4', box: '420px' },
  });
  // Room to scroll the whole table out of the box.
  await page.evaluate(() => {
    document.querySelector('[role=textbox]').style.paddingBottom = '600px';
  });
  await scrollTo(page, 300);
  const { start } = await pinned(page);
  const last = await boxOf(page, 'Task 29');
  // The last row is half gone, and pushes the header away.
  await scrollTo(page, 300 + last.y + last.height - start - 20);
  const { top, height } = await pinned(page);
  const row = await boxOf(page, 'Task 29');
  assert(near(top, start), `header at ${top}`);
  assert(near(top + height, row.y + row.height, 2), 'leaves a gap');
  await scrollTo(page, 300 + last.y + last.height - start + 5);
  assertEqual(await pinned(page), null, 'the header outlives the table');
  step('the end of the table takes the header along');
  await context.close();
}

/** The caret line in the window, and the end of what covers the text. */
const caret = (page) =>
  page.evaluate(() => {
    const at = getSelection().anchorNode;
    const cell = (at instanceof Element ? at : at.parentElement).closest(
      'td, th'
    );
    const host = document.querySelector('[data-table-pinned]:not([hidden])');
    const { top, left } = cell.getBoundingClientRect();
    return {
      text: cell.textContent,
      top,
      left,
      covered: host ? host.getBoundingClientRect().bottom : 0,
    };
  });

async function checkCaret() {
  const { page, context } = await openTables(browser, {
    query: { size: '40x4', box: '420px' },
  });
  await scrollTo(page, 900);
  await click(page, 'Owner 20');
  for (let i = 0; i < 9; i++) {
    await page.keyboard.press('ArrowUp');
    await settle(page);
  }
  await settle(page);
  const at = await caret(page);
  assertEqual(at.text, 'Owner 11', 'cell of the caret');
  assert(at.covered > 0, 'the header is gone');
  assert(at.top + 8 >= at.covered, 'the header covers the caret');
  step('the caret stays clear of the header');

  await page.locator('[data-table-pinned] th', { hasText: 'Due' }).click();
  await settle(page);
  await settle(page);
  assertEqual((await caret(page)).text, 'Due', 'caret after a click');
  await page.keyboard.type('!');
  await settle(page);
  assertEqual((await read(page))[0][2], 'Due!', 'typing goes to the header');
  step('a click on the header edits it');
  await context.close();
}

async function checkFrozen(query, name) {
  const { page, errors, context } = await openTables(browser, {
    query: { size: '40x14', box: '420px', reader: 1, ...query },
  });
  const isRtl = query.dir === 'rtl';
  const [first, second] = (await read(page))[1];
  await openGrip(page, first, 'column');
  await choose(page, 'Freeze first column');
  assertEqual((await saved(page)).frozenColumnCount, 1, 'saved');
  // The scrollbar of the page is back once the menu is gone.
  await page.getByRole('menu').first().waitFor({ state: 'detached' });
  await settle(page);
  const home = await boxOf(page, first);
  await sideways(page, isRtl ? -400 : 400);
  const now = await boxOf(page, first);
  assert(near(now.x, home.x), `the column moved ${now.x - home.x}px`);
  assert(!near((await boxOf(page, second)).x, home.x, 100), 'nothing scrolled');
  await context.close();
  assertEqual(errors, [], 'errors');
  step(`the first column stays, ${name}`);
}

async function checkFrozenTools() {
  const { page, context } = await openTables(browser, {
    query: { size: '40x14', box: '420px', reader: 1 },
  });
  await openGrip(page, 'Task 1', 'column');
  await choose(page, 'Freeze first column');
  await sideways(page, 300);
  for (const [text, column] of [
    ['Task 2', 1],
    ['Status 2', 5],
  ]) {
    await hover(page, text);
    const cell = await boxOf(page, text);
    const grip = page.locator('[data-table-grip=column]');
    const { x, width } = await grip.boundingBox();
    assert(
      near(x + width / 2, cell.x + cell.width / 2, 2),
      `handle of ${text} is off`
    );
    const name = await grip.locator('button').getAttribute('aria-label');
    assertEqual(name, `Actions for column ${column}`, 'name of the handle');
  }
  step('handles know which column is under the pointer');

  await click(page, 'Status 2');
  await page.keyboard.press('Home');
  for (let i = 0; i < 2; i++) await page.keyboard.press('Shift+Tab');
  await settle(page);
  await settle(page);
  const { text, left } = await caret(page);
  assertEqual(text, 'Due 2', 'cell of the caret');
  const frozen = await boxOf(page, 'Task 2');
  assert(left + 1 >= frozen.x + frozen.width, 'the column covers the cell');
  step('the caret stays clear of the first column');

  const reader = await page.evaluate(() => {
    const table = document.querySelector('#reader table');
    const cell = table.rows[3].cells[0];
    const before = cell.getBoundingClientRect().left;
    table.parentElement.scrollLeft = 200;
    return [before, cell.getBoundingClientRect().left];
  });
  assert(near(reader[0], reader[1]), 'the reader lets the column go');
  step('the reader keeps the column too');

  await undo(page);
  assertEqual((await saved(page)).frozenColumnCount, undefined, 'undo');
  step('one undo step');
  await context.close();
}

/** The end of the header that stays, once the first column is frozen. */
async function openFrozen(query) {
  const { page, context } = await openTables(browser, {
    query: { size: '40x14', ...query },
  });
  await openGrip(page, 'Task 1', 'column');
  await choose(page, 'Freeze first column');
  await scrollTo(page, 500);
  await page.waitForTimeout(400);
  const { top, height } = await pinned(page);
  return { page, context, top, end: top + height };
}

async function checkToolbar(query, name) {
  const { page, context, end } = await openFrozen(query);
  const toolbar = page.locator(
    '[data-editor-floating-toolbar][data-state="open"]'
  );
  const { y } = await toolbar.boundingBox();
  assert(y >= end, `the toolbar at ${y} covers the header`);
  step(`the toolbar leaves the header free, ${name}`);
  await context.close();
}

async function checkFind() {
  const { page, context, top, end } = await openFrozen({
    box: '520px',
    find: 1,
  });
  const row = await boxOf(page, 'Owner 14');
  await scrollTo(page, 500 + row.y + 10 - top);
  await sideways(page, 150);
  await click(page, 'Status 20');
  await page.keyboard.press('Control+f');
  const field = page.getByRole('textbox', { name: 'Find', exact: true });
  await field.fill('Owner 14');
  await page.waitForTimeout(500);
  const match = await boxOf(page, 'Owner 14');
  const first = await boxOf(page, 'Task 14');
  assert(match.y >= end, 'the header covers the match');
  assert(match.x + 1 >= first.x + first.width, 'the column covers the match');
  step('a match shows beside the header and the column');
  await context.close();
}

/** The tools lie on top of the table, and must not hold the wheel back. */
async function checkWheel() {
  const { page, context } = await openTables(browser, {
    query: { size: '40x14' },
  });
  const left = () =>
    page.evaluate(
      () =>
        document.querySelector('[role=textbox] table').parentElement.scrollLeft
    );
  for (const tool of ['resize', 'grip=column', 'grip=row']) {
    await sideways(page, 0);
    await hover(page, 'Owner 2');
    const cell = await boxOf(page, 'Owner 2');
    if (tool === 'resize')
      await page.mouse.move(cell.x + cell.width, cell.y + 20);
    const target = page.locator(`[data-table-${tool}]`);
    const { x, y, width, height } = await target.boundingBox();
    const at = tool === 'resize' ? cell.y + 20 : y + height / 2;
    await page.mouse.move(x + width / 2, at);
    await page.mouse.wheel(60, 0);
    await page.waitForTimeout(300);
    assertEqual(Math.round(await left()), 60, `wheel over ${tool}`);
    await page.mouse.move(5, 5);
    await page.waitForTimeout(300);
  }
  step('the wheel scrolls the table from its tools too');
  await context.close();
}

async function checkReadOnly() {
  const { page, context } = await openTables(browser, {
    query: { size: '40x4', readonly: 1, editors: 2 },
  });
  await scrollTo(page, 700);
  assertEqual(
    await page.locator('[data-table-pinned]:not([hidden])').count(),
    1,
    'headers of two documents'
  );
  const inside = page.locator('[data-table-pinned] :is([tabindex="0"], th)');
  assert((await inside.count()) === 4, 'something in the copy takes the focus');
  step('read-only, and only the document on screen');
  await context.close();
}

const checks = {
  page: () => checkHeader({ size: '40x10' }, 'in a page that scrolls'),
  bar: () =>
    checkHeader({ size: '40x10', toolbar: 1 }, 'below a toolbar that stays'),
  box: () =>
    checkHeader({ size: '40x10', box: '520px', toolbar: 1 }, 'in a box'),
  low: () =>
    checkHeader({ size: '40x10', box: '260px', low: 1 }, 'low in the window'),
  end: checkEnd,
  caret: checkCaret,
  frozen: () => checkFrozen({}, 'left to right'),
  rtl: () => checkFrozen({ dir: 'rtl' }, 'right to left'),
  tools: checkFrozenTools,
  wheel: checkWheel,
  toolbar: () => checkToolbar({}, 'in a page that scrolls'),
  boxed: () => checkToolbar({ box: '520px' }, 'in a box'),
  find: checkFind,
  readonly: checkReadOnly,
};
let failures = 0;
await Promise.all(
  Object.entries(checks).map(async ([name, check]) => {
    try {
      await check();
    } catch (error) {
      failures++;
      console.log(`FAIL ${name}: ${String(error.message).slice(0, 500)}`);
    }
  })
);
console.log(JSON.stringify({ engine, passed, failures }, null, 2));
await browser.close();
process.exit(failures ? 1 : 0);
