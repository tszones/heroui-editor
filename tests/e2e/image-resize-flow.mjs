/**
 * Resizing with a mouse, a finger and the keyboard, measured on every frame.
 * BASE_URL=http://localhost:5423 node tests/e2e/image-resize-flow.mjs
 */
import {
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

const editors = (...blocks) => ({
  editors: [{ state: documentOf(...blocks) }],
});
const handle = (page, side) => page.locator(`[data-image-handle=${side}]`);
const width = async (page) =>
  (await saved(page)).find((node) => node.type === 'image').displayWidth;

/** Moves in small steps and notes the picture after every frame. */
async function drag(page, side, distance, { steps = 24, release = true } = {}) {
  const grip = await box(handle(page, side));
  const x = grip.left + grip.width / 2;
  const y = grip.top + grip.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  const frames = [];
  for (let i = 1; i <= steps; i++) {
    await page.mouse.move(x + (distance * i) / steps, y);
    frames.push(
      await page.evaluate(
        (at) =>
          new Promise((resolve) =>
            requestAnimationFrame(() => {
              const img = document.querySelector('figure img');
              const { left, right, width: w } = img.getBoundingClientRect();
              const { opacity } = getComputedStyle(img);
              resolve({
                at,
                left,
                right,
                width: w,
                opacity,
                src: img.currentSrc,
              });
            })
          ),
        (distance * i) / steps
      )
    );
  }
  if (release) await page.mouse.up();
  return frames;
}

const paddingBox = (figure) =>
  figure.evaluate((element) => element.clientWidth);

const scenarios = {
  async 'the edge follows the mouse and stays after release'(open) {
    const { page, picture, figure } = await open(
      editors(
        paragraph('Before'),
        image({ displayWidth: 62, align: 'center' }),
        paragraph('After')
      )
    );
    await picture.hover();
    await handle(page, 'end').waitFor();
    const start = await box(picture);
    const frames = await drag(page, 'end', -140);
    const last = frames.at(-1);
    const done = await box(picture);
    near(done.width, last.width, 0.01, 'same width after release');
    near(done.left, last.left, 0.01, 'same place after release');
    const column = await paddingBox(figure);
    for (const frame of frames) {
      // Outside the pull of a quarter the edge is under the pointer.
      const ratio = (frame.width / column) * 4;
      if (Math.abs(ratio - Math.round(ratio)) * (column / 4) < 17) continue;
      near(frame.right, start.right + frame.at, 1, 'edge under the pointer');
      near(
        start.left - frame.at,
        frame.left,
        1,
        'the other edge mirrors a centred image'
      );
    }
    const steps = frames.slice(1).map((f, i) => f.width - frames[i].width);
    assert(
      steps.every((step) => step <= 0.01),
      'the width only shrinks'
    );
    near((done.width / column) * 100, await width(page), 0.06, 'saved percent');
    await page.keyboard.press('Control+z');
    near((await box(picture)).width, start.width, 0.01, 'one undo');
    await page.keyboard.press('Control+y');
    near((await box(picture)).width, done.width, 0.01, 'redo');
  },

  async 'a quarter holds the width with a small pull'(open) {
    const { page, picture, figure } = await open(
      editors(image({ displayWidth: 60, align: 'start' }), paragraph('After'))
    );
    await picture.hover();
    await handle(page, 'end').waitFor();
    const column = await paddingBox(figure);
    const frames = await drag(page, 'end', column * -0.2, { steps: 60 });
    const half = frames.filter((f) => Math.abs(f.width - column / 2) < 0.5);
    assert(half.length >= 2, `holds at 50% for ${half.length} frames`);
    const steps = frames.slice(1).map((f, i) => frames[i].width - f.width);
    const step = (column * 0.2) / 60;
    assert(Math.max(...steps) < step * 2.2, `no jump: ${Math.max(...steps)}`);
  },

  async 'only the edge that moves has a handle'(open) {
    const { page, picture } = await open(
      editors(image({ displayWidth: 50, align: 'end' }), paragraph('After'))
    );
    await picture.hover();
    await handle(page, 'start').waitFor();
    assert((await handle(page, 'end').count()) === 0, 'one handle');
    const start = await box(picture);
    const frames = await drag(page, 'start', -80);
    near(frames.at(-1).right, start.right, 0.5, 'the far edge stays');
    near(frames.at(-1).left, start.left - 80, 1, 'the edge follows');
  },

  async 'a full image becomes centred without moving its text'(open) {
    const { page, picture, figure } = await open(
      editors(image({}, 'Caption'), paragraph('After'))
    );
    await picture.hover();
    await handle(page, 'start').waitFor();
    await drag(page, 'start', 100);
    const [node] = await saved(page);
    assert(node.align === 'center', 'saved as centred');
    const outer = await box(figure);
    const inner = await box(picture);
    near(inner.left - outer.left, outer.right - inner.right, 1, 'centred');
  },

  async 'right-to-left text mirrors the drag'(open) {
    const { page, picture } = await open({
      dir: 'rtl',
      ...editors(image({ displayWidth: 50, align: 'start' }), paragraph('ا')),
    });
    await picture.hover();
    await handle(page, 'end').waitFor();
    const start = await box(picture);
    const frames = await drag(page, 'end', -90);
    near(frames.at(-1).right, start.right, 0.5, 'start edge on the right');
    near(frames.at(-1).left, start.left - 90, 1, 'grows to the left');
  },

  async 'the ends stop and Escape cancels'(open) {
    const { page, picture, figure } = await open(
      editors(image({ displayWidth: 40, align: 'start' }), paragraph('After'))
    );
    await picture.hover();
    await handle(page, 'end').waitFor();
    const start = await box(picture);
    const column = await paddingBox(figure);
    // Past the text but inside the window: Firefox tests lose the mouse outside.
    const past = column - start.width + 30;
    const frames = await drag(page, 'end', past, { release: false });
    near(frames.at(-1).width, column, 0.5, 'stops at the text width');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(50);
    near((await box(picture)).width, start.width, 0.01, 'Escape restores');
    await page.mouse.up();
    assert((await width(page)) === 40, 'nothing saved');
  },

  async 'the toolbar steps aside while dragging'(open) {
    const { page, picture, toolbar } = await open(
      editors(
        paragraph('Before'),
        image({ displayWidth: 40, align: 'center' }),
        paragraph('After')
      )
    );
    await picture.click();
    await toolbar.waitFor();
    await drag(page, 'end', 60, { release: false });
    assert((await toolbar.count()) === 0, 'hidden during the drag');
    await page.mouse.up();
    await toolbar.waitFor();
    assert(
      /\d%/.test(await toolbar.innerText()),
      'and shows the new width after it'
    );
  },

  async 'arrow keys change the width in one undo step'(open) {
    const { page, picture } = await open(
      editors(image({ displayWidth: 40, align: 'center' }), paragraph('After'))
    );
    await picture.click();
    await handle(page, 'end').waitFor();
    await page.keyboard.press('Tab');
    const focused = () =>
      page.evaluate(() => document.activeElement.getAttribute('role'));
    assert((await focused()) === 'slider', 'Tab reaches the control');
    for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowRight');
    assert((await width(page)) === 45, `five steps: ${await width(page)}`);
    await page.keyboard.press('PageUp');
    assert((await width(page)) === 50, 'to the next ten');
    await page.keyboard.press('End');
    assert((await width(page)) === 100, 'text width');
    await page.keyboard.press('Control+z');
    assert((await width(page)) === 40, `one undo: ${await width(page)}`);
    await page.keyboard.press('Escape');
    assert((await focused()) !== 'slider', 'Escape goes back');
  },

  async 'a finger drags the handle of a selected image'(open) {
    const { page, picture, context } = await open(
      editors(
        paragraph('Before'),
        image({ displayWidth: 80, align: 'center' }),
        paragraph('After')
      ),
      {
        viewport: { width: 390, height: 800 },
        hasTouch: true,
        isMobile: true,
      }
    );
    await picture.tap();
    await handle(page, 'end').waitFor();
    const start = await box(picture);
    const grip = await box(handle(page, 'end'));
    assert(grip.width >= 44, 'wide enough for a finger');
    const session = await context.newCDPSession(page);
    const x = grip.left + grip.width / 2;
    const y = grip.top + grip.height / 2;
    const touch = (type, dx) =>
      session.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: type === 'touchEnd' ? [] : [{ x: x + dx, y }],
      });
    await touch('touchStart', 0);
    for (let i = 1; i <= 10; i++) await touch('touchMove', -2 * i);
    // The browser delivers finger moves once per frame.
    await page.waitForTimeout(100);
    const during = await box(picture);
    const label = await box(handle(page, 'end').getByText('%'));
    assert(label.width > label.height, 'the percentage stays on one line');
    await touch('touchEnd', 0);
    await page.waitForTimeout(100);
    near(during.width, start.width - 40, 2, 'follows the finger');
    near((await box(picture)).width, during.width, 0.01, 'stays on release');
    assert((await page.evaluate(() => scrollY)) === 0, 'page does not scroll');
  },

  async 'a quarter-width image stays readable on a phone'(open) {
    const { page, picture } = await open(
      editors(image({ displayWidth: 25 }, 'Small'), paragraph('After')),
      { viewport: { width: 390, height: 800 } }
    );
    assert((await box(picture)).width >= 190, 'at least 12rem');
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth
    );
    assert(overflow <= 0, `overflows by ${overflow}`);
  },

  async 'no movement is animated with reduced motion'(open) {
    const { page, picture } = await open(
      editors(image({ displayWidth: 50, align: 'center' }), paragraph('After')),
      { reducedMotion: 'reduce' }
    );
    await picture.click();
    await handle(page, 'end').waitFor();
    await page.waitForTimeout(600);
    const moving = await page.evaluate((toolbar) => {
      const elements = [
        ...document.querySelectorAll('figure *'),
        document.querySelector(toolbar),
      ];
      return elements
        .filter((element) => {
          const style = getComputedStyle(element);
          return (
            style.transitionDuration
              .split(',')
              .some((value) => Number.parseFloat(value) > 0.001) &&
            style.transitionProperty !== 'none'
          );
        })
        .map((element) => element.className);
    }, TOOLBAR);
    assert(moving.length === 0, `animated: ${moving.join(' | ')}`);
  },
};

await runScenarios(launchBrowser, scenarios);
