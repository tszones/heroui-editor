/**
 * Mention and emoji menus: typing, keyboard, layers, undo, plain addresses.
 * BASE_URL=http://localhost:5293 node tests/e2e/panels-menus.mjs
 */
import { inText, open, runChecks, until } from './panels-support.mjs';
import { assert } from './support.mjs';

const list = (page, name) => page.getByRole('listbox', { name });
const start = async (browser, id, options) => {
  const opened = await open(browser, id, 'height=600&empty', options);
  await opened.editor.click();
  return opened;
};
const reads = (editor, text) =>
  until(
    async () => (await editor.innerText()).trim() === text.trim(),
    `text is ${text}`
  );
const clean = (errors) => assert(errors.length === 0, errors.join('\n'));

const mention = (id) => async (browser) => {
  const { page, editor, errors } = await start(browser, id);
  const menu = list(page, 'Mention');
  await page.keyboard.type('Ask @');
  await menu.waitFor();
  await page.keyboard.type('le');
  await until(
    async () => (await menu.getByRole('option').count()) === 1,
    'filtered'
  );
  await page.keyboard.press('Enter');
  await reads(editor, 'Ask @Leo Martin');
  const stored = await page.evaluate(() =>
    JSON.stringify(window.fixture.editor.getEditorState())
  );
  assert(stored.includes('"mentionId":"leo"'), 'the id is stored');
  await page.keyboard.press('Control+z');
  await reads(editor, 'Ask @le');
  // An address is not a mention, and Escape leaves the typed text alone.
  await page.keyboard.type(' me@');
  await page.waitForTimeout(250);
  assert((await menu.count()) === 0, 'no menu inside an address');
  await page.keyboard.type(' 你好@');
  await menu.waitFor();
  await page.keyboard.press('Escape');
  await until(async () => (await menu.count()) === 0, 'Escape closes');
  assert(await inText(page), 'the caret stays in the text');
  clean(errors);
};

async function tabs(browser) {
  const { page, editor, errors } = await start(browser, 'mention-tabs');
  const menu = list(page, 'Mention');
  await page.keyboard.type('@');
  await menu.waitFor();
  await page.keyboard.press('ArrowRight');
  await menu.getByRole('option', { name: /Roadmap/ }).waitFor();
  await page.keyboard.press('ArrowRight');
  await menu.getByRole('option', { name: 'Today' }).waitFor();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await reads(editor, '@Tomorrow');
  // Typing moves on to the kind that has a match.
  await page.keyboard.type('@road');
  await menu.getByRole('option', { name: /Roadmap/ }).click();
  await reads(editor, '@Tomorrow @Roadmap');
  assert(await inText(page), 'the caret stays in the text');
  clean(errors);
}

async function strip(browser) {
  const { page, editor, errors } = await start(browser, 'mention-strip', {
    viewport: { width: 390, height: 780 },
  });
  await page.keyboard.type('Hi @');
  const menu = list(page, 'Mention');
  await menu.waitFor();
  const box = await menu.boundingBox();
  assert(box.y + box.height > 740, `at the bottom edge: ${box.y}`);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await reads(editor, 'Hi @Leo Martin');
  clean(errors);
}

const emoji = (id) => async (browser) => {
  const { page, editor, errors } = await start(browser, id);
  const menu = list(page, 'Emoji');
  await page.keyboard.type('Ship it :rock');
  await menu.getByRole('option').first().waitFor();
  await page.keyboard.press('Enter');
  await reads(editor, 'Ship it 🚀');
  await page.keyboard.press('Control+z');
  await reads(editor, 'Ship it :rock');
  await page.keyboard.press('Control+a');
  await page.keyboard.type('10:30 https://a.b :zzzz');
  await page.waitForTimeout(250);
  assert((await menu.count()) === 0, 'no menu for a time or nonsense');
  await page.keyboard.type(' :咖啡');
  await menu.getByRole('option').first().click();
  await until(async () => (await editor.innerText()).includes('☕'), 'Chinese');
  await page.keyboard.type(' :');
  await menu.waitFor();
  assert((await page.getByRole('listbox').count()) === 1, 'only one menu');
  await page.keyboard.press('Escape');
  await until(async () => (await menu.count()) === 0, 'Escape closes');
  clean(errors);
};

async function grid(browser) {
  const { page, errors } = await start(browser, 'emoji-grid');
  await page.keyboard.type(':');
  const active = page.locator('[role="option"][aria-selected="true"]');
  await active.waitFor();
  const at = () => active.boundingBox();
  const first = await at();
  await page.keyboard.press('ArrowRight');
  const right = await at();
  await page.keyboard.press('ArrowDown');
  const down = await at();
  assert(right.x > first.x && right.y === first.y, 'right');
  assert(down.y > right.y && down.x === right.x, 'down');
  clean(errors);
}

await runChecks({
  'mention-list': mention('mention-list'),
  'mention-strip typing': mention('mention-strip'),
  'mention-strip phone': strip,
  'mention-tabs': tabs,
  'emoji-list': emoji('emoji-list'),
  'emoji-strip': emoji('emoji-strip'),
  'emoji-grid': emoji('emoji-grid'),
  'emoji-grid arrows': grid,
});
