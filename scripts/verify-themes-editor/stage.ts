import type { Browser, Page } from 'playwright';
import { check } from '../verify-design-system/helpers.ts';
import {
  base,
  type Ctx,
  dockAction,
  newTrackedContext,
  tokenValue,
} from './support.ts';

declare global {
  interface Window {
    hits: (string | null | undefined)[];
    seen: { root: number; elsewhere: number };
  }
}

const preset = (page: Page) =>
  page.evaluate(() => document.documentElement.dataset.themePreset);

/** Strips slide while clicked, so the one under the pointer is read at press time. */
async function verifyFastClicks(page: Page, ctx: Ctx) {
  await page.evaluate(() => {
    Object.assign(window, { hits: [] });
    document.addEventListener(
      'pointerdown',
      ({ clientX, clientY }) => {
        const strip = [...document.querySelectorAll('[data-preset]')].find(
          (item) => {
            const { left, right } = item.getBoundingClientRect();
            return clientX >= left && clientX < right && clientY > 0;
          }
        );
        window.hits.push(strip?.getAttribute('data-preset'));
      },
      true
    );
  });
  const box = await page.locator('.ribbon').boundingBox();
  if (!box) return;
  for (const at of [0.25, 0.9, 0.4, 0.7, 0.55]) {
    await page.mouse.click(box.x + box.width * at, box.y + box.height / 2);
    await page.waitForTimeout(120);
  }
  await page.waitForTimeout(1500);
  const hits = await page.evaluate(() => window.hits);
  check(
    ctx,
    'five fast clicks end on the last theme',
    hits.length === 5 &&
      hits.every(Boolean) &&
      (await preset(page)) === hits.at(-1),
    `${hits.join()} → ${await preset(page)}`
  );
}

async function verifyScenes(page: Page, ctx: Ctx) {
  const tabs = page.locator('.stage-tabs [role=tab]');
  const title = page.locator('.sheet h1').first();
  await title.click();
  await page.keyboard.press('End');
  await page.keyboard.type(' Really');
  await tabs.nth(1).click();
  await page.locator('.review-rail').waitFor();
  const marks = await page.locator('.review-rail > aside').count();
  check(ctx, 'review shows suggestions and comments', marks === 2, marks);
  await tabs.nth(2).click();
  await page.locator('.piece[data-piece=table] table').waitFor();
  const list = page.locator('.piece[data-piece=list]');
  await page.locator('[data-piece=slash] [role=option]').nth(1).click();
  await list.locator('h1').waitFor();
  check(ctx, 'the insert menu changes the last line of the checklist', true);
  await tabs.nth(0).click();
  check(
    ctx,
    'typed text survives a scene switch',
    (await title.innerText()).includes('Really')
  );
}

async function verifyControls(page: Page, ctx: Ctx) {
  const hue = page.locator('.dock-accent input[type=range]').first();
  await hue.focus();
  const start = await tokenValue(page, '--accent');
  await page.keyboard.press('ArrowRight');
  check(
    ctx,
    'arrow keys move the accent',
    (await tokenValue(page, '--accent')) !== start,
    await tokenValue(page, '--accent')
  );
  await page.locator('.dock-group[data-group=radius] button').click();
  await page.getByRole('option').last().click();
  await page.waitForTimeout(500);
  const radius = await tokenValue(page, '--radius');
  check(ctx, 'a radius name sets the variable', radius === '1.5rem', radius);
  await page.locator('.dock-group[data-group=font] button').click();
  await page.getByRole('option', { name: 'Georgia' }).click();
  await page.waitForTimeout(500);
  const font = await tokenValue(page, '--font-sans');
  check(ctx, 'a font name sets the variable', font.startsWith('Georgia'), font);
}

/** Arrow keys in a row undo together; a pause starts a new step. */
async function verifyKeyRuns(page: Page, ctx: Ctx) {
  const accent = () => tokenValue(page, '--accent');
  const press = async () => {
    for (let key = 0; key < 6; key += 1)
      await page.keyboard.press('ArrowRight');
  };
  await page.waitForTimeout(1000);
  await page.locator('.dock-accent input[type=range]').first().focus();
  const start = await accent();
  await press();
  const first = await accent();
  await page.waitForTimeout(1000);
  await press();
  await dockAction(page, 'undo');
  await page.waitForTimeout(500);
  const once = await accent();
  await dockAction(page, 'undo');
  await page.waitForTimeout(500);
  const twice = await accent();
  check(
    ctx,
    'a run of arrow keys is one undo step, a pause starts the next',
    first !== start && once === first && twice === start,
    [start, first, once, twice].join(' | ')
  );
}

/** Dragging paints the root element and leaves React alone until release. */
async function verifyDrag(page: Page, ctx: Ctx) {
  const thumb = page.locator('.dock-accent .slider__thumb').first();
  const box = await thumb.boundingBox();
  if (!box) return;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(500);
  await page.evaluate(() => {
    const seen = { root: 0, elsewhere: 0 };
    Object.assign(window, { seen });
    new MutationObserver((records) => {
      for (const { target } of records) {
        if (target === document.documentElement) seen.root += 1;
        else {
          const element =
            target instanceof Element ? target : target.parentElement;
          if (!element?.closest('.dock-accent')) seen.elsewhere += 1;
        }
      }
    }).observe(document, {
      attributes: true,
      childList: true,
      subtree: true,
      characterData: true,
    });
  });
  await page.mouse.down();
  for (let step = 1; step <= 20; step += 1)
    await page.mouse.move(box.x + step * 3, box.y + box.height / 2);
  const seen = await page.evaluate(() => window.seen);
  await page.mouse.up();
  check(
    ctx,
    'dragging writes the root and nothing outside the slider',
    seen.root > 0 && seen.elsewhere < 5,
    JSON.stringify(seen)
  );
}

async function verifyReducedMotion(browser: Browser, ctx: Ctx) {
  const { context, page } = await newTrackedContext(browser);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`${base}/themes?scheme=light`, { waitUntil: 'networkidle' });
  await page.locator('[data-preset="mouve"]').focus();
  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () => document.documentElement.dataset.themePreset === 'mouve'
  );
  await page.locator('.dock-actions button').nth(2).click();
  // Colours may still ease; nothing may move, scale or be wiped in.
  const running = await page.evaluate(
    () =>
      document.getAnimations().filter((animation) => {
        const name =
          animation instanceof CSSTransition
            ? animation.transitionProperty
            : animation instanceof CSSAnimation
              ? animation.animationName
              : 'script';
        const time = animation.effect?.getComputedTiming().duration;
        return (
          typeof time === 'number' &&
          time > 1 &&
          !/color|fill|stroke|shadow/.test(name)
        );
      }).length
  );
  check(ctx, 'reduced motion shows the result at once', running === 0, running);
  await context.close();
}

export async function verifyStage(browser: Browser, ctx: Ctx) {
  const { context, page, errors } = await newTrackedContext(browser);
  await page.goto(`${base}/themes?scheme=light`, { waitUntil: 'networkidle' });
  await page.locator('.sheet h1').waitFor();
  await verifyScenes(page, ctx);
  await verifyControls(page, ctx);
  await verifyKeyRuns(page, ctx);
  await verifyDrag(page, ctx);
  await verifyFastClicks(page, ctx);
  check(
    ctx,
    'the stage has no runtime errors',
    errors.length === 0,
    errors.join('; ')
  );
  await context.close();
  await verifyReducedMotion(browser, ctx);
}
