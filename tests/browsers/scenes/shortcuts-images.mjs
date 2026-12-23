import { ok, same } from '../editor-page.mjs';
import { focused, walk } from '../screen-reader.mjs';
import { rowChecks } from './shortcuts-image-rows.mjs';

const image = (t) => t.editor.getByRole('img', { name: 'Photo' });
const handle = (t) => t.page.locator('[data-image-handle]').first();
const width = async (t) =>
  Number(await handle(t).getAttribute('aria-valuenow'));
const caption = (t) => t.editor.locator('figcaption').innerText();

/** Text, the image and more text. The image is selected. */
async function select(t) {
  await t.open({ markdown: 'Above\n\n![Photo](/photo.png)\n\nBelow' });
  await t.page.waitForFunction(() => {
    const picture = document.querySelector('[data-lexical-editor] img');
    return picture?.getBoundingClientRect().width > 40;
  });
  await image(t).click();
  // The controls load with the first image that is selected.
  await t.page
    .locator('[data-editor-image-toolbar][data-state=open]')
    .waitFor();
  await handle(t).waitFor();
  await t.settle();
}

/** The image is selected and its width control has the keyboard. */
async function grip(t) {
  await select(t);
  await t.press('Tab');
  await t.press('Home', 'PageUp', 'PageUp');
}

export const imageChecks = {
  images: {
    ...rowChecks,
    async 'Select the image, then go through its caption'(t, [up, down]) {
      await select(t);
      await t.type('Cap');
      await t.click('Above', 5);
      await t.press(down, down);
      await t.type('1');
      ok((await caption(t)).includes('1'), `${down} missed the caption`);
      await t.click('Below', 0);
      await t.press(up);
      await t.type('2');
      ok((await caption(t)).includes('2'), `${up} missed the caption`);
    },
    async 'Write the caption'(t) {
      await select(t);
      await t.type('At noon');
      same(await caption(t), 'At noon', 'caption');
    },
    async 'Continue below the image'(t, [key]) {
      await select(t);
      await t.type('Cap');
      await t.press(key);
      await t.type('New');
      same((await t.blocks()).slice(-2), ['New', 'Below'], 'from the caption');
      await image(t).click();
      await t.press(key);
      await t.type('Next');
      same((await t.blocks()).slice(-3)[0], 'Next', 'from the image');
    },
    async 'Add a line'(t, [key]) {
      await select(t);
      await t.type('One');
      await t.press(key);
      await t.type('Two');
      same(await caption(t), 'One\nTwo', key);
    },
    async 'Close the caption and select the image'(t, [key]) {
      await select(t);
      await t.type('C');
      await t.press(key, key);
      same(await t.editor.locator('[data-image-ring]').count(), 1, 'selected');
      ok(await image(t).isVisible(), 'the image is gone');
      await t.type('Again');
      same(await caption(t), 'Again', 'caption');
    },
    async 'Remove the image'(t, keys) {
      for (const key of keys) {
        await select(t);
        await t.press(key);
        same(await image(t).count(), 0, key);
      }
    },
    async 'Go to the width control'(t, [key]) {
      await select(t);
      await t.press(key);
      ok((await focused(t)).startsWith('slider'), await focused(t));
    },
    async 'Change the width by 1% or 10%'(t, [left, right, up, down]) {
      await grip(t);
      const start = await width(t);
      for (const [key, change] of [
        [right, 1],
        [left, 0],
        [up, 10],
        [down, 0],
      ]) {
        await t.press(key);
        same(await width(t), start + change, key);
      }
    },
    async 'Smallest width / text width'(t, [home, end]) {
      await grip(t);
      await t.press(end);
      same(await width(t), 100, end);
      await t.press(home);
      ok((await width(t)) < 20, home);
    },
    async 'Go to the image toolbar, Escape goes back'(t, [key]) {
      await select(t);
      const [inside, back] = await walk(t, key, 'Escape');
      ok(inside.startsWith('button'), inside);
      same(back, 'textbox Document', 'Escape');
    },
    async 'Open the link field of the image'(t, keys) {
      await select(t);
      await t.press(keys[t.browser.apple ? 0 : 1]);
      ok((await focused(t)).startsWith('textbox Link'), await focused(t));
    },
    async 'Put the old width back'(t, [key]) {
      await grip(t);
      const before = await image(t).boundingBox();
      const box = await handle(t).boundingBox();
      const at = [box.x + box.width / 2, box.y + box.height / 2];
      await t.page.mouse.move(...at);
      await t.page.mouse.down();
      await t.page.mouse.move(at[0] + 90, at[1], { steps: 4 });
      const during = await image(t).boundingBox();
      ok(during.width > before.width + 40, 'the drag did nothing');
      await t.press(key);
      await t.page.mouse.up();
      const after = await image(t).boundingBox();
      same(Math.round(after.width), Math.round(before.width), key);
    },
  },
};
