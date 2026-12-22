import {
  createChecks,
  launchEngine,
  readDoc,
  same,
  settle,
} from './block-actions-support.mjs';
import { doc, expectSelected, mod, press } from './block-selection-support.mjs';
import { assert } from './support.mjs';

const { check, finish } = createChecks(await launchEngine());

await check(
  'marquee scrolls',
  { query: { count: '60', height: '500' } },
  async ({ page, content }) => {
    const frame = await page.locator('[data-editor-scroll]').boundingBox();
    const root = await content.boundingBox();
    const x = root.x + root.width - 6;
    await page.mouse.move(x, frame.y + 60);
    await page.mouse.down();
    await page.mouse.move(x - 60, frame.y + frame.height - 4, { steps: 5 });
    const count = () => page.evaluate(() => window.blocks.selected().length);
    // Held at the edge, it goes on.
    await page.waitForFunction(() => window.blocks.selected().length > 20);
    const first = await count();
    await page.mouse.move(x - 60, frame.y + 200, { steps: 4 });
    await settle(page);
    const back = await count();
    assert(back < first && back > 5, `and shrinks on the way back: ${back}`);
    await page.mouse.up();
  }
);

await check(
  'marquee',
  { doc, viewport: { width: 1000, height: 900 } },
  async ({ page, content }) => {
    const root = await content.boundingBox();
    const at = async (text) => content.getByText(text).boundingBox();
    const beta = await at('Beta');
    const two = await at('Two');
    const right = root.x + root.width - 6;
    await page.mouse.move(right, beta.y + 4);
    await page.mouse.down();
    await page.mouse.move(right - 30, beta.y + 20, { steps: 3 });
    await expectSelected(page, 'Beta', 'one block');
    await page.mouse.move(right - 200, two.y + 6, { steps: 6 });
    await expectSelected(page, 'Beta | One | Two', 'three blocks');
    same(
      await page.evaluate(() => String(getSelection())),
      '',
      'no text selected'
    );
    const caret = () =>
      content.evaluate((element) => getComputedStyle(element).caretColor);
    same(await caret(), 'rgba(0, 0, 0, 0)', 'no caret under the rectangle');
    await page.mouse.up();
    await settle(page);
    await expectSelected(page, 'Beta | One | Two', 'kept after the release');
    assert((await caret()) !== 'rgba(0, 0, 0, 0)', 'the caret is back');
    await press(page, 'Delete');
    same(
      (await readDoc(page)).split('\n').slice(0, 2).join('\n'),
      'Alpha\n<columns>',
      'the keyboard goes on'
    );
    await press(page, `${mod}+z`);
    // A plain click in the margin goes back to the text.
    await page.mouse.click(right, beta.y + 8);
    await settle(page);
    await expectSelected(page, '', 'a click ends it');
    await page.keyboard.type('?');
    await settle(page);
    assert((await readDoc(page)).includes('Beta?'), 'and places the caret');
  }
);

await check('marquee in one column', { doc }, async ({ page, content }) => {
  const root = await content.boundingBox();
  const right = await content.getByText('Right').boundingBox();
  const title = await content.getByText('Title').boundingBox();
  const x = root.x + root.width - 6;
  await page.mouse.move(x, title.y + 6);
  await page.mouse.down();
  await page.mouse.move(right.x + 10, right.y + 4, { steps: 8 });
  await expectSelected(page, 'Right | Title', 'only the reached column');
  await page.mouse.move(root.x + 40, right.y + 4, { steps: 8 });
  await expectSelected(page, 'Left | Title', 'all columns');
  await page.mouse.up();
});

await check('Shift and a click', { doc }, async ({ page, content }) => {
  await content.getByText('Beta').click();
  await press(page, 'Escape');
  await content.getByText('Two').click({ modifiers: ['Shift'] });
  await settle(page);
  await expectSelected(page, 'Beta | One | Two', 'extended');
  await content.getByText('End').click();
  await settle(page);
  await expectSelected(page, '', 'a plain click goes to the text');
  await page.keyboard.type('x');
  await settle(page);
  assert(/x/.test((await readDoc(page)).split('\n').at(-1)), 'typed there');
});

await finish();
