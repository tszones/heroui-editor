import { verifyNoFlash } from './landing-flash.mjs';
import { assert } from './support.mjs';

const preset = (page) =>
  page.evaluate(() => document.documentElement.dataset.themePreset);
const revealing = (page) =>
  page.evaluate(() => document.documentElement.dataset.themeReveal ?? null);

/** Real pointer input: a locator click would wait until the page is free. */
async function clickStrip(page, name) {
  const point = await page
    .locator(`.poster-strip[data-strip^="${name}"]`)
    .evaluate((strip) => {
      const box = strip.getBoundingClientRect();
      const edge = (side) =>
        Number.parseFloat(strip.style.getPropertyValue(side)) / 100;
      const middle = (edge('--left') + 1 - edge('--right')) / 2;
      return { x: box.left + box.width * middle, y: box.top + 120 };
    });
  await page.mouse.click(point.x, point.y);
}

async function settled(page, name, label) {
  await page.waitForFunction(
    () => !document.documentElement.dataset.themeReveal
  );
  await page.waitForTimeout(150);
  const current = await preset(page);
  assert(current === name, `${label}: ended on ${current}, not ${name}`);
}

/** The last strip clicked wins, however soon after the first it was clicked. */
async function verifyQuickSwitches(page) {
  for (const [first, second, gap] of [
    ['mint', 'sky', 150],
    ['mouve', 'mint', 300],
    ['default', 'brutalism', 500],
    ['sky', 'default', 600],
  ]) {
    await clickStrip(page, first);
    await page.waitForTimeout(gap);
    await clickStrip(page, second);
    await page.waitForFunction(
      (name) => document.documentElement.dataset.themePreset === name,
      second,
      { timeout: 3000 }
    );
    await settled(page, second, `${first} then ${second} after ${gap}ms`);
    const open = await page
      .locator('.poster-strip[data-active]')
      .getAttribute('data-strip');
    assert(open.startsWith(second), `${second} stays open under the pointer`);
    const stored = await page.evaluate(
      () => JSON.parse(localStorage.getItem('heroui-editor-theme')).preset
    );
    assert(stored === second, `${second} is the stored theme`);
  }
}

async function verifyHeadlineDuringReveal(page) {
  await clickStrip(page, 'mint');
  await page.waitForFunction(() =>
    document
      .getAnimations()
      .some(
        ({ effect }) => effect.pseudoElement === '::view-transition-old(root)'
      )
  );
  const words = await page.locator('h1 > :first-child').boundingBox();
  await page.mouse.click(words.x + words.width / 2, words.y + words.height / 2);
  const playing = await page.evaluate(() =>
    Boolean(document.documentElement.dataset.themeReveal)
  );
  await page.locator('.hero-title [contenteditable="true"]').waitFor();
  await page.waitForFunction(() =>
    document.activeElement?.matches('.hero-title [contenteditable="true"]')
  );
  const editing = await page.evaluate(() =>
    Boolean(
      document.activeElement?.matches('.hero-title [contenteditable="true"]')
    )
  );
  assert(playing, 'the headline was clicked while the reveal played');
  assert(editing, 'a click during the reveal starts editing');
  await page.keyboard.type('!');
  await settled(page, 'mint', 'headline click');
  assert(
    (await page.locator('h1').innerText()).includes('!'),
    'the headline takes typing during the reveal'
  );
}

/** Without motion the switch is immediate; without support it fades. */
async function verifyFallback(page, expected) {
  await page.evaluate(() => {
    window.reveals = [];
    new MutationObserver(() =>
      window.reveals.push(document.documentElement.dataset.themeReveal)
    ).observe(document.documentElement, {
      attributeFilter: ['data-theme-reveal'],
    });
  });
  await clickStrip(page, 'mint');
  await page.waitForTimeout(150);
  await clickStrip(page, 'sky');
  await page.waitForTimeout(100);
  assert((await preset(page)) === 'sky', `${expected ?? 'reduced'}: last wins`);
  assert((await revealing(page)) === expected, `reveal is ${expected}`);
  await page.waitForTimeout(700);
  assert((await revealing(page)) === null, 'the reveal cleans up');
  const seen = await page.evaluate(() => window.reveals.filter(Boolean));
  assert(
    seen.every((kind) => kind === expected),
    `only ${expected}, saw ${seen}`
  );
}

export async function verifyReveal(openPage) {
  const run = async (options, prepare, check) => {
    const { context, page, errors } = await openPage(
      '/',
      options,
      null,
      prepare
    );
    await page.locator('.hero-title-line').waitFor();
    await page.waitForLoadState('networkidle');
    await check(page);
    assert(errors.length === 0, errors.join('\n'));
    await context.close();
  };
  const noSupport = () => {
    delete Document.prototype.startViewTransition;
  };
  await run({}, undefined, (page) => verifyNoFlash(page, clickStrip));
  await run({}, undefined, verifyQuickSwitches);
  await run({}, undefined, verifyHeadlineDuringReveal);
  await run({ reducedMotion: 'reduce' }, undefined, (page) =>
    verifyFallback(page, null)
  );
  await run({}, noSupport, (page) => verifyFallback(page, 'fade'));
}
