import { fileURLToPath } from 'node:url';
import { launchBrowser, trackErrors } from './support.mjs';

const base = process.env.BASE_URL ?? 'http://127.0.0.1:5273';
const fixture =
  '/@fs' + fileURLToPath(new URL('./panels-fixture.html', import.meta.url));

/** Waits for a busy computer; the last value goes into the message. */
export async function until(read, message, tries = 50) {
  let last;
  for (let i = 0; i < tries; i += 1) {
    last = await read();
    if (last) return last;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`${message} (last: ${JSON.stringify(last)})`);
}

export async function open(browser, panel, query = '', options = {}) {
  const context = await browser.newContext({
    viewport: { width: 1200, height: 800 },
    permissions: ['clipboard-read', 'clipboard-write'],
    ...options,
  });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  const errors = trackErrors(page);
  await page.goto(`${base}${fixture}?panel=${panel}&${query}`);
  const editor = page.locator('[contenteditable][aria-label="Fixture"]');
  await editor.waitFor({ timeout: 30_000 });
  await page.waitForTimeout(300);
  return { page, editor, errors, context };
}

export const inText = (page) =>
  page.evaluate(() =>
    Boolean(document.activeElement?.closest('[aria-label="Fixture"]'))
  );

/** Selects words of the document the way a reader's drag would. */
export async function selectWords(page, words) {
  await page.evaluate((target) => {
    const root = document.querySelector('[aria-label="Fixture"]');
    root.focus();
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const start = walker.currentNode.data.indexOf(target);
      if (start < 0) continue;
      getSelection().setBaseAndExtent(
        walker.currentNode,
        start,
        walker.currentNode,
        start + target.length
      );
      return;
    }
    throw new Error(`No text: ${target}`);
  }, words);
  await page.waitForTimeout(120);
}

/** Runs the named checks and prints one line for each. */
export async function runChecks(checks) {
  const browser = await launchBrowser();
  let failed = 0;
  const queue = Object.entries(checks);
  const work = async () => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const [name, check] = next;
      try {
        await check(browser);
        console.log(`PASS ${name}`);
      } catch (error) {
        failed += 1;
        console.log(`FAIL ${name}: ${String(error.message).slice(0, 400)}`);
      }
    }
  };
  // Three pages at a time leave a shared computer usable.
  await Promise.all([work(), work(), work()]);
  await browser.close();
  if (failed) process.exitCode = 1;
}
