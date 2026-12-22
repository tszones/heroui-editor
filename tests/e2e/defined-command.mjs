/**
 * Commands and triggers from `extensions`: menus, buttons, shortcuts, `{{`,
 * answers that arrive late, and undo.
 *
 *   BASE_URL=http://127.0.0.1:5273 BROWSER=firefox node tests/e2e/defined-command.mjs
 */
import assert from 'node:assert/strict';
import {
  browser,
  editor,
  errors,
  has,
  insert,
  open,
  page,
  read,
  until,
} from './defined-block-support.mjs';

const year = String(new Date().getFullYear());
const text = () =>
  page.evaluate(() => window.tools.exportText(window.editor).trim());
const shows = (part) =>
  until(async () => (await text()).includes(part), `no "${part}"`);
const undo = () => page.keyboard.press('ControlOrMeta+z');

/** `/today` leaves no trace of the typed words and is one undo step. */
async function checkMenu() {
  await open();
  await page.keyboard.type('Due ');
  await page.keyboard.press('Enter');
  await page.keyboard.type('/today');
  const option = page.getByRole('option', { name: /Today/ });
  await option.waitFor();
  assert.match(await option.textContent(), /(Ctrl\+Shift\+|⌘⇧)L/);
  await page.keyboard.press('Enter');
  await shows(year);
  assert.doesNotMatch(await text(), /\/today/);
  await undo();
  await until(async () => !(await text()).includes(year), 'not undone');
}

/** The caret stays in the text after a press on the button. */
async function checkButton() {
  await open();
  await page.keyboard.type('On ');
  await page.getByRole('button', { name: 'Today' }).first().click();
  await shows(year);
  await page.keyboard.type(' we ship');
  await shows(`${year} we ship`);
}

async function checkShortcut() {
  await open();
  await page.keyboard.type('At ');
  await page.keyboard.press('ControlOrMeta+Shift+l');
  await shows(year);
  await page.keyboard.type('.');
  await shows(`${year}.`);
}

async function checkTrigger() {
  await open();
  await page.keyboard.type('Dear {{cus');
  const options = page.getByRole('option');
  await options.first().waitFor();
  assert.equal(await options.count(), 2);
  await page.keyboard.press('Enter');
  await shows('Dear {{customer.name}}');
}

/** The answer comes later and replaces the words that are still selected. */
async function checkSelection() {
  await open();
  await page.keyboard.type('Hello');
  for (let step = 0; step < 5; step++)
    await page.keyboard.press('Shift+ArrowLeft');
  await page.getByRole('button', { name: 'Shout' }).click();
  await shows('Hello!');
  await undo();
  await until(async () => (await text()) === 'Hello', 'not one undo step');
}

async function checkBlock() {
  await open();
  await insert('ask', 'quick-poll');
  const [block] = await read();
  assert.deepEqual(block.options, ['Now', 'Later']);
  assert.ok(await has('quick-poll'));
  await editor.locator('[data-block="quick-poll"]').waitFor();
  // A screen reader hears the name of the block, not "text".
  const spoken = page.locator('[data-editor-announcer]');
  await spoken.filter({ hasText: 'Quick poll' }).waitFor({ state: 'attached' });
}

let failed = 0;
try {
  for (const check of [
    checkMenu,
    checkButton,
    checkShortcut,
    checkTrigger,
    checkSelection,
    checkBlock,
  ]) {
    errors.length = 0;
    try {
      await check();
      assert.deepEqual(errors, []);
      process.stdout.write(`ok ${check.name}\n`);
    } catch (error) {
      failed++;
      process.stdout.write(
        `FAILED ${check.name}: ${error.message.slice(0, 900)}\n`
      );
    }
  }
} finally {
  await browser.close();
}
process.exitCode = failed ? 1 : 0;
