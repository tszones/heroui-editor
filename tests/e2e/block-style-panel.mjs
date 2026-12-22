/**
 * The style panel of a block: several switches in a row keep it open next to
 * its block, Escape goes back to the text, scrolling away closes it.
 * BASE_URL=http://localhost:5293 node tests/e2e/block-style-panel.mjs
 */
import { assert, launchBrowser, trackErrors } from './support.mjs';

const base = process.env.BASE_URL ?? 'http://127.0.0.1:5273';
const browser = await launchBrowser();
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
  });
  const errors = trackErrors(page);
  await page.goto(`${base}/components`);
  const card = page.locator('.style-card[data-style="code-plain"]');
  const panel = page.locator('[data-block-style-panel]');
  const code = card.locator('code').first();
  await card.scrollIntoViewIfNeeded();
  await code.click();
  await page.keyboard.press('End');
  // The caret at the end of a long line: turning wrapping off moves the text.
  await page.keyboard.insertText(`// ${'long text '.repeat(40)}`);
  await page.keyboard.press('Alt+F10');
  for (const name of ['Wrap lines', 'Wrap lines', 'Line numbers', 'Fold']) {
    const before = await code.getAttribute('data-block-options');
    await panel.getByRole('button', { name }).click();
    await page.waitForTimeout(400);
    assert((await panel.count()) === 1, `${name} keeps the panel open`);
    const after = await code.getAttribute('data-block-options');
    assert(before !== after, `${name} changes the block`);
    const [block, box] = [await code.boundingBox(), await panel.boundingBox()];
    const gap = Math.round(block.y - box.y - box.height);
    assert(gap >= 0 && gap <= 40, `${name} leaves the panel ${gap}px away`);
  }
  await page.keyboard.press('Escape');
  await panel.waitFor({ state: 'detached' });
  assert(
    await page.evaluate(() => document.activeElement.isContentEditable),
    'Escape returns to the text'
  );
  await page.keyboard.press('Alt+F10');
  await panel.waitFor();
  await page.waitForTimeout(400);
  await page.mouse.move(700, 900);
  await page.mouse.wheel(0, 200);
  await panel.waitFor({ state: 'detached' });
  assert(errors.length === 0, errors.join(' ; '));
  console.log('PASS block style panel');
} finally {
  await browser.close();
}
