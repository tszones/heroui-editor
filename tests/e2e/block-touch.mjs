/**
 * On a phone the buttons beside a block's text are at least 44 px, and a link
 * preview can be removed in every style.
 *
 *   BASE_URL=http://127.0.0.1:5273 node tests/e2e/block-touch.mjs
 */
import assert from 'node:assert/strict';
import { chromium, devices } from 'playwright';

const base = process.env.BASE_URL ?? 'http://127.0.0.1:5273';
const browser = await chromium.launch();
const context = await browser.newContext(devices['Pixel 7']);
const page = await context.newPage();
page.setDefaultTimeout(40_000);

const readSmall = (card) =>
  card.evaluate((element) => {
    const controls = element.querySelectorAll('[data-lexical-editor] button');
    return [...controls].flatMap((control) => {
      const { width, height } = control.getBoundingClientRect();
      const label = control.getAttribute('aria-label') ?? control.textContent;
      // The callout icon is small and takes touches around it.
      if (!width || control.closest('[data-callout-head]')) return [];
      return width < 44 || height < 44 ? [`${label} ${width}x${height}`] : [];
    });
  });

try {
  await page.goto(`${base}/components`, { waitUntil: 'domcontentloaded' });
  for (const group of ['codeBlocks', 'numberedLists', 'quotes', 'links']) {
    const cards = page.locator(
      `.style-grid[data-group="${group}"] .style-card`
    );
    await cards.first().waitFor();
    for (const card of await cards.all()) {
      await card.scrollIntoViewIfNeeded();
      await card.locator('[contenteditable="true"]').first().waitFor();
      const style = await card.getAttribute('data-style');
      assert.deepEqual(await readSmall(card), [], `${style} has small buttons`);
      if (group !== 'links') continue;
      const remove = card.getByRole('button', { name: /^Remove / });
      await remove.tap();
      await remove.waitFor({ state: 'detached' });
      console.info(`${style}: removed`);
    }
  }
  console.info('block-touch: ok');
} finally {
  await browser.close();
}
