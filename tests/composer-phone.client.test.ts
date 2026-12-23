import { expect, test } from 'bun:test';
import { devices, type Page } from 'playwright';
import { open, serveComposer, state } from './composer-client.page.ts';

serveComposer();

test('Escape stops a message on its way and keeps the caret', async () => {
  const { page, text, errors } = await open();
  await page.evaluate('fixture.hold = true');
  await page.keyboard.type('long');
  await page.keyboard.press('Enter');
  await page.waitForFunction('fixture.replies.length === 1');
  await page.keyboard.press('Escape');
  await page.waitForFunction('fixture.aborted === 1');
  expect((await state(page)).isSending).toBe(false);
  expect((await state(page)).error).toBeFalsy();
  expect(await text.evaluate((el) => el === document.activeElement)).toBe(true);
  expect(errors).toEqual([]);
});

/** Stands in for a keyboard: headless browsers have none. */
const keyboard = `
  const view = Object.assign(new EventTarget(), {
    offsetTop: 0, offsetLeft: 0, scale: 1,
    get pageTop() { return scrollY; },
    get pageLeft() { return scrollX; },
    get width() { return innerWidth; },
    height: innerHeight,
  });
  Object.defineProperty(window, 'visualViewport', { value: view });
  window.keyboard = (height) => {
    view.height = innerHeight - height;
    view.dispatchEvent(new Event('resize'));
  };
`;
const phone = { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } };

/** How far the box reaches below the top of the keyboard. */
const covered = (page: Page) =>
  page.evaluate(() => {
    const frame = document.querySelector('[data-editor-frame]');
    const bottom = frame?.getBoundingClientRect().bottom ?? 0;
    return bottom - (window.visualViewport?.height ?? 0);
  });

test('the box with its buttons stays above a phone keyboard', async () => {
  const { page, errors } = await open(phone, keyboard);
  const look = async (css: string) => {
    await page.evaluate((style) => {
      document.body.style.cssText = style;
      scrollTo(0, 0);
    }, css);
    await page.evaluate('keyboard(336)');
    await page.waitForTimeout(300);
    const frame = page.locator('[data-editor-frame]');
    const result = {
      covered: await covered(page),
      scrolled: await page.evaluate(() => scrollY),
      lift: await frame.evaluate((el) => (el as HTMLElement).style.translate),
    };
    await page.evaluate('keyboard(0)');
    await page.waitForTimeout(300);
    const after = await frame.evaluate(
      (el) => (el as HTMLElement).style.translate
    );
    return { ...result, after };
  };

  const page1 = await look('margin: 0; padding: 600px 0 1200px');
  expect(page1.covered).toBeLessThanOrEqual(-7);
  expect(page1.scrolled).toBeGreaterThan(0);
  expect(page1.lift).toBe('');

  // A chat that fills the screen has nothing to scroll.
  const page2 = await look(
    'margin: 0; height: 844px; box-sizing: border-box; padding-top: 640px; overflow: hidden'
  );
  expect(page2.covered).toBeLessThanOrEqual(-7);
  expect(page2.scrolled).toBe(0);
  expect(page2.lift).toStartWith('0px -');
  expect(page2.after).toBe('');
  expect(errors).toEqual([]);
});

test('it also does where the page gets shorter for the keyboard', async () => {
  const { page, errors } = await open(phone);
  await page.evaluate(() => {
    document.body.style.cssText = 'margin: 0; padding: 480px 0 1200px';
    scrollTo(0, 0);
  });
  await page.setViewportSize({ width: 390, height: 508 });
  await page.waitForTimeout(400);
  expect(await covered(page)).toBeLessThanOrEqual(-7);
  // The text gets longer while the keyboard is open.
  for (const word of ['One', 'Two', 'Three', 'Four']) {
    await page.keyboard.type(word);
    await page.keyboard.press('Enter');
  }
  await page.waitForTimeout(400);
  expect(await covered(page)).toBeLessThanOrEqual(-7);
  expect(errors).toEqual([]);
});

test('a scrolling panel shows the whole box, and a tall box stays put', async () => {
  const { page, errors } = await open(phone, keyboard);
  const box = () =>
    page.evaluate(() => {
      const frame = document.querySelector('[data-editor-frame]');
      const { top = 0, bottom = 0 } = frame?.getBoundingClientRect() ?? {};
      return { top, bottom };
    });
  // The panel ends at 400, well above the keyboard at 508.
  await page.evaluate(() => {
    document.body.style.cssText = 'margin: 0; height: 400px; overflow: auto';
    document.documentElement.style.overflow = 'hidden';
    const root = document.body.querySelector('div');
    if (root) root.style.padding = '380px 0 300px';
  });
  await page.evaluate('keyboard(336)');
  await page.waitForTimeout(300);
  expect((await box()).bottom).toBeLessThanOrEqual(393);

  await page.evaluate('keyboard(0)');
  await page.evaluate(() => {
    const frame = document.querySelector('[data-editor-frame]');
    if (frame instanceof HTMLElement) frame.style.minHeight = '700px';
    document.body.scrollTop = 200;
  });
  await page.waitForTimeout(300);
  const { top } = await box();
  await page.evaluate('keyboard(336)');
  await page.waitForTimeout(300);
  expect((await box()).top).toBe(top);
  expect(errors).toEqual([]);
});
