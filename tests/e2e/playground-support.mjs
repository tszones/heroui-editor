import { fileURLToPath } from 'node:url';
import { assert } from './support.mjs';

export const baseUrl =
  process.env.PLAYGROUND_BASE_URL ?? 'http://localhost:5273';
export const artifactDir = fileURLToPath(
  new URL('../../../../artifacts/playground/', import.meta.url)
);

export async function readConfig(page) {
  const text = await page
    .locator('.playground-export-block')
    .last()
    .locator('code')
    .innerText();
  return JSON.parse(text);
}

/** Most settings are in groups that start closed. */
export async function openGroups(page) {
  const closed = page.locator('.playground-group-title[aria-expanded="false"]');
  while (await closed.count()) await closed.first().click();
}

export async function setSwitch(page, name, checked) {
  await openGroups(page);
  const control = page.getByRole('switch', { name, exact: true });
  if ((await control.isChecked()) === checked) return;
  await control.focus();
  await page.keyboard.press('Space');
  await page.waitForTimeout(80);
}

export async function waitForPlayground(page) {
  await page.locator('h1').first().waitFor({ timeout: 60_000 });
  await page.locator('.playground-editor [role="textbox"]').waitFor();
  await page.evaluate(() => document.fonts?.ready);
  await page.waitForTimeout(160);
}

export async function assertNoOverflow(page, label) {
  const result = await page.evaluate(() => ({
    doc: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
    viewport: window.innerWidth,
  }));
  assert(
    result.doc <= result.viewport + 1 && result.body <= result.viewport + 1,
    `${label} overflow ${JSON.stringify(result)}`
  );
}

export async function shot(page, name) {
  await page.screenshot({
    path: `${artifactDir}/${name}.jpg`,
    type: 'jpeg',
    quality: 78,
  });
}

export async function assertDrawerStable(page) {
  await page.waitForFunction(
    () => {
      const dialog = document.querySelector('[role="dialog"]');
      const content = document.querySelector('.drawer__content');
      const backdrop = document.querySelector('.drawer__backdrop');
      if (!dialog || !content || !backdrop) return false;
      const dialogStyle = getComputedStyle(dialog);
      const contentStyle = getComputedStyle(content);
      const backdropStyle = getComputedStyle(backdrop);
      const rect = dialog.getBoundingClientRect();
      return (
        content.getAttribute('data-entering') !== 'true' &&
        content.getAttribute('data-exiting') !== 'true' &&
        contentStyle.animationName === 'none' &&
        dialogStyle.opacity === '1' &&
        Number(backdropStyle.opacity) === 1 &&
        rect.left >= -1 &&
        rect.right <= window.innerWidth + 1
      );
    },
    null,
    { timeout: 5000 }
  );
  const state = await page.evaluate(() => {
    const dialog = document.querySelector('[role="dialog"]');
    const content = document.querySelector('.drawer__content');
    const backdrop = document.querySelector('.drawer__backdrop');
    const rect = dialog.getBoundingClientRect();
    const inside = document.elementFromPoint(
      rect.left + Math.min(12, rect.width / 2),
      120
    );
    const left = document.elementFromPoint(
      6,
      Math.min(300, window.innerHeight / 2)
    );
    return {
      entering: content.getAttribute('data-entering'),
      exiting: content.getAttribute('data-exiting'),
      animation: getComputedStyle(content).animationName,
      dialogOpacity: getComputedStyle(dialog).opacity,
      dialogBackground: getComputedStyle(dialog).backgroundColor,
      backdropOpacity: getComputedStyle(backdrop).opacity,
      withinViewport: rect.left >= -1 && rect.right <= window.innerWidth + 1,
      insideDialog: Boolean(inside && dialog.contains(inside)),
      leftBackdrop: Boolean(
        left && (left === backdrop || backdrop.contains(left))
      ),
      htmlOverflow: getComputedStyle(document.documentElement).overflow,
      focusInDialog: Boolean(
        document.activeElement && dialog.contains(document.activeElement)
      ),
    };
  });
  assert(
    state.entering === null && state.exiting === null,
    'drawer entering/exiting attribute cleared'
  );
  assert(state.animation === 'none', 'drawer animation ended');
  assert(state.dialogOpacity === '1', 'drawer dialog opacity settled');
  assert(
    !/rgba\(0, 0, 0, 0\)|transparent/.test(state.dialogBackground),
    'drawer dialog has an opaque background'
  );
  assert(state.backdropOpacity === '1', 'drawer backdrop is fully opaque');
  assert(state.withinViewport, 'drawer fits inside viewport');
  assert(state.insideDialog, 'drawer content is on top at its left edge');
  assert(state.leftBackdrop, 'backdrop covers the page outside the drawer');
  assert(state.htmlOverflow === 'hidden', 'background scroll is locked');
  assert(state.focusInDialog, 'focus starts inside the drawer');
  return state;
}
