import type { Browser, Page } from 'playwright';
import { check } from '../verify-design-system/helpers.ts';
import { base, type Ctx, newTrackedContext } from './support.ts';

/** Text token, then the fill it is read on. */
const PAIRS = [
  ['accent-foreground', 'accent'],
  ['accent-foreground', 'accent-hover'],
  ['field-placeholder', 'field-background'],
  ['muted', 'background'],
  ['muted', 'surface'],
  ['muted', 'surface-secondary'],
  ['muted', 'surface-tertiary'],
  ['muted', 'default'],
  ['muted', 'overlay'],
  ['accent-text', 'background'],
  ['accent-text', 'surface'],
  ['accent-text', 'surface-secondary'],
  ['accent-text', 'surface-tertiary'],
  ['accent-text', 'default'],
  ['accent-text', 'overlay'],
] as const;

async function ratios(page: Page) {
  return page.evaluate((pairs) => {
    const context = document
      .createElement('canvas')
      .getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('no canvas');
    const probe = document.createElement('i');
    probe.style.transition = 'none';
    document.body.append(probe);
    const resolve = (name: string) => {
      // A missing variable would inherit the readable text colour and pass.
      probe.style.color = `var(--${name}, transparent)`;
      return getComputedStyle(probe).color;
    };
    /** Translucent colours are read as painted, on top of the page. */
    const luminance = (colors: string[]) => {
      context.clearRect(0, 0, 1, 1);
      for (const color of colors) {
        context.fillStyle = color;
        context.fillRect(0, 0, 1, 1);
      }
      const [r = 0, g = 0, b = 0] = [
        ...context.getImageData(0, 0, 1, 1).data,
      ].map((byte) => {
        const part = byte / 255;
        return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const page = resolve('background');
    const result = pairs.map(([text, fill]) => {
      const behind = [page, resolve(fill)];
      const back = luminance(behind);
      const front = luminance([...behind, resolve(text)]);
      return (Math.max(back, front) + 0.05) / (Math.min(back, front) + 0.05);
    });
    probe.remove();
    return result;
  }, PAIRS);
}

/** Button labels, links and secondary text in all fourteen themes, both modes. */
export async function verifyContrast(browser: Browser, ctx: Ctx) {
  const { context, page } = await newTrackedContext(browser);
  await page.goto(`${base}/themes`, { waitUntil: 'networkidle' });
  const presets = await page
    .locator('[data-preset]')
    .evaluateAll((strips) =>
      strips.map((strip) => strip.getAttribute('data-preset') ?? '')
    );
  const worst = PAIRS.map(() => ({ ratio: Number.POSITIVE_INFINITY, in: '' }));
  for (const preset of presets)
    for (const mode of ['light', 'dark']) {
      await page.goto(`${base}/themes?design-system=${preset}&scheme=${mode}`);
      await page.locator('.sheet h1').waitFor();
      // Colours ease in for 200 ms.
      await page.waitForTimeout(350);
      for (const [at, ratio] of (await ratios(page)).entries())
        if (ratio < (worst[at]?.ratio ?? 0))
          worst[at] = { ratio, in: `${preset} ${mode}` };
    }
  for (const [at, [text, fill]] of PAIRS.entries())
    check(
      ctx,
      `${text} on ${fill} is at least 4.5:1 in every theme`,
      presets.length === 14 && (worst[at]?.ratio ?? 0) >= 4.5,
      `${worst[at]?.ratio.toFixed(2)} in ${worst[at]?.in}`
    );
  await context.close();
}
