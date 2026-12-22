/**
 * A document with 100 images next to the same text without them: typing,
 * scrolling and resizing, frame by frame.
 * BASE_URL=http://localhost:5423 node tests/e2e/image-many-flow.mjs
 */
import { documentOf, image, openImages, paragraph } from './image-support.mjs';
import { assert, launchBrowser } from './support.mjs';

const COUNT = 100;
const line =
  'The harbour was quiet, and the boats had been pulled up for the winter. ';
const blocks = (withImages) =>
  Array.from({ length: COUNT }, (_, i) => [
    paragraph(line.repeat(3)),
    ...(withImages
      ? [
          image(
            {
              src: `/picture/1200x${600 + (i % 7) * 60}-n${i}.svg`,
              width: 1200,
              height: 600 + (i % 7) * 60,
              displayWidth: [25, 50, 75, 100][i % 4],
              align: ['start', 'center', 'end'][i % 3],
            },
            i % 2 ? `Picture ${i}` : undefined
          ),
        ]
      : [paragraph(line), paragraph(line)]),
  ]).flat();

const quantile = (values, q) =>
  [...values].sort((a, b) => a - b)[Math.floor((values.length - 1) * q)] ?? 0;
const summary = (values) => ({
  median: Math.round(quantile(values, 0.5) * 10) / 10,
  p95: Math.round(quantile(values, 0.95) * 10) / 10,
  worst: Math.round(Math.max(...values) * 10) / 10,
});

/** Script and layout time of one key, without waiting for the next frame. */
const typing = (page) =>
  page.evaluate(() => {
    window.keys = [];
    const root = document.querySelector('[data-lexical-editor]');
    addEventListener(
      'keydown',
      () => {
        const start = performance.now();
        const { port1, port2 } = new MessageChannel();
        // The task after the key's own events: everything it caused is done.
        port1.onmessage = () => {
          root.getBoundingClientRect();
          window.keys.push(performance.now() - start);
        };
        port2.postMessage(0);
      },
      true
    );
  });

/** Time between frames while `act` runs. */
async function frames(page, act) {
  await page.evaluate(() => {
    window.frames = [];
    let last = performance.now();
    const tick = (now) => {
      window.frames.push(now - last);
      last = now;
      window.running = requestAnimationFrame(tick);
    };
    window.running = requestAnimationFrame(tick);
  });
  await act();
  return page.evaluate(() => {
    cancelAnimationFrame(window.running);
    return window.frames.slice(1);
  });
}

async function measure(browser, withImages) {
  const { page, context, errors } = await openImages(browser, {
    editors: [
      {
        state: documentOf(...blocks(withImages)),
        style: { height: 760 },
        className: 'h-full',
      },
    ],
  });
  await page.waitForTimeout(800);
  const text = page.locator('[data-lexical-editor] > p').first();
  await text.click();
  await typing(page);
  await page.keyboard.type('Typing in a long document stays quick. ', {
    delay: 15,
  });
  const keys = summary(await page.evaluate(() => window.keys));
  await page.mouse.move(500, 400);
  const scroll = summary(
    await frames(page, async () => {
      for (let i = 0; i < 90; i++) {
        await page.mouse.wheel(0, 260);
        await page.waitForTimeout(8);
      }
    })
  );
  let resize;
  if (withImages) {
    const picture = page.locator('figure img').nth(49);
    await picture.scrollIntoViewIfNeeded();
    await picture.click();
    const grip = page.locator('[data-image-handle=end]').first();
    await grip.waitFor();
    const { x, y, width, height } = await grip.boundingBox();
    const [left, top] = [x + width / 2, y + height / 2];
    await page.mouse.move(left, top);
    await page.mouse.down();
    resize = summary(
      await frames(page, async () => {
        for (let i = 0; i < 90; i++) {
          await page.mouse.move(left - 120 * Math.abs(Math.sin(i / 14)), top);
          await page.waitForTimeout(6);
        }
      })
    );
    await page.mouse.up();
  }
  assert(!errors.length, errors.join(' | '));
  await context.close();
  return { keys, scroll, ...(resize && { resize }) };
}

const browser = await launchBrowser();
try {
  const plain = await measure(browser, false);
  const many = await measure(browser, true);
  console.log(JSON.stringify({ plain, many }, null, 1));
  // Both runs share the machine, so the text-only document sets the scale.
  assert(
    many.keys.median <= plain.keys.median + 8,
    `a key takes ${many.keys.median} ms, ${plain.keys.median} ms without images`
  );
  assert(
    many.scroll.p95 <= plain.scroll.p95 + 17,
    `a scrolled frame takes ${many.scroll.p95} ms, ${plain.scroll.p95} ms without images`
  );
  console.log('ok    100 images');
} finally {
  await browser.close();
}
