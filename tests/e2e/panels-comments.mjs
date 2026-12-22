/**
 * Comments: level with the text, moved and deleted text, filters, keyboard.
 * BASE_URL=http://localhost:5293 node tests/e2e/panels-comments.mjs
 */
import {
  inText,
  open,
  runChecks,
  selectWords,
  until,
} from './panels-support.mjs';
import { assert } from './support.mjs';

async function comment(page, words, text) {
  await selectWords(page, words);
  const toolbar = page.locator(
    '[data-editor-floating-toolbar][data-state=open]'
  );
  await toolbar.getByRole('button', { name: 'Comment' }).click();
  await page.getByPlaceholder('Write a comment').fill(text);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(150);
}
const distance = (page, text) =>
  page.evaluate((content) => {
    const card = [...document.querySelectorAll('[data-comment-card]')].find(
      (e) => e.textContent.includes(content)
    );
    const mark = document.querySelector(
      `[data-heroui-comment-id="${card?.dataset.commentCard}"]`
    );
    if (!card || !mark) return null;
    return Math.abs(
      card.getBoundingClientRect().top - mark.getBoundingClientRect().top
    );
  }, text);
const level = (page, text) =>
  until(async () => {
    const value = await distance(page, text);
    return value !== null && value < 6;
  }, `${text} is level`);

async function margin(browser) {
  const { page, editor, errors } = await open(
    browser,
    'comment-margin',
    'height=600'
  );
  await comment(page, 'second paragraph', 'First note');
  await comment(page, 'maps', 'Second note');
  await level(page, 'Second note');
  await editor.locator('h1').click();
  await page.keyboard.press('Home');
  for (let i = 0; i < 3; i += 1) await page.keyboard.press('Enter');
  await page
    .getByRole('button', { name: 'Go to comment on second paragraph' })
    .click();
  await level(page, 'First note');
  await editor.locator('p').first().hover();
  await page.mouse.wheel(0, 60);
  await level(page, 'First note');
  await page.keyboard.press('F6');
  await page.keyboard.press('Shift+F6');
  assert(errors.length === 0, errors.join('\n'));
}

async function sidebar(browser) {
  const { page, editor, errors } = await open(
    browser,
    'comment-sidebar',
    'height=600'
  );
  const list = page.getByRole('region', { name: 'Comments' });
  await comment(page, 'second paragraph', 'Shorter?');
  await list.getByRole('textbox', { name: 'Reply to comment' }).fill('Agreed');
  await page.keyboard.press('Enter');
  await list.getByText('Agreed').waitFor();
  await list.getByRole('button', { name: 'Resolve' }).click();
  await list.getByText('No comments here.').waitFor();
  await list.getByRole('radio', { name: /^Resolved/ }).click();
  await list.getByRole('button', { name: 'Reopen' }).click();
  await list.getByRole('radio', { name: /^Open/ }).click();
  await list.getByText('Shorter?').waitFor();
  // The text goes away: the thread stays and says so.
  await selectWords(page, 'second paragraph');
  await page.keyboard.press('Backspace');
  await list.getByText('The text was deleted').waitFor();
  const saved = await page.evaluate(() =>
    JSON.stringify(window.fixture.editor.getEditorState().toJSON())
  );
  assert(saved.includes('herouiLostComments'), 'saved with the document');
  await editor.press('Control+z');
  await until(
    async () => (await list.getByText('The text was deleted').count()) === 0,
    'undo brings it back'
  );
  // Cut and paste somewhere else: same thread, new place.
  await selectWords(page, 'second paragraph');
  await page.keyboard.press('Control+x');
  await list.getByText('The text was deleted').waitFor();
  await editor.locator('h2').first().click();
  await page.keyboard.press('End');
  await page.keyboard.press('Control+v');
  await until(
    async () => (await list.getByText('The text was deleted').count()) === 0,
    'paste'
  );
  assert(
    (await editor.locator('h2 [data-heroui-comment-id]').count()) > 0,
    'moved'
  );
  const lost = await page.evaluate(
    () =>
      window.fixture.editor.getEditorState().toJSON().root.$?.herouiLostComments
        ?.length ?? 0
  );
  assert(lost === 0, 'nothing left behind');
  assert(errors.length === 0, errors.join('\n'));
}

async function reload(browser) {
  const { page } = await open(browser, 'comment-sidebar', 'height=600');
  await comment(page, 'second paragraph', 'Keep me');
  await selectWords(page, 'second paragraph');
  await page.keyboard.press('Backspace');
  await page.getByText('The text was deleted').waitFor();
  await page.evaluate(() =>
    sessionStorage.setItem(
      'saved',
      JSON.stringify(window.fixture.editor.getEditorState().toJSON())
    )
  );
  await page.reload();
  await page.getByText('Keep me').waitFor();
  await page.getByRole('button', { name: 'Delete' }).click();
  await until(
    async () => (await page.getByText('Keep me').count()) === 0,
    'deleted'
  );
}

async function bubble(browser) {
  const { page, editor, errors } = await open(
    browser,
    'comment-bubble',
    'height=600'
  );
  await comment(page, 'second paragraph', 'Shorter?');
  const thread = page.getByRole('region', { name: 'Comment thread' });
  await thread.waitFor();
  await until(() => inText(page), 'in the text');
  await page.keyboard.press('F6');
  await until(async () => !(await inText(page)), 'F6 enters');
  await page.keyboard.type('Agreed');
  await page.keyboard.press('Enter');
  await thread.getByText('Agreed').waitFor();
  await page.keyboard.press('Escape');
  await until(async () => (await thread.count()) === 0, 'closed');
  await until(() => inText(page), 'back in the text');
  await editor.locator('[data-heroui-comment-id]').first().click();
  await thread.waitFor();
  await page.keyboard.press('Escape');
  await until(async () => (await thread.count()) === 0, 'closed from the text');
  assert(errors.length === 0, errors.join('\n'));
}

await runChecks({ margin, sidebar, reload, bubble });
