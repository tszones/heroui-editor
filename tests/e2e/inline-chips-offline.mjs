/**
 * The connection is gone before the half of a chip that opens panels arrives:
 * the words stay, writing goes on, and one notice offers to try again.
 *
 *   BASE_URL=http://127.0.0.1:5273 node tests/e2e/inline-chips-offline.mjs
 */
import assert from 'node:assert/strict';
import { browser, editor, open, page } from './defined-block-support.mjs';

try {
  await page.route(/inline-host/, (route) => route.abort());
  await open('', 'inline-chips');
  await page.keyboard.type('Before ');
  await page.evaluate(() => {
    const { editor } = window;
    const { root } = editor.getEditorState().toJSON();
    const [first] = root.children;
    const chip = (name) => ({
      type: 'status',
      version: 1,
      status: '',
      name,
      tone: 'success',
      look: 'tag',
      text: name,
    });
    first.children.push(chip('Shipped'), chip('Checked'));
    editor.setEditorState(editor.parseEditorState({ root }));
  });
  const chips = editor.locator('[data-inline="status"]');
  await chips.getByText('Checked').waitFor();
  assert.equal(await chips.count(), 2);
  const notice = page.getByRole('alert');
  await notice.waitFor();
  assert.equal(await notice.count(), 1, 'one notice speaks for all');
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
  await notice.getByRole('button', { name: 'Try again' }).click();
  await notice.getByRole('button').last().click();
  await notice.waitFor({ state: 'detached' });
  await editor
    .locator('p')
    .first()
    .click({ position: { x: 4, y: 8 } });
  await page.keyboard.press('Home');
  await page.keyboard.type('Still here. ');
  await editor.getByText('Still here. Before').waitFor();
  assert.equal(await chips.count(), 2);
  console.log('ok offline');
} finally {
  await browser.close();
}
