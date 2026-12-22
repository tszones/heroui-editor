/**
 * Blocks made with `defineBlock`: menus, typing, options, a failing view, copy,
 * paste, drag, export and the reader.
 *
 *   BASE_URL=http://127.0.0.1:5273 BROWSER=firefox node tests/e2e/defined-block.mjs
 *
 * AXE takes the path of `axe.min.js` for the accessibility rules as well.
 */
import assert from 'node:assert/strict';
import { grab, over } from './block-drag-support.mjs';
import {
  block,
  editor,
  engine,
  errors,
  has,
  insert,
  open,
  page,
  read,
  run,
  types,
  until,
} from './defined-block-support.mjs';

/** The options open from the corner and change the block in one undo step. */
async function checkSettings() {
  await open();
  await insert('quick', 'quick-poll');
  await page.keyboard.type('Lunch?');
  await page.getByRole('button', { name: 'Quick poll' }).first().waitFor();
  await page.keyboard.press('Shift+Tab');
  await editor
    .getByRole('button', { name: /Quick poll.*(options|settings)/i })
    .click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Several answers' }).click();
  await until(async () => (await read())[0].isMultiple, 'option not saved');
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  await block('quick-poll').getByText('Lunch?').click();
  await page.keyboard.press('Control+z');
  await until(async () => !(await read())[0].isMultiple, 'not undone');
  assert.match(JSON.stringify(await read()), /Lunch\?/);
}

/** A view that throws leaves the rest of the document usable. */
async function checkBroken() {
  await open();
  await page.keyboard.type('Before');
  await page.keyboard.press('Enter');
  await insert('broken', 'broken');
  await block('broken').getByText('could not be shown').waitFor();
  // The reader has no message for its readers, only the text of the block.
  await page
    .getByRole('region', { name: 'Reader' })
    .getByText('broken', { exact: true })
    .waitFor();
  await editor.getByText('Before').click();
  await page.keyboard.press('End');
  await page.keyboard.type(' and after');
  await editor.getByText('Before and after').waitFor();
  assert.ok(errors.length > 0, 'the console says why');
  errors.length = 0;
}

/** Select everything, copy and paste: each block arrives with its fields. */
async function checkClipboard() {
  await open();
  await insert('decision', 'decision');
  await page.keyboard.press('Tab'); // From the owner to the text.
  await page.keyboard.type('Ship it');
  await editor.getByLabel('Owner').fill('Ann');
  await editor.getByText('Ship it').click();
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await page.keyboard.type('TICKET-101 ');
  await until(() => has('ticket'), 'the number did not become a card');
  await page.keyboard.type('Last');
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.press('ControlOrMeta+c');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await page.keyboard.press('ControlOrMeta+v');
  await until(
    async () => (await types()).filter((type) => type === 'ticket').length > 1,
    'paste lost a block'
  );
  const pasted = (await read()).filter(({ type }) => type === 'decision');
  assert.equal(pasted.length, 2);
  assert.equal(pasted[1].owner, 'Ann');
  assert.match(JSON.stringify(pasted[1].children), /Ship it/);
}

/** Typing over a selection that ends inside a block keeps the document whole. */
async function checkSelection() {
  await open();
  await page.keyboard.type('Above');
  await page.keyboard.press('Enter');
  await insert('decision', 'decision');
  await page.keyboard.press('Tab'); // From the owner to the text.
  await page.keyboard.type('Inside');
  for (let step = 0; step < 9; step++)
    await page.keyboard.press('Shift+ArrowLeft');
  await page.keyboard.type('X');
  await until(
    async () => JSON.stringify(await read()).includes('X'),
    'typing over a selection'
  );
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.press('Backspace');
  await until(async () => (await types()).join() === 'paragraph', 'not empty');
}

/** Shortcuts and the handle move a block like any other. */
async function checkMove() {
  await open();
  await page.keyboard.type('One');
  await page.keyboard.press('Enter');
  await page.keyboard.type('TICKET-102 ');
  await until(() => has('ticket'), 'no ticket');
  await block('ticket').click({ position: { x: 5, y: 20 } });
  await page.keyboard.press('Control+Shift+ArrowUp');
  await until(async () => (await types())[0] === 'ticket', 'did not move');
  const start = await grab(page, block('ticket'));
  await over(page, start, editor.getByText('One'), { y: 0.9 });
  await page.mouse.up();
  await until(async () => (await types())[1] === 'ticket', 'did not drag');
}

/** Blocks in the editor and in the reader, light and dark, on a phone. */
async function checkPhone() {
  await page.setViewportSize({ width: 390, height: 900 });
  for (const query of ['', '?dark=1&locale=zh-CN']) {
    await open(query);
    await page.evaluate(() =>
      window.tools.importMarkdown(
        window.editor,
        'TICKET-102\n\n::product-card{"id":1,"title":"Desk lamp","price":20,"image":""}\n\n:::quick-poll{"options":["Yes","No"],"isMultiple":false}\nComing?\n:::'
      )
    );
    await block('quick-poll').waitFor();
    await page.waitForTimeout(400);
    const reader = page.getByRole('region', { name: 'Reader' });
    await reader.getByText(query ? '查看商品' : 'View product').waitFor();
    if (process.env.AXE) {
      await page.addScriptTag({ path: process.env.AXE });
      const found = await page.evaluate(async () => {
        const { violations } = await window.axe.run('[data-block]');
        return violations
          .filter(({ impact }) => /serious|critical/.test(impact))
          .flatMap(({ id, nodes }) => nodes.map(({ html }) => `${id} ${html}`));
      });
      assert.deepEqual(found, [], query || 'light');
    }
    const wide = await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth
    );
    assert.ok(wide <= 0, `${wide} px too wide`);
    if (process.env.SHOTS)
      await page.screenshot({
        path: `${process.env.SHOTS}/own-${query ? 'dark' : 'light'}.png`,
        fullPage: true,
      });
  }
}

/** What is saved can be exported, read again and shown. */
async function checkExport() {
  await open();
  await insert('decision', 'decision');
  await page.keyboard.press('Tab'); // From the owner to the text.
  await page.keyboard.type('Ship it');
  const result = await page.evaluate(() => {
    const { editor, tools } = window;
    // Markdown has no line for the empty paragraph at the end.
    const saved = () => JSON.stringify(editor.getEditorState());
    const before = saved();
    const reader = tools.renderDocumentHtml(before);
    const markdown = tools.exportMarkdown(editor);
    tools.importHtml(editor, tools.exportHtml(editor));
    const html = saved() === before;
    tools.importMarkdown(editor, markdown);
    const again = tools.exportMarkdown(editor).trim();
    return { reader, html, markdown: again === markdown.trim() };
  });
  assert.match(result.reader, /Ship it/);
  assert.ok(result.html, 'HTML changed the document');
  assert.ok(result.markdown, 'Markdown changed the document');
}

await run({
  checkSettings,
  checkBroken,
  checkClipboard,
  checkSelection,
  checkMove,
  checkPhone,
  checkExport,
});
