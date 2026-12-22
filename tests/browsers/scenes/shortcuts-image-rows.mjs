import { ok, same } from '../editor-page.mjs';
import { focused, walk } from '../screen-reader.mjs';

const picture = (altText, layout) => ({
  type: 'image',
  version: 1,
  src: '/photo.png',
  altText,
  width: 320,
  height: 90,
  ...layout,
});
/** Two images beside each other. Markdown has no way to say that. */
const row = {
  root: {
    type: 'root',
    version: 1,
    direction: null,
    format: '',
    indent: 0,
    children: [picture('One'), picture('Two', { row: true })],
  },
};

const image = (t, name) => t.page.getByRole('img', { name });
const slider = (t) => t.page.locator('[data-image-handle][tabindex="0"]');

async function selectFirst(t) {
  await t.open({ document: row });
  await image(t, 'One').click();
  // The controls load with the first image that is selected.
  await slider(t).waitFor();
  await t.settle();
}

/** The name of the image with the ring. */
const selected = (t) =>
  t.editor.evaluate(
    (root) =>
      root
        .querySelector('[data-image-ring]')
        ?.closest('figure')
        ?.querySelector('img')?.alt
  );

/** Opens the first of two images from the keyboard. */
async function enlarge(t, key) {
  await t.open({ document: row, props: { readOnly: true } });
  const zoom = t.page.getByRole('button', { name: 'Enlarge image: One' });
  await zoom.focus();
  await t.press(key);
  await t.page.getByRole('dialog').waitFor();
}
const shown = (t) =>
  t.page.getByRole('dialog').getByRole('img').getAttribute('alt');

export const rowChecks = {
  async 'Select the image beside it'(t, [left, right]) {
    await selectFirst(t);
    await t.press(right);
    same(await selected(t), 'Two', right);
    await t.press(left);
    same(await selected(t), 'One', left);
  },
  async 'Give one image more room, the other less'(t, [left, right]) {
    await selectFirst(t);
    await t.press('Tab');
    const widths = async () => [
      (await image(t, 'One').boundingBox()).width,
      (await image(t, 'Two').boundingBox()).width,
    ];
    const start = await widths();
    await t.press(right, right, right);
    const wider = await widths();
    ok(wider[0] > start[0] && wider[1] < start[1], right);
    await t.press(left, left, left);
    same((await widths()).map(Math.round), start.map(Math.round), left);
  },
  async 'Enlarge the image'(t, [key]) {
    await enlarge(t, key);
    same(await shown(t), 'One', key);
  },
  async 'Show the previous / next image'(t, [left, right]) {
    await enlarge(t, 'Enter');
    await t.press(right);
    same(await shown(t), 'Two', right);
    await t.press(left);
    same(await shown(t), 'One', left);
  },
  async 'Close the enlarged image'(t, [key]) {
    await enlarge(t, 'Enter');
    await walk(t, key);
    await t.page.getByRole('dialog').waitFor({ state: 'detached' });
    same(await focused(t), 'button Enlarge image: One', 'focus');
  },
};
