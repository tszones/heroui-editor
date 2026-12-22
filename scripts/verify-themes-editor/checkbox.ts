import type { Browser, Page } from 'playwright';
import { check } from '../verify-design-system/helpers.ts';
import { base, type Ctx, newTrackedContext } from './support.ts';

/** Contrast of every empty box's border with the paint behind the box. */
async function emptyBoxes(page: Page) {
  return page.evaluate(() => {
    const context = document
      .createElement('canvas')
      .getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('no canvas');
    /** Paints colours on top of each other and reads the result. */
    const paint = (colors: string[]) => {
      context.clearRect(0, 0, 1, 1);
      for (const color of colors) {
        context.fillStyle = color;
        context.fillRect(0, 0, 1, 1);
      }
      return context.getImageData(0, 0, 1, 1).data;
    };
    const luminance = (color: Uint8ClampedArray) => {
      const [r = 0, g = 0, b = 0] = [...color].map((byte) => {
        const part = byte / 255;
        return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const boxes = document.querySelectorAll(
      '[data-editor-checklist-visual="unchecked"] [data-slot="checkbox-control"]'
    );
    return [...boxes]
      .filter((box) => box.getClientRects().length > 0)
      .map((box) => {
        const behind: string[] = [];
        for (let up = box.parentElement; up; up = up.parentElement)
          behind.unshift(getComputedStyle(up).backgroundColor);
        const style = getComputedStyle(box);
        const [light, dark] = [
          luminance(paint(behind)),
          // The box's own fill also lies under its border.
          luminance(
            paint([...behind, style.backgroundColor, style.borderTopColor])
          ),
        ].sort((a, b) => b - a) as [number, number];
        return {
          ratio: (light + 0.05) / (dark + 0.05),
          width: Number.parseFloat(style.borderTopWidth),
          size: box.getBoundingClientRect().width,
        };
      });
  });
}

const canvases = [
  ['surface canvas', '/themes', '.sheet [data-editor-checklist-visual]'],
  ['default canvas', '/examples/markdown', '[data-editor-checklist-visual]'],
] as const;

async function verifyCanvas(
  browser: Browser,
  ctx: Ctx,
  [name, path, ready]: (typeof canvases)[number]
) {
  const { context, page } = await newTrackedContext(browser);
  await page.goto(`${base}/themes`, { waitUntil: 'networkidle' });
  const presets = await page
    .locator('[data-preset]')
    .evaluateAll((strips) =>
      strips.map((strip) => strip.getAttribute('data-preset') ?? '')
    );
  const worst = { ratio: Number.POSITIVE_INFINITY, theme: '' };
  let seen = 0;
  for (const preset of presets)
    for (const mode of ['light', 'dark']) {
      await page.goto(`${base}${path}?design-system=${preset}&scheme=${mode}`);
      await page.locator(ready).first().waitFor();
      // Colours ease in for 200 ms.
      await page.waitForTimeout(350);
      const boxes = await emptyBoxes(page);
      if (boxes.length > 0) seen += 1;
      for (const { ratio, width, size } of boxes) {
        const shown = width >= 1 && Math.abs(size - 16) < 0.5 ? ratio : 0;
        if (shown < worst.ratio)
          Object.assign(worst, { ratio: shown, theme: `${preset} ${mode}` });
      }
    }
  check(
    ctx,
    `${name}: empty checkboxes were measured in every theme`,
    presets.length === 14 && seen === 28,
    seen
  );
  check(
    ctx,
    `${name}: empty checkbox borders are at least 3:1`,
    worst.ratio >= 3,
    `${worst.ratio.toFixed(2)} in ${worst.theme}`
  );
  await context.close();
}

export async function verifyCheckboxes(browser: Browser, ctx: Ctx) {
  await Promise.all(
    canvases.map((canvas) => verifyCanvas(browser, ctx, canvas))
  );
}
