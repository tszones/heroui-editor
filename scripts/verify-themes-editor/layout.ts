import type { Browser, Page } from 'playwright';
import { check } from '../verify-design-system/helpers.ts';
import { base, type Ctx, newTrackedContext, noOverflow } from './support.ts';

const screens = [
  [1440, 900],
  [1280, 800],
  [1024, 768],
  [768, 1024],
  [390, 844],
] as const;

const box = (page: Page, selector: string) =>
  page.locator(selector).first().boundingBox();

/** Layout shift so far, measured by the browser. */
const shift = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        new PerformanceObserver((list) =>
          resolve(
            list
              .getEntries()
              .reduce(
                (sum, entry) =>
                  sum + (entry as PerformanceEntry & { value: number }).value,
                0
              )
          )
        ).observe({ type: 'layout-shift', buffered: true });
        setTimeout(() => resolve(0), 500);
      })
  );

async function verifyScreen(
  browser: Browser,
  ctx: Ctx,
  [width, height]: readonly [number, number]
) {
  const name = `${width}x${height}`;
  const { context, page } = await newTrackedContext(browser, { width, height });
  await page.goto(`${base}/themes?scheme=light`, { waitUntil: 'networkidle' });
  await page.locator('.sheet [contenteditable]').waitFor();
  const cls = await shift(page);
  check(ctx, `${name} layout shift is at most 0.02`, cls <= 0.02, cls);
  await noOverflow(page, name, ctx);
  const stage = await box(page, '.stage');
  const controls = await box(page, '.controls');
  const bottom = (controls?.y ?? 0) + (controls?.height ?? 0);
  check(ctx, `${name} fits one screen`, bottom <= height, bottom);
  const least = width < 768 ? height * 0.45 : width === 1280 ? 520 : 400;
  check(
    ctx,
    `${name} leaves the stage at least ${Math.round(least)}px`,
    (stage?.height ?? 0) >= least,
    stage?.height
  );
  if (width >= 900) {
    const middles = await page.locator('.dock-label').evaluateAll((labels) =>
      labels.map((label) => {
        const { top, height: tall } = label.getBoundingClientRect();
        return Math.round(top + tall / 2);
      })
    );
    check(
      ctx,
      `${name} dock labels share one line`,
      new Set(middles).size === 1,
      middles.join()
    );
  }
  if (width < 900) {
    const tops: (number | undefined)[] = [];
    for (let group = 0; group < 4; group += 1) {
      await page.locator('.group-picker button').nth(group).click();
      tops.push((await box(page, '.controls'))?.y);
    }
    check(
      ctx,
      `${name} panel keeps its height in all four groups`,
      new Set(tops).size === 1,
      tops.join()
    );
  }
  const tabs = page.locator('.stage-tabs [role=tab]');
  for (const scene of [1, 2]) {
    await tabs.nth(scene).click();
    await page.waitForTimeout(700);
    await noOverflow(page, `${name} scene ${scene + 1}`, ctx);
  }
  await context.close();
}

export async function verifyLayout(browser: Browser, ctx: Ctx) {
  await Promise.all(screens.map((size) => verifyScreen(browser, ctx, size)));
}
