import { setTimeout as sleep } from 'node:timers/promises';

/**
 * How long the next key may be on its way, on a slow machine. Not an error: a
 * shortcut of the system's own never reaches the page.
 */
const ARRIVES = 6_000;
/** Letters always arrive, and what is left of them would end up in the next page. */
const LETTERS_ARRIVE = 25_000;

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
  const patience = count > 1 ? LETTERS_ARRIVE : ARRIVES;
  let seen = 0;
  for (let last = Date.now(); Date.now() - last < patience; await sleep(30)) {
    const now = await page.evaluate(() => window.keysSeen);
    if (now >= count) return;
    if (now > seen) last = Date.now();
    seen = now;
  }
}
