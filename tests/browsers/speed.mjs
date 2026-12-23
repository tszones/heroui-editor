/**
 * Measures how long the page takes to answer a key, a press or a move: from
 * the moment the event was made until its frame has been drawn.
 */
const events = [
  'keydown',
  'pointerdown',
  'pointermove',
  'pointerup',
  'paste',
  'wheel',
];

/** Must run before the page loads, so that it hears an event first. */
export const watchSpeed = (page) =>
  page.addInitScript((types) => {
    const waits = [];
    const channel = new MessageChannel();
    const drawn = [];
    // A message posted from a frame arrives once that frame is drawn.
    channel.port1.onmessage = () => drawn.shift()?.();
    const onEvent = ({ type, timeStamp }) =>
      requestAnimationFrame(() => {
        drawn.push(() => waits.push([type, performance.now() - timeStamp]));
        channel.port2.postMessage(null);
      });
    for (const type of types)
      window.addEventListener(type, onEvent, { capture: true, passive: true });
    window.speed = { waits, frames: null };
  }, events);

/** Two frames and a task: everything an event has started is drawn. */
const drawn = (page) =>
  page.evaluate(
    () =>
      new Promise((done) =>
        requestAnimationFrame(() =>
          requestAnimationFrame(() => setTimeout(done))
        )
      )
  );

/** The waits, in ms, of the events of one type that `act` causes. */
export async function waitsFor(page, type, act) {
  await drawn(page);
  await page.evaluate(() => {
    window.speed.waits.length = 0;
  });
  await act();
  await drawn(page);
  return page.evaluate(
    (wanted) =>
      window.speed.waits.flatMap(([name, ms]) => (name === wanted ? [ms] : [])),
    type
  );
}

/** The time between two frames, in ms, while `act` runs. */
export async function framesDuring(page, act) {
  await drawn(page);
  await page.evaluate(() => {
    const frames = [];
    window.speed.frames = frames;
    const next = (last) =>
      requestAnimationFrame((now) => {
        if (window.speed.frames !== frames) return;
        frames.push(now - last);
        next(now);
      });
    requestAnimationFrame(next);
  });
  await act();
  return page.evaluate(() => {
    const { frames } = window.speed;
    window.speed.frames = null;
    return frames;
  });
}

/** The value that `share` of all values stay under. */
export function quantile(values, share) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.max(0, Math.ceil(sorted.length * share) - 1)] ?? 0;
}
