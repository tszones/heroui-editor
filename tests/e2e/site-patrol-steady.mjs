/**
 * Asks the AI demo for changes and expects the page to stay where it is.
 *
 * The browser keeps the first thing on screen in place when a page grows. Once
 * that was a button centered beside the demo: it moved down with every
 * suggestion, and the page followed it until the text had left the screen.
 */
export async function checkSteadyPage(page) {
  const demo = page.locator('.docs-example-demo').first();
  const ask = demo.locator('button[type="submit"]');
  await demo.locator('[data-lexical-editor]').waitFor({ timeout: 15000 });
  // The text above the button is what somebody watches while it changes.
  await ask.evaluate((button) => {
    const { top } = button.getBoundingClientRect();
    window.scrollBy({ top: top - innerHeight * 0.55, behavior: 'instant' });
  });
  await page.waitForTimeout(300);
  const before = await page.evaluate(() => Math.round(scrollY));
  await ask.click({ timeout: 5000 });
  await demo
    .locator('[data-suggestion-action="accept"]')
    .nth(2)
    .waitFor({ timeout: 15000 });
  await ask.waitFor({ timeout: 15000 });
  const moved = (await page.evaluate(() => Math.round(scrollY))) - before;
  if (Math.abs(moved) > 2)
    throw new Error(`the page scrolled ${moved}px while suggestions arrived`);
}
