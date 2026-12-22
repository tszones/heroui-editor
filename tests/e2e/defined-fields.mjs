/**
 * Fields and text of a block made with `defineBlock`, typed like a writer does.
 *
 *   BASE_URL=http://127.0.0.1:5273 BROWSER=firefox node tests/e2e/defined-fields.mjs
 */
import assert from 'node:assert/strict';
import {
  block,
  editor,
  engine,
  insert,
  open,
  page,
  read,
  run,
  until,
} from './defined-block-support.mjs';

const { keyboard } = page;
const title = editor.getByLabel('Event title');
const date = editor.getByLabel('Event date');
const first = async () => (await read())[0];
const press = async (key, times) => {
  for (let index = 0; index < times; index++) await keyboard.press(key);
};

/** The caret starts in the first field and stays where the writer puts it. */
async function checkCaret() {
  await open();
  await insert('event', 'event');
  await until(
    () => title.evaluate((field) => field === document.activeElement),
    'the first field has no focus'
  );
  await keyboard.type('Board meeting');
  await press('ArrowLeft', 7);
  await keyboard.type('XYZ');
  assert.equal(await title.inputValue(), 'Board XYZmeeting');
  await until(
    async () => (await first()).title === 'Board XYZmeeting',
    'the title was not saved'
  );
  // A pause while typing starts another step, so a slow machine has several.
  for (let steps = 0; steps < 16 && (await first()).title; steps++) {
    await keyboard.press('ControlOrMeta+z');
    await page.waitForTimeout(80);
    assert.equal(await title.inputValue(), (await first()).title);
  }
  assert.equal(await title.inputValue(), '', 'the field follows undo');
}

/** A date is typed in parts, and most of them are no date yet. */
async function checkDate() {
  await open();
  await insert('event', 'event');
  await date.click({ position: { x: 14, y: 12 } });
  await keyboard.type('01152027');
  await until(async () => (await first()).date === '2027-01-15', 'no date');
}

/** Tab runs through the fields into the text, and Escape leaves a field. */
async function checkKeyboard() {
  await open();
  await insert('event', 'event');
  await keyboard.type('Team');
  const inText = () =>
    page.evaluate(() =>
      Boolean(
        document.activeElement.matches('[role="textbox"]') &&
          getSelection().anchorNode.parentElement.closest(
            '[data-block-content]'
          )
      )
    );
  // A date field has several stops of its own.
  for (let tries = 0; tries < 6 && !(await inText()); tries++) {
    await keyboard.press('Tab');
    await page.waitForTimeout(80);
  }
  await keyboard.type('Bring cake');
  await until(
    async () => (await first()).children[0].children[0]?.text === 'Bring cake',
    'Tab did not reach the text'
  );
  await title.click();
  await keyboard.press('Escape');
  await until(inText, 'Escape did not leave the field');
}

/** Enter takes the whole line. A space does when nothing more can follow. */
async function checkLine() {
  await open();
  await keyboard.type('EVENT: Team lunch today ');
  assert.equal((await first()).type, 'paragraph', 'a space came too early');
  await keyboard.press('Enter');
  await until(
    async () => (await first()).title === 'Team lunch today',
    'Enter did not make the block'
  );
}

/** Shown while the text is empty, and gone with the first letter. */
async function checkPlaceholder() {
  await open();
  await insert('event', 'event');
  const line = block('event').locator('p').last();
  const shown = () =>
    line.evaluate((p) => getComputedStyle(p, '::before').content);
  await until(async () => /Notes for/.test(await shown()), 'no placeholder');
  await line.click();
  await keyboard.type('Bring cake');
  assert.equal(await shown(), 'none');
  const markdown = await page.evaluate(() =>
    window.tools.exportMarkdown(window.editor)
  );
  assert.match(markdown, /^### {2}\(\)\n\nBring cake/);
}

await run({
  checkCaret,
  // Playwright types a date part by part in Chromium only.
  ...(engine === 'chromium' && { checkDate }),
  checkKeyboard,
  checkLine,
  checkPlaceholder,
});
