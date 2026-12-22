import { setTimeout as sleep } from 'node:timers/promises';

/**
 * How long the next key may be on its way. Not an error: a shortcut of the system's
 * own never reaches the page.
 */
const ARRIVES = 3_000;

/** Sends keys and waits until the page has seen them all. */
export async function delivered(page, count, send) {
  await page.evaluate(() => {
    if (window.keysSeen === undefined)
      addEventListener(
        'keydown',
        ({ key }) => {
          if (!/^(Shift|Alt|Control|Meta|CapsLock)$/.test(key))
            window.keysSeen += 1;
        },
        true
      );
    window.keysSeen = 0;
  });
  await send();
  let seen = 0;
  for (let last = Date.now(); Date.now() - last < ARRIVES; await sleep(30)) {
    const now = await page.evaluate(() => window.keysSeen);
    if (now >= count) return;
    if (now > seen) last = Date.now();
    seen = now;
  }
}
