/** Milliseconds a frame may take on an ordinary phone, a quarter as fast. */
const limits = { middle: 25, slow: 60 };
export const slowdown = 4;

/** Runs in the page: scrolls on in every frame and notes how long it took. */
async function scrollOn({ milliseconds, step }) {
  const page = document.scrollingElement;
  const canvas = document.querySelector('[data-editor-scroll]');
  const scroller = page.scrollHeight > innerHeight * 3 ? page : canvas;
  const isLeft = () =>
    scroller.scrollTop + scroller.clientHeight < scroller.scrollHeight - 5;
  let searches = 0;
  const elementsFromPoint = document.elementsFromPoint;
  document.elementsFromPoint = function count(...point) {
    searches += 1;
    return elementsFromPoint.apply(this, point);
  };
  const frames = [];
  const start = performance.now();
  let last = start;
  while (last - start < milliseconds && isLeft()) {
    scroller.scrollBy({ top: step, behavior: 'instant' });
    await new Promise(requestAnimationFrame);
    const now = performance.now();
    frames.push(now - last);
    last = now;
  }
  delete document.elementsFromPoint;
  frames.sort((a, b) => a - b);
  const at = (part) => Math.round(frames[Math.floor(frames.length * part)]);
  return {
    count: frames.length,
    middle: at(0.5),
    slow: at(0.95),
    longest: Math.round(frames.at(-1)),
    searches,
  };
}

/** Frames of a scroll with the processor slowed down. Needs Chrome. */
export async function measureScroll(page, { seconds = 10, step = 50 } = {}) {
  const session = await page.context().newCDPSession(page);
  const slow = (rate) =>
    session.send('Emulation.setCPUThrottlingRate', { rate });
  await slow(slowdown);
  try {
    return await page.evaluate(scrollOn, {
      milliseconds: seconds * 1000,
      step,
    });
  } finally {
    await slow(1);
    await session.detach();
  }
}

/** Runs in the page: only the words and pictures, with nothing to run. */
function keepWords() {
  const copy = document.querySelector('[data-lexical-editor]').cloneNode(true);
  const main = document.createElement('main');
  main.append(...copy.childNodes);
  document.body.replaceChildren(main);
  scrollTo(0, 0);
}

export async function measurePlainPage(page, options) {
  await page.evaluate(keepWords);
  await page.waitForTimeout(500);
  return measureScroll(page, options);
}

/**
 * Other work on the computer slows the plain page down just as much, so a
 * page may take longer when that does. The limits are for a quiet computer.
 */
export function tooSlow(frames, plain) {
  const middle = Math.max(limits.middle, plain.middle * 1.5);
  const slow = Math.max(limits.slow, plain.slow * 1.5);
  if (frames.middle <= middle && frames.slow <= slow) return null;
  return `frames take ${frames.middle} ms, the slowest 5% ${frames.slow} ms; at most ${middle} and ${slow}, a plain page takes ${plain.middle} and ${plain.slow}`;
}
