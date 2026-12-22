/**
 * Images beside each other: the line between them, the keyboard, the toolbar.
 * BASE_URL=http://localhost:5423 node tests/e2e/image-row-flow.mjs
 */
import {
  assertFits,
  box,
  documentOf,
  image,
  near,
  paragraph,
  runScenarios,
  saved,
  TOOLBAR,
} from './image-support.mjs';
import { assert, launchBrowser } from './support.mjs';

const picture = (width, height, name, fields = {}, caption) =>
  image(
    {
      src: `/picture/${width}x${height}-${name}.svg`,
      width,
      height,
      ...fields,
    },
    caption
  );
const beside = { row: true };
const three = () =>
  documentOf(
    paragraph('Before'),
    picture(1600, 900, 'sea'),
    picture(900, 1200, 'tower', beside, 'The tower'),
    picture(800, 800, 'harbor', beside),
    paragraph('After')
  );
const only = (state, extra) => ({ editors: [{ state, ...extra }] });

const boxes = (page) =>
  page.locator('figure img').evaluateAll((all) =>
    all.map((element) => {
      const { left, top, width, height } = element.getBoundingClientRect();
      return { left, top, width, height, right: left + width };
    })
  );
const handle = (page, side) => page.locator(`[data-image-handle=${side}]`);
const names = async (page) =>
  (await saved(page))
    .filter(({ type }) => type === 'image')
    .map(({ src, row }) => (row ? '+' : '') + /-(\w+)\./.exec(src)?.[1])
    .join(' ');
const shares = async (page) =>
  (await saved(page))
    .filter(({ type }) => type === 'image')
    .map(({ rowShare }) => rowShare);
const undo = (page) => page.keyboard.press('ControlOrMeta+z');

/** Drags the line in small steps and measures the row after every frame. */
async function drag(page, side, distance, { steps = 30, release = true } = {}) {
  const grip = await box(handle(page, side));
  const [x, y] = [grip.left + grip.width / 2, grip.top + grip.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  const frames = [];
  for (let step = 1; step <= steps; step++) {
    await page.mouse.move(x + (distance * step) / steps, y);
    await page.evaluate(() => new Promise(requestAnimationFrame));
    frames.push(await boxes(page));
  }
  if (release) await page.mouse.up();
  return frames;
}

const scenarios = {
  async 'the pictures of a row are equally high'(open) {
    for (const reader of [false, true])
      for (const dir of ['ltr', 'rtl']) {
        const { page } = await open({ ...only(three()), reader, dir });
        const row = await boxes(page);
        for (const { top, height } of row) {
          near(top, row[0].top, 0.5, `${dir} top`);
          near(height, row[0].height, 1, `${dir} height`);
        }
        const text = await box(page.locator('p').first());
        const left = Math.min(...row.map((one) => one.left));
        const right = Math.max(...row.map((one) => one.right));
        near(left, text.left, 1, `${dir} fills the text`);
        near(right, text.right, 1, `${dir} fills the text`);
      }
  },

  async 'the line follows the mouse and stays after release'(open) {
    const { page } = await open(only(three()));
    const before = await boxes(page);
    await page.locator('figure img').first().hover();
    await handle(page, 'end').waitFor();
    assert((await handle(page, 'start').count()) === 0, 'no outer handle');
    const frames = await drag(page, 'end', -150);
    let last = before[0].width;
    for (const [index, [first, second, third]] of frames.entries()) {
      const wanted = before[0].width - (150 * (index + 1)) / frames.length;
      near(first.width, wanted, 11, `frame ${index}`);
      assert(first.width <= last + 0.6, `frame ${index} goes back`);
      last = first.width;
      near(third.left, before[2].left, 1, 'the third one stays');
      near(third.width, before[2].width, 1, 'the third one stays');
      near(first.top, before[0].top, 0.5, 'one line');
      near(second.top, before[0].top, 0.5, 'one line');
    }
    await page.waitForTimeout(200);
    const after = await boxes(page);
    for (const [index, one] of after.entries())
      near(one.width, frames.at(-1)[index].width, 0.3, 'after release');
    const saves = await shares(page);
    near(
      saves.reduce((sum, share) => sum + share, 0),
      100,
      0.05,
      'saved'
    );
    await undo(page);
    await page.waitForTimeout(100);
    for (const [index, one] of (await boxes(page)).entries())
      near(one.width, before[index].width, 0.3, 'one undo');
    assert(
      (await shares(page)).every((share) => share === undefined),
      'undo'
    );
  },

  async 'it rests where the pictures are equally high'(open) {
    // Tall enough that a high picture brings no scroll bar.
    const { page } = await open(only(three()), {
      viewport: { width: 1000, height: 1400 },
    });
    const before = await boxes(page);
    await page.locator('figure img').first().click();
    await drag(page, 'end', -120);
    const [narrow] = await boxes(page);
    await drag(page, 'end', before[0].width - narrow.width - 4);
    const even = await shares(page);
    assert(
      even.every((share) => share === undefined),
      `even: ${even}`
    );
    for (const [index, one] of (await boxes(page)).entries())
      near(one.width, before[index].width, 0.3, 'back');
    // Past the end the line stops, and Escape gives up.
    const frames = await drag(page, 'end', -2000, { release: false });
    assert(frames.at(-1)[0].width >= 47, 'still wide enough to grab');
    await page.keyboard.press('Escape');
    await page.mouse.up();
    for (const [index, one] of (await boxes(page)).entries())
      near(one.width, before[index].width, 0.3, 'Escape');
    // At the other end the last image stays where it was.
    for (const row of await drag(page, 'end', 600))
      near(row[2].right, before[2].right, 1, 'the row keeps its width');
  },

  async 'right to left the line follows the mouse too'(open) {
    const { page } = await open({ ...only(three()), dir: 'rtl' });
    const before = await boxes(page);
    await page.locator('figure img').first().hover();
    const frames = await drag(page, 'end', 100);
    near(frames.at(-1)[0].width, before[0].width - 100, 11, 'narrower');
    near(frames.at(-1)[0].right, before[0].right, 1, 'start edge stays');
  },

  async 'the keyboard moves the line, one step to undo'(open) {
    const { page } = await open(only(three()));
    const before = await boxes(page);
    await page.locator('figure img').nth(1).click();
    await handle(page, 'end').waitFor();
    await page.keyboard.press('Tab');
    const slider = page.locator('[role=slider]:focus');
    await slider.waitFor();
    const from = Number(await slider.getAttribute('aria-valuenow'));
    for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
    const to = Number(await slider.getAttribute('aria-valuenow'));
    near(to, Math.floor(from) + 3, 0.01, 'three steps');
    const after = await boxes(page);
    assert(after[1].width > before[1].width + 10, 'wider');
    near(after[0].width, before[0].width, 1, 'the first one stays');
    await page.keyboard.press('Escape');
    await undo(page);
    for (const [index, one] of (await boxes(page)).entries())
      near(one.width, before[index].width, 0.3, 'one undo');
  },

  async 'the toolbar makes a row and takes it apart'(open) {
    const state = documentOf(
      paragraph('Before'),
      picture(1600, 900, 'sea', { displayWidth: 60, align: 'center' }),
      picture(900, 1200, 'tower', { displayWidth: 30 }),
      paragraph('After')
    );
    const { page } = await open(only(state, { toolbar: true }));
    const before = await boxes(page);
    await page.locator('figure img').first().click();
    const toolbar = page.locator(TOOLBAR);
    const button = toolbar.getByRole('button', { name: 'Side by side' });
    await button.click();
    assert((await names(page)) === 'sea +tower', await names(page));
    const row = await boxes(page);
    near(row[0].height, row[1].height, 1, 'equally high');
    assert(
      (await toolbar.getByRole('button', { name: /Image width/ }).count()) ===
        0,
      'the row decides the width'
    );
    await button.click();
    assert((await names(page)) === 'sea tower', await names(page));
    for (const [index, one] of (await boxes(page)).entries())
      near(one.width, before[index].width, 0.3, 'its own width again');
    await undo(page);
    assert((await names(page)) === 'sea +tower', 'undo');
  },

  async 'arrow keys walk through a row and out of it'(open) {
    const { page } = await open(only(three()));
    const selected = () =>
      page
        .locator('figure:has([data-image-ring]) img')
        .getAttribute('src', { timeout: 2000 });
    await page.locator('figure img').first().click();
    await page.keyboard.press('ArrowRight');
    assert((await selected()).includes('tower'), 'second');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.type('Old ');
    await page.keyboard.press('End');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.type('Later ');
    const [, , tower, , last] = await saved(page);
    const words = (node) => node.children.map(({ text }) => text).join('');
    assert(words(tower.$slots.caption) === 'Old The tower', 'the caption');
    assert(words(last) === 'Later After', words(last));
    await page.locator('figure img').nth(2).click();
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    assert((await selected()).includes('sea'), 'first');
    await page.keyboard.press('Enter');
    await page.keyboard.type('Below the row');
    const types = (await saved(page)).map(({ type }) => type).join(' ');
    assert(types === 'paragraph image image image paragraph paragraph', types);
  },

  async 'a phone shows them below each other'(open) {
    for (const reader of [false, true]) {
      const { page } = await open(
        { ...only(three(), { toolbar: true }), reader },
        { viewport: { width: 390, height: 844 } }
      );
      const row = await boxes(page);
      for (const [index, one] of row.entries()) {
        near(one.width, row[0].width, 1, 'full width');
        if (index > 0)
          assert(one.top > row[index - 1].top + row[index - 1].height, 'below');
      }
      await assertFits(page, 'phone');
      if (reader) continue;
      await page.locator('figure img').nth(1).click();
      await page.locator(TOOLBAR).waitFor();
      assert((await handle(page, 'end').count()) === 0, 'nothing to drag');
    }
  },

  async 'several files at once stand in rows'(open) {
    const { page } = await open(
      only(documentOf(paragraph()), { upload: true })
    );
    await page.locator('[data-lexical-editor]').click();
    await page.evaluate(() => {
      const data = new DataTransfer();
      const draw = (name, width, height) =>
        data.items.add(
          new File(
            [
              `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="teal"/></svg>`,
            ],
            name,
            { type: 'image/svg+xml' }
          )
        );
      for (const [index, size] of [
        [400, 300],
        [300, 400],
        [500, 300],
        [300, 300],
        [600, 300],
      ].entries())
        draw(`file${index}.svg`, ...size);
      document
        .querySelector('[data-lexical-editor]')
        .dispatchEvent(window.pasteEvent(data));
    });
    await page.locator('figure img').nth(4).waitFor();
    await page.waitForTimeout(300);
    const rows = (await saved(page))
      .filter(({ type }) => type === 'image')
      .map(({ row }) => (row ? '+' : '.'))
      .join('');
    assert(rows === '.++.+', rows);
    const [a, b, c, d, e] = await boxes(page);
    near(a.height, b.height, 1, 'first row');
    near(a.height, c.height, 1, 'first row');
    near(d.height, e.height, 1, 'second row');
  },
};

await runScenarios(launchBrowser, scenarios);
