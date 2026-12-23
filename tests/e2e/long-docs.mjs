/**
 * A table of contents and links to a section, in the editor and in the reader:
 * inserted, renamed, undone, copied, deleted, saved and opened again.
 *
 *   BASE_URL=http://127.0.0.1:5273 node tests/e2e/long-docs.mjs
 */
import assert from 'node:assert/strict';
import {
  block,
  editor,
  has,
  insert,
  open as openPage,
  page,
  read,
  run,
  types,
  until,
} from './defined-block-support.mjs';

const open = (query = '') => openPage(query, 'long-docs');
const press = async (...keys) => {
  for (const key of keys) await page.keyboard.press(key);
};
/** Twenty headings: five sections with three parts each. */
const long = Array.from({ length: 20 }, (_, index) => {
  const part = index % 4;
  const name = part
    ? `Part ${Math.floor(index / 4) + 1}${'abc'[part - 1]}`
    : `Section ${index / 4 + 1}`;
  return `${part ? '###' : '##'} ${name}\n\n${`${name} text. `.repeat(20)}`;
}).join('\n\n');
const load = (markdown) =>
  page.evaluate(
    (source) => window.tools.importMarkdown(window.editor, source),
    markdown
  );
const toc = '<!-- toc -->\n<!-- /toc -->\n\n';
const lines = () =>
  page.locator('[data-block="contents"]:visible a').allTextContents();
const links = async () =>
  JSON.stringify(await read()).match(/"url":"[^"]*"/g) ?? [];
const expectLines = async (wanted) =>
  until(async () => (await lines()).join('|') === wanted.join('|'), 'contents');
const topOf = (name) =>
  page
    .getByRole('heading', { name, exact: true })
    .evaluateAll(
      (all) =>
        all.find((one) => one.getClientRects().length)?.getBoundingClientRect()
          .top
    );
const isAtTop = async (name) => {
  await page.waitForFunction(
    () =>
      new Promise((done) => {
        const before = scrollY;
        setTimeout(() => done(scrollY > 0 && scrollY === before), 250);
      })
  );
  await until(async () => {
    const top = await topOf(name);
    return top > -2 && top < 200;
  }, `${name} is not at the top`);
};
/** A slow computer makes more undo steps out of the same typing. */
const undoUntil = async (check, message) => {
  for (let step = 0; step < 12 && !(await check()); step++) {
    await press('ControlOrMeta+z');
    await page.waitForTimeout(80);
  }
  assert.ok(await check(), message);
};
const rename = async (name, text) => {
  await editor.getByRole('heading', { name, exact: true }).click();
  await press('Home', 'Shift+End');
  await page.keyboard.type(text);
};

async function checkInsert() {
  await open();
  await load('Start\n\n## One\n\nText\n\n### Two\n\nText');
  await editor.getByText('Start').click();
  await press('End', 'Enter');
  await insert('contents', 'contents');
  await expectLines(['One', 'Two']);
  await rename('Two', 'Second');
  await expectLines(['One', 'Second']);
  await undoUntil(async () => (await lines())[1] === 'Two', 'renamed back');
  await block('contents')
    .locator('nav')
    .click({ position: { x: 300, y: 4 } });
  await page.getByRole('radio', { name: 'Numbered' }).click();
  await until(async () => (await lines())[1] === '1.1Two', 'numbers');
}

async function checkPaste() {
  await open();
  await load(`${toc}## One\n\nText`);
  await expectLines(['One']);
  await editor.getByText('Text').click();
  await press('ControlOrMeta+a', 'ControlOrMeta+a', 'ControlOrMeta+c');
  await press('ArrowRight', 'Enter', 'ControlOrMeta+v');
  await until(
    async () =>
      (await types()).filter((type) => type === 'contents').length === 2,
    'pasted'
  );
  await until(async () => (await lines()).length === 4, 'both list both');
  await press('ControlOrMeta+z');
  await expectLines(['One']);
  await press('ControlOrMeta+a', 'ControlOrMeta+a', 'Delete');
  await until(async () => !(await has('contents')), 'deleted');
  await press('ControlOrMeta+z');
  await expectLines(['One']);
}

async function checkLong() {
  await open();
  await load(`${toc}${long}`);
  await until(async () => (await lines()).length === 20, 'twenty');
  await page.getByRole('link', { name: 'Part 3b' }).click();
  await isAtTop('Part 3b');
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await rename('Section 1', 'First');
  await until(async () => (await lines())[0] === 'First', 'renamed');
  const saved = JSON.stringify(await read());
  await page.evaluate(() => {
    const { editor, tools } = window;
    tools.importHtml(editor, tools.exportHtml(editor));
  });
  assert.equal(JSON.stringify(await read()), saved, 'HTML');
  await page.evaluate(() => {
    const { editor, tools } = window;
    tools.importMarkdown(editor, tools.exportMarkdown(editor));
  });
  assert.equal((await lines()).length, 20, 'Markdown');
}

async function checkRead() {
  await openPage('', 'long-docs');
  await page.goto(`${page.url()}?read=1`);
  await page.waitForFunction(() => window.editor);
  await load(`${toc}${long}\n\nBack to [the start](#section-1).`);
  const contents = page.locator('[data-block="contents"]:visible');
  await contents.getByRole('link', { name: 'Section 4' }).click();
  await isAtTop('Section 4');
  assert.equal(
    await contents.locator('[aria-current="true"]').textContent(),
    'Section 4'
  );
  await page.locator('a:visible', { hasText: 'the start' }).click();
  await isAtTop('Section 1');
}

async function checkLinks() {
  await open();
  await load(`Read the end first\n\n${long}`);
  await editor.getByText('Read the end first').click();
  await press('Home', 'Shift+End', 'ControlOrMeta+k');
  await page.keyboard.type('part 3');
  await page.getByRole('option').first().waitFor();
  assert.equal(await page.getByRole('option').count(), 3);
  await press('ArrowDown', 'Enter');
  await until(async () => (await links())[0] === '"url":"#part-3b"', 'linked');
  await editor.getByRole('link').click({ modifiers: ['ControlOrMeta'] });
  await isAtTop('Part 3b');
  await rename('Part 3b', 'The end');
  await until(async () => (await links())[0] === '"url":"#the-end"', 'follows');
  await undoUntil(
    async () => (await links())[0] === '"url":"#part-3b"',
    'the link goes back too'
  );
}

await run({
  insert: checkInsert,
  paste: checkPaste,
  long: checkLong,
  links: checkLinks,
  read: checkRead,
});
