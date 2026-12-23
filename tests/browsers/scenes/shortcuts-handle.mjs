import { ok, same } from '../editor-page.mjs';
import { focused, listen, said, walk } from '../screen-reader.mjs';

const text = 'textbox Document';

/** `blockHandle` puts the focus on the handle of the last block. */
async function onHandle(t) {
  await t.open({ markdown: 'one\n\ntwo', props: { blockHandle: true } });
  await t.caretAtEnd();
  await t.press('Alt+Shift+B');
  same(await focused(t), 'button Block actions', 'focus');
}

export const handleChecks = {
  async 'Move the block'(t, [up, down]) {
    await onHandle(t);
    await t.press(up);
    same(await t.markdown(), 'two\n\none', up);
    await t.press(down);
    same(await t.markdown(), 'one\n\ntwo', down);
  },
  async 'Open its menu'(t, [key]) {
    await onHandle(t);
    await t.press(key);
    await t.page.getByRole('menuitem').first().waitFor();
  },
  async 'Close the tooltip, then go back to the text'(t, [key]) {
    await onHandle(t);
    await t.press(key);
    if ((await focused(t)) !== text) await t.press(key);
    same(await focused(t), text, key);
    await t.type('!');
    same(await t.markdown(), 'one\n\ntwo!', 'the caret moved');
  },
};

/** The whole window and back, with the caret where it was. */
export async function fillWindow(t, [key]) {
  await t.open({ markdown: 'one', props: { fullscreen: true } });
  await t.caretAtEnd();
  const button = (name) => t.page.getByRole('button', { name, exact: true });
  // It loads after the editor.
  await t.page
    .locator('[data-editor-overlay-root]')
    .waitFor({ state: 'attached' });
  await t.press(key);
  await button('Exit full screen').waitFor();
  const { width } = await t.page.locator('[data-editor-frame]').boundingBox();
  same(width, t.page.viewportSize().width, `width after ${key}`);
  same(await walk(t, 'Escape'), [text], 'Escape');
  await button('Full screen').waitFor();
}

/** From the hidden text, the caret goes to the title. */
export async function toggleSection(t, keys) {
  const key = keys[t.browser.apple ? 0 : 1];
  await t.open({ props: { blockHandle: true } });
  await t.caretAtEnd();
  await t.type('/collapsible');
  await t.page.getByRole('option').first().waitFor();
  await t.press('Enter');
  await t.type('Title');
  await t.press('Tab');
  await t.type('Inside');
  await listen(t);
  await t.press(key);
  const inside = t.editor.getByText('Inside');
  same(await inside.isVisible(), false, `the text after ${key}`);
  same(await said(t), ['Collapsible section closed'], 'said');
  await t.type('!');
  ok(await t.editor.getByText('Title!').isVisible(), 'not in the title');
  await t.press('Escape', key);
  same(await inside.isVisible(), true, `the text after Escape and ${key}`);
}
