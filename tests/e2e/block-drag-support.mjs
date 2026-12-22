import { handle, settle } from './block-actions-support.mjs';

export const line = (page) => page.locator('[data-block-drop-line]');
export const ghost = (page) => page.locator('[data-block-ghost]');
export const lineBox = async (page) =>
  (await line(page).count()) ? line(page).boundingBox() : null;

const middle = (box) => ({
  x: box.x + box.width / 2,
  y: box.y + box.height / 2,
});

/** Presses the handle of a block and moves far enough to pick it up. */
export async function grab(page, block) {
  await block.hover();
  await settle(page);
  const start = middle(await handle(page).boundingBox());
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x, start.y + 6, { steps: 2 });
  await ghost(page).waitFor();
  return start;
}

/**
 * Moves the dragged block over another one. `y` and `x` are shares of its
 * size. Without `x` the pointer stays below the handle, `by` px to the side.
 */
export async function over(page, start, block, { x, y = 0.5, by = 0 } = {}) {
  const box = await block.boundingBox();
  const root = await block.evaluate((element) => {
    const item = element.closest('p, li, h1, h2, h3, blockquote') ?? element;
    const { top, height, left, width } = item.getBoundingClientRect();
    return { top, height, left, width };
  });
  await page.mouse.move(
    x === undefined ? start.x + by : root.left + root.width * x,
    box ? root.top + root.height * y : start.y,
    { steps: 8 }
  );
  await settle(page);
}

export async function drop(page) {
  await page.mouse.up();
  await ghost(page).waitFor({ state: 'detached' });
  // The blocks glide to their place. A busy machine takes longer to draw that.
  await page.waitForTimeout(260);
  await page.waitForFunction(
    () =>
      !document
        .querySelector('[aria-label="Fixture 1"]')
        .getAnimations({ subtree: true })
        // Tables have style animations that follow their scroll position.
        .some((animation) => !('animationName' in animation))
  );
  await settle(page);
}

export async function drag(page, block, target, where) {
  await over(page, await grab(page, block), target, where);
  await drop(page);
}

/** Notes in every frame where things are. Stops when it is called again. */
export async function watchFrames(page, texts) {
  await page.evaluate((names) => {
    const root = document.querySelector('[aria-label="Fixture 1"]');
    const frames = [];
    window.frames = frames;
    window.isWatching = true;
    const look = () => {
      if (!window.isWatching) return;
      const mark = document.querySelector('[data-block-drop-line]');
      const place = (name) => {
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
          if (walker.currentNode.data !== name) continue;
          const { top, left } =
            walker.currentNode.parentElement.getBoundingClientRect();
          return { top, left };
        }
        return null;
      };
      frames.push({
        time: performance.now(),
        line: mark?.getBoundingClientRect().top,
        ghost: Boolean(document.querySelector('[data-block-ghost]')),
        mark: ['[data-block-selected]', '[data-block-gutter] button']
          .map((selector) => document.querySelector(selector))
          .filter((element) =>
            element?.checkVisibility({
              opacityProperty: true,
              visibilityProperty: true,
            })
          )
          .map((element) => Math.round(element.getBoundingClientRect().top))
          .join(' '),
        places: Object.fromEntries(names.map((name) => [name, place(name)])),
      });
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  }, texts);
  return () =>
    page.evaluate(() => {
      window.isWatching = false;
      return window.frames;
    });
}

/** A finger on the screen, through the browser's own input. */
export async function finger(context, page) {
  const session = await context.newCDPSession(page);
  const send = (type, points) =>
    session.send('Input.dispatchTouchEvent', { type, touchPoints: points });
  let at = { x: 0, y: 0 };
  return {
    async down(point) {
      at = point;
      await send('touchStart', [at]);
    },
    async move(point, steps = 8) {
      const from = at;
      for (let step = 1; step <= steps; step++) {
        at = {
          x: from.x + ((point.x - from.x) * step) / steps,
          y: from.y + ((point.y - from.y) * step) / steps,
        };
        await send('touchMove', [at]);
        await page.waitForTimeout(16);
      }
    },
    up: () => send('touchEnd', []),
  };
}
