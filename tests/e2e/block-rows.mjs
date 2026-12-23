/**
 * Items beside each other: the handle keeps off the item before, dragging goes
 * left and right, and readers see only what somebody wrote.
 *
 *   BASE_URL=http://127.0.0.1:5273 node tests/e2e/block-rows.mjs
 */
import assert from 'node:assert/strict';
import { handle } from './block-actions-support.mjs';
import { grab, line } from './block-drag-support.mjs';
import { expectShape, open, press, reader } from './block-items-support.mjs';
import { block, editor, page, run } from './defined-block-support.mjs';

const text = (value) => ({ type: 'text', text: value, version: 1 });
const holder = (type, children, fields = {}) => ({
  type,
  version: 1,
  direction: null,
  format: '',
  indent: 0,
  children,
  ...fields,
});
const heading = (value) =>
  holder('heading', value ? [text(value)] : [], { tag: 'h3' });
const line1 = (value) => holder('paragraph', value ? [text(value)] : []);
const picture = (name, src = '/samples/hills.webp') =>
  holder('gallery-picture', name ? [text(name)] : [], { src, alt: '' });
const button = (name) =>
  holder('link-button', name ? [text(name)] : [], { href: '', look: 'main' });

const load = async (...blocks) => {
  await open();
  await page.evaluate(
    (children) => {
      const { editor } = window;
      const root = {
        type: 'root',
        version: 1,
        direction: null,
        format: '',
        indent: 0,
      };
      editor.setEditorState(
        editor.parseEditorState(JSON.stringify({ root: { ...root, children } }))
      );
    },
    [...blocks, line1('')]
  );
  await page.waitForTimeout(200);
};

/** The handle of the second item leaves the first one free. */
async function keepsOff(type, isInside = false) {
  const items = block(type);
  await items.nth(1).hover();
  await page.waitForTimeout(150);
  const own = await handle(page).boundingBox();
  const before = await items.nth(0).boundingBox();
  assert(own.width >= 12, `${type}: handle of ${own.width}`);
  assert(own.x >= before.x + before.width - 0.5, `${type}: ${own.x}`);
  if (process.env.SHOTS)
    await page.screenshot({ path: `${process.env.SHOTS}/handle-${type}.png` });
  if (!isInside)
    assert(own.x + own.width <= (await items.nth(1).boundingBox()).x + 0.5);
}

async function checkHandles() {
  await load(
    holder(
      'gallery',
      ['A', 'B', 'C'].map((n) => picture(n)),
      { look: 'grid' }
    )
  );
  await keepsOff('gallery-picture');
  await load(
    holder('link-buttons', [button('One'), button('Two')], { place: 'start' })
  );
  await keepsOff('link-button');
  const stat = (n) =>
    holder('stat', [heading(n), line1('x')], { trend: 'none' });
  await load(holder('stats', [stat('1'), stat('2')], { look: 'cards' }));
  await keepsOff('stat');
}

async function checkDrag() {
  await load(
    holder(
      'gallery',
      ['A', 'B', 'C'].map((n) => picture(n)),
      { look: 'grid' }
    )
  );
  const items = block('gallery-picture');
  const move = async (from, to, x) => {
    await grab(page, items.nth(from));
    const box = await items.nth(to).boundingBox();
    await page.mouse.move(box.x + box.width * x, box.y + box.height * 0.8, {
      steps: 8,
    });
    await page.waitForTimeout(100);
    const mark = await line(page).boundingBox();
    assert(mark.height > 60 && mark.width < 8, 'the line is upright');
    if (process.env.SHOTS)
      await page.screenshot({ path: `${process.env.SHOTS}/drag.png` });
    await page.mouse.up();
    await page.waitForTimeout(400);
  };
  const order = (...names) =>
    expectShape(
      `gallery[${names.map((n) => `gallery-picture[${n}]`).join(' | ')}] | -`
    );
  await move(2, 0, 0.2);
  await order('C', 'A', 'B');
  // The moved picture stays selected. Clicking the text ends that.
  await page.locator('[data-lexical-editor] > p').last().click();
  await move(0, 1, 0.8);
  await order('A', 'C', 'B');
  await press('Control+z');
  await order('C', 'A', 'B');
}

async function checkReaders() {
  const side = (title, tone, ...points) =>
    holder('pros-cons-side', [heading(title), ...points.map(line1)], { tone });
  await load(
    holder('gallery', [picture('A'), picture('', ''), picture('B')], {
      look: 'slide',
    }),
    holder(
      'pros-cons',
      [side('Pros', 'good', 'Fast', ''), side('', 'bad', '')],
      { look: 'columns' }
    )
  );
  assert.equal(await reader.locator('figure').count(), 2);
  await reader.getByText('1 / 2').waitFor();
  assert.equal(
    await reader.locator('[data-block="pros-cons-side"]').count(),
    1
  );
  assert.equal(await reader.locator('p:visible').count(), 2);
  const html = await page.evaluate(() =>
    window.tools.exportHtml(window.editor)
  );
  assert.equal(html.match(/<figure/g).length, 2);
  // The same in an editor nobody can write in, and back.
  assert.equal(await block('gallery-picture').count(), 3);
  await page.evaluate(() => window.editor.setEditable(false));
  const root = page.locator('[data-lexical-editor]').first();
  await root.getByText('1 / 2').waitFor();
  const seen = () =>
    root.locator('[data-block="gallery-picture"]:visible').count();
  assert.equal(await seen(), 2);
  if (process.env.SHOTS)
    await page.screenshot({
      path: `${process.env.SHOTS}/readers.png`,
      fullPage: true,
    });
  await page.evaluate(() => window.editor.setEditable(true));
  await editor.getByText('1 / 3').waitFor();
  assert.equal(await seen(), 3);
}

await run({ handles: checkHandles, drag: checkDrag, readers: checkReaders });
