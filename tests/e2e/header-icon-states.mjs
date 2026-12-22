import { assert } from './support.mjs';

async function waitForBackground(page, selector, background, matches) {
  await page.waitForFunction(
    ({ selector, background, matches }) => {
      const element = document.querySelector(`.site-header ${selector}`);
      return (
        element &&
        (getComputedStyle(element).backgroundColor === background) === matches
      );
    },
    { selector, background, matches }
  );
}

export async function verifyHeaderIconStates(page, header) {
  const theme = await header.locator('.theme-trigger').boundingBox();
  const background = await header
    .locator('.theme-trigger')
    .evaluate((element) => getComputedStyle(element).backgroundColor);
  for (const selector of ['.header-github', '.header-language-trigger']) {
    const icon = header.locator(selector);
    const box = await icon.boundingBox();
    assert(
      box && box.width === 32 && box.height === 32,
      `${selector} has a 32px square hit area`
    );
    assert(
      theme &&
        Math.abs(box.y + box.height / 2 - theme.y - theme.height / 2) < 1,
      `${selector} aligns with the theme control`
    );
    await page.mouse.move(0, 0);
    await waitForBackground(page, selector, background, true);
    await icon.hover();
    await waitForBackground(page, selector, background, false);
    await page.keyboard.press('Tab');
    await icon.focus();
    assert(
      await icon.evaluate((element) => {
        const style = getComputedStyle(element);
        return (
          element.matches(':focus-visible') && style.outlineStyle !== 'none'
        );
      }),
      `${selector} has a visible keyboard focus ring`
    );
    await icon.evaluate((element) => element.blur());
    await page.mouse.move(0, 0);
  }
}
