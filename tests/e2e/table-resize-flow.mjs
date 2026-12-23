/** Column widths by pointer, double click and keys, in a real browser. */
import { assert } from './support.mjs';
import {
  assertEqual,
  boxOf,
  choose,
  edges,
  engine,
  hover,
  launchEngine,
  openGrip,
  openTables,
  press,
  saved,
  settle,
  undo,
} from './table-tools-support.mjs';

const browser = await launchEngine();
const near = (a, b, by = 1) => Math.abs(a - b) <= by;
const passed = [];
const step = (name) => passed.push(name);

async function checkDrag() {
  const { page, load, errors, context } = await openTables(browser);
  const before = await edges(page);
  const { y, height } = await boxOf(page, 'Owner 2');
  const at = { x: before[2], y: y + height / 2 };
  let worst = 0;
  await press(page, at);
  for (const x of [at.x + 7, at.x + 31, at.x + 90, at.x + 55, at.x - 40]) {
    await page.mouse.move(x, at.y);
    await settle(page);
    const now = await edges(page);
    worst = Math.max(worst, Math.abs(now[2] - x));
    assert(
      near(now[0], before[0]) && near(now.at(-1), before.at(-1)),
      'table moved'
    );
    const line = await page.locator('[data-table-resize]').boundingBox();
    assert(near(line.x + line.width / 2, now[2]), 'the line left the edge');
  }
  assert(worst <= 1, `edge is ${worst}px from the pointer`);
  const during = await edges(page);
  assertEqual((await saved(page)).colWidths, undefined, 'saved while dragging');
  await page.mouse.up();
  await settle(page);
  assertEqual(await edges(page), during, 'widths after release');
  step(`edge stays within ${worst.toFixed(1)}px of the pointer`);
  await page.evaluate(() => window.tables.keep());
  await load({ keep: 1 });
  assertEqual(await edges(page), during, 'widths after reload');
  step('same widths after release and after a reload');
  await context.close();
  assertEqual(errors, [], 'errors');
}

async function checkUndo() {
  const { page, context } = await openTables(browser);
  const before = await edges(page);
  const { y, height } = await boxOf(page, 'Owner 2');
  const at = { x: before[1], y: y + height / 2 };
  await press(page, at, { x: at.x + 60, y: at.y });
  await page.mouse.up();
  await settle(page);
  await undo(page);
  assertEqual(await edges(page), before, 'one undo brings the widths back');
  assertEqual((await saved(page)).colWidths, undefined, 'no widths are left');
  await press(page, at, { x: at.x + 60, y: at.y });
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await settle(page);
  assertEqual(await edges(page), before, 'Escape gives the drag up');
  step('one undo step, and Escape gives up');
  await context.close();
}

async function checkEnds() {
  const { page, context } = await openTables(browser);
  const before = await edges(page);
  const { y, height } = await boxOf(page, 'Budget 2');
  const end = { x: before.at(-1) - 1, y: y + height / 2 };
  await press(page, end, { x: end.x - 150, y: end.y });
  await page.mouse.up();
  await settle(page);
  const short = await edges(page);
  assert(
    near(short.at(-1), before.at(-1) - 150, 2),
    'the table did not get shorter'
  );
  assertEqual(
    (await saved(page)).$?.blockOptions,
    { fitContent: true },
    'fit is saved'
  );
  const back = { x: short.at(-1) - 1, y: end.y };
  await press(page, back, { x: back.x + 147, y: end.y });
  await page.mouse.up();
  await settle(page);
  assert(
    near((await edges(page)).at(-1), before.at(-1)),
    'the end did not snap'
  );
  assertEqual(
    (await saved(page)).$?.blockOptions,
    { fitContent: false },
    'full width again'
  );
  step('the end of the table can move, and snaps to the page');
  await context.close();
}

async function checkFit() {
  const { page, context } = await openTables(browser);
  const before = await edges(page);
  const { y, height } = await boxOf(page, 'Owner 2');
  await page.mouse.move(before[1], y + height / 2);
  await settle(page);
  await page.mouse.dblclick(before[1], y + height / 2);
  await settle(page);
  const now = await edges(page);
  const wraps = await page.evaluate(() =>
    [...document.querySelectorAll('tr > :first-child p')].some(
      (line) => line.getClientRects().length > 1 || line.offsetHeight > 30
    )
  );
  assert(now[1] < before[1] - 60, `column kept ${now[1] - now[0]}px`);
  assert(!wraps, 'the text wraps after a double click');
  assert(near(now.at(-1), before.at(-1)), 'the table no longer fills the page');
  step(
    `double click: ${Math.round(before[1] - before[0])}px became ${Math.round(now[1] - now[0])}px`
  );
  await context.close();
}

async function checkKeys() {
  const { page, context } = await openTables(browser);
  const before = await edges(page);
  await openGrip(page, 'Owner 2', 'column');
  await choose(page, 'Column width', 'Resize with arrow keys');
  const line = page.locator('[data-table-resize]');
  assert(
    await line.evaluate((el) => el === document.activeElement),
    'no focus on the line'
  );
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
  await settle(page);
  const value = Number(await line.getAttribute('aria-valuenow'));
  assert(
    near(value, before[2] - before[1] + 24),
    `width is announced as ${value}`
  );
  await page.keyboard.press('Enter');
  await settle(page);
  assert(near((await edges(page))[2], before[2] + 24), 'three steps are 24px');
  await undo(page);
  assertEqual(await edges(page), before, 'all steps are one undo step');
  step('arrow keys change the width as one undo step');
  await context.close();
}

async function checkRtl() {
  const { page, context } = await openTables(browser, {
    query: { dir: 'rtl' },
  });
  const before = await edges(page);
  const { y, height } = await boxOf(page, 'المسؤول 2');
  const at = { x: before[3], y: y + height / 2 };
  await press(page, at, { x: at.x - 50, y: at.y });
  const now = await edges(page);
  assert(near(now[3], at.x - 50), 'the edge does not follow in right-to-left');
  assert(near(now.at(-1), before.at(-1)), 'the first column moved');
  await page.mouse.up();
  await settle(page);
  assertEqual(await edges(page), now, 'widths after release');
  step('right-to-left');
  await context.close();
}

async function checkMerged() {
  const { page, context } = await openTables(browser, { query: { merged: 1 } });
  const { x, y, width, height } = await boxOf(page, 'Plan');
  await page.mouse.move(x + width / 2, y + height / 2);
  await settle(page);
  assertEqual(
    await page.locator('[data-table-resize]').count(),
    0,
    'a merged cell has no edge inside'
  );
  await hover(page, 'Design', 0.999);
  assertEqual(
    await page.locator('[data-table-resize]').count(),
    1,
    'the row below has one'
  );
  step('no edge to grab inside a merged cell');
  await context.close();
}

async function checkCards() {
  for (const [style, width] of [
    ['card-wall', 1100],
    ['card-rows', 520],
  ]) {
    const { page, context } = await openTables(browser, {
      query: { style },
      viewport: { width, height: 760 },
    });
    for (const at of [0.02, 0.5, 0.98]) {
      await hover(page, 'Owner', at);
      const handles = await page.locator('[data-table-resize]').count();
      assertEqual(handles, 0, `${style} offers a width at ${at}`);
    }
    await openGrip(page, 'Owner', 'column');
    const names = await page.locator('[role^=menuitem]').allInnerTexts();
    assert(names.length > 3, `the menu has ${names.length} entries`);
    assert(!names.includes('Column width'), `${style} has a width menu`);
    await context.close();
  }
  step('no column widths where the rows are cards');
}

async function checkOthers() {
  const { page, errors, context } = await openTables(browser);
  const before = await edges(page);
  const { y, height } = await boxOf(page, 'Owner 2');
  await press(page, { x: before[2], y: y + height / 2 });
  await page.mouse.move(before[2] + 40, y + height / 2);
  await settle(page);
  // Somebody else removes the last column before the pointer is released.
  await page.evaluate(() => {
    const [editor] = window.tables.editors;
    const nodes = [...editor.getEditorState()._nodeMap.values()];
    const rows = nodes.filter((node) => node.getType() === 'tablerow');
    editor.update(() => {
      for (const row of rows) row.getLatest().getLastChildOrThrow().remove();
    });
  });
  await settle(page);
  await page.mouse.up();
  await settle(page);
  assertEqual((await saved(page)).colWidths, undefined, 'saved old widths');
  const left = await page.evaluate(() => ({
    columns: document.querySelectorAll('[role=textbox] colgroup').length,
    preview: document.querySelectorAll('[data-table-preview]').length,
  }));
  assertEqual(left, { columns: 0, preview: 0 }, 'left from the drag');
  // The tools of the table go on working.
  const [, , edge] = await edges(page);
  await page.mouse.move(edge - 30, y + height / 2);
  await page.mouse.move(edge - 1, y + height / 2);
  await page.locator('[data-table-resize]').waitFor();
  await context.close();
  assertEqual(errors, [], 'errors');
  step('widths go back when somebody else removes a column meanwhile');
}

const checks = [
  checkDrag,
  checkOthers,
  checkUndo,
  checkEnds,
  checkFit,
  checkKeys,
  checkRtl,
  checkMerged,
  checkCards,
];
let failures = 0;
await Promise.all(
  checks.map(async (check) => {
    try {
      await check();
    } catch (error) {
      failures++;
      console.log(`FAIL ${check.name}: ${String(error.message).slice(0, 500)}`);
    }
  })
);
await browser.close();
console.log(JSON.stringify({ engine, passed, failures }, null, 2));
process.exit(failures ? 1 : 0);
