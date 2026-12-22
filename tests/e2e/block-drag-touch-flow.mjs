import {
  createChecks,
  handle,
  launchEngine,
  readDoc,
  same,
  settle,
} from './block-actions-support.mjs';
import {
  drop,
  finger,
  ghost,
  grab,
  line,
  over,
  watchFrames,
} from './block-drag-support.mjs';
import { assert } from './support.mjs';

const { check, finish } = createChecks(await launchEngine());

const plain = { doc: 'Alpha\nBeta\nGamma\nDelta' };
const center = ({ x, y, width, height }) => ({
  x: x + width / 2,
  y: y + height / 2,
});
const scrolled = (page) =>
  page.evaluate(() => [
    window.scrollY,
    document.querySelector('[data-editor-scroll]').scrollTop,
  ]);

const phone = {
  viewport: { width: 390, height: 780 },
  hasTouch: true,
  isMobile: true,
  engines: ['chromium'],
};

await check(
  'a finger rests on the handle, then drags',
  { ...phone, query: { count: '80' } },
  async ({ page, content, context }) => {
    const touch = await finger(context, page);
    await content.getByText('Block 3 has').tap();
    await settle(page);
    const before = await readDoc(page);
    const swipe = center(await handle(page).boundingBox());
    await touch.down(swipe);
    await touch.move({ x: swipe.x, y: swipe.y + 60 });
    assert((await ghost(page).count()) === 0, 'a quick swipe drags nothing');
    await touch.up();
    await settle(page);
    same(await readDoc(page), before, 'and moves nothing');
    assert((await page.getByRole('menu').count()) === 0, 'and opens nothing');

    const grip = center(await handle(page).boundingBox());
    await touch.down(grip);
    await page.waitForTimeout(320);
    assert((await ghost(page).count()) === 1, 'picked up after a rest');
    const start = await scrolled(page);
    const target = await content.getByText('Block 6 has').boundingBox();
    await touch.move({ x: grip.x + 4, y: target.y + target.height - 2 });
    assert((await line(page).count()) === 1, 'a line shows the place');
    same(String(await scrolled(page)), String(start), 'the page stays put');
    await touch.up();
    await page.waitForTimeout(300);
    const order = (await readDoc(page)).split('\n').slice(3, 7);
    same(
      order.map((row) => row.split(' ')[1]).join(' '),
      '4 5 6 3',
      'dropped below'
    );
    assert((await page.getByRole('menu').count()) === 0, 'no menu');
  }
);

await check(
  'a finger at the edge scrolls on',
  { ...phone, query: { count: '80' } },
  async ({ page, content, context }) => {
    const touch = await finger(context, page);
    await content.getByText('Block 3 has').tap();
    await settle(page);
    const grip = center(await handle(page).boundingBox());
    await touch.down(grip);
    await page.waitForTimeout(320);
    await touch.move({ x: grip.x, y: 770 });
    await page.waitForFunction(() => {
      const frame = document.querySelector('[data-editor-scroll]');
      return Math.max(window.scrollY, frame.scrollTop) > 600;
    });
    await touch.move({ x: grip.x, y: 400 });
    await touch.up();
    await page.waitForTimeout(300);
    const at = (await readDoc(page))
      .split('\n')
      .indexOf('Block 3 has a line of text.');
    assert(at > 15, `far down: ${at}`);
  }
);

await check(
  'columns on a phone stay below each other',
  { ...phone, ...plain },
  async ({ page, content, context }) => {
    const touch = await finger(context, page);
    await content.getByText('Alpha').tap();
    await settle(page);
    const grip = center(await handle(page).boundingBox());
    await touch.down(grip);
    await page.waitForTimeout(320);
    const target = await content.getByText('Gamma').boundingBox();
    await touch.move({ x: 370, y: target.y + target.height / 2 + 6 });
    await touch.up();
    await page.waitForTimeout(300);
    same(await readDoc(page), 'Beta\nGamma\nAlpha\nDelta', 'no new column');
  }
);

const names = ['Alpha', 'Beta', 'Gamma', 'Delta'];

await check('every frame of a drop', plain, async ({ page, content }) => {
  const start = await grab(page, content.getByText('Alpha'));
  const stop = await watchFrames(page, names);
  await over(page, start, content.getByText('Gamma'), { y: 0.8 });
  await over(page, start, content.getByText('Delta'), { y: 0.2 });
  await drop(page);
  const frames = await stop();
  const lines = frames
    .map((frame) => frame.line)
    .filter((top) => typeof top === 'number');
  assert(
    lines.every((top, index) => index === 0 || top >= lines[index - 1] - 0.5),
    `the line only goes down: ${lines.join(' ')}`
  );
  assert(
    frames.every(({ places }) => names.every((name) => places[name])),
    'no text is ever missing'
  );
  const landing = frames.findIndex(({ ghost: held }) => !held);
  const marks = new Set(frames.slice(landing).map(({ mark }) => mark));
  marks.delete('');
  assert(marks.size <= 2, `nothing chases the block: ${[...marks]}`);
  const last = frames.at(-1).places.Alpha;
  const way = frames
    .slice(landing)
    .map(({ places }) => Math.abs(places.Alpha.top - last.top));
  // On a busy machine the first frame can come after the whole glide.
  const wait = frames[landing].time - frames[landing - 1].time;
  assert(way[0] > 4 || wait > 120, 'starts where it was let go');
  assert(
    way.every((left, index) => index === 0 || left <= way[index - 1] + 0.5),
    `and only comes closer: ${way.map(Math.round).join(' ')}`
  );
});

await check(
  'reduced motion',
  { ...plain, reducedMotion: 'reduce' },
  async ({ page, content }) => {
    const start = await grab(page, content.getByText('Alpha'));
    const box = await ghost(page).boundingBox();
    assert(Math.abs(box.x - start.x - 14) < 1, 'the ghost is at the pointer');
    await over(page, start, content.getByText('Gamma'), { y: 0.8 });
    const stop = await watchFrames(page, names);
    await drop(page);
    const frames = await stop();
    const tops = frames
      .filter(({ ghost: held }) => !held)
      .map(({ places }) => places.Alpha.top);
    assert(new Set(tops).size === 1, `straight to its place: ${tops}`);
  }
);

await check(
  '1000 blocks',
  { query: { count: '1000', height: '700' }, engines: ['chromium'] },
  async ({ page, content }) => {
    const start = await grab(page, content.getByText('Block 3 has'));
    const stop = await watchFrames(page, []);
    for (let step = 0; step < 60; step++)
      await page.mouse.move(start.x + (step % 7), start.y + 20 + step * 8);
    const frames = await stop();
    const times = frames
      .slice(1)
      .map(({ time }, index) => time - frames[index].time)
      .sort((a, b) => a - b);
    const cost = await page.evaluate(
      async ([x, y]) => {
        const spent = [];
        for (let step = 0; step < 100; step++) {
          const from = performance.now();
          document.dispatchEvent(
            new PointerEvent('pointermove', {
              pointerId: 1,
              clientX: x,
              clientY: y + ((step * 37) % 500),
            })
          );
          spent.push(performance.now() - from);
          await new Promise(requestAnimationFrame);
        }
        spent.sort((a, b) => a - b);
        return [spent[50], spent[95], spent[99]];
      },
      [start.x, start.y]
    );
    const frame = [times[times.length >> 1], times.at(-1)].map(Math.round);
    await over(page, start, content.getByText('Block 14 has'), { y: 0.8 });
    const from = Date.now();
    await drop(page);
    console.log(JSON.stringify({ frame, move: cost, drop: Date.now() - from }));
    assert(cost[0] < 4, `a move costs ${cost}`);
    assert(frame[0] < 34, `frames of ${frame}`);
  }
);

await finish();
