import type { Browser } from 'playwright';
import { check, shot } from '../verify-design-system/helpers.ts';
import {
  base,
  type Ctx,
  fillTokens,
  newTrackedContext,
  noOverflow,
  tokenValue,
  waitToken,
} from './support.ts';

async function verifyTheme(
  browser: Browser,
  ctx: Ctx,
  theme: string,
  scheme: 'light' | 'dark'
) {
  const { context, page, errors } = await newTrackedContext(browser);
  try {
    await page.goto(`${base}/themes?design-system=${theme}&scheme=${scheme}`, {
      waitUntil: 'networkidle',
    });
    await page.locator('.stage-name').waitFor();
    check(
      ctx,
      `themes page renders with ${theme} ${scheme}`,
      (await page.locator('.ribbon-strip').count()) === 14 &&
        (await page.evaluate(
          () => document.documentElement.dataset.themePreset
        )) === theme
    );
    await fillTokens(page, [['--accent', 'oklch(0.6 0.18 200)']]);
    await waitToken(page, '--accent', 'oklch(0.6 0.18 200)');
    check(
      ctx,
      `themes editor works under ${theme}`,
      (await tokenValue(page, '--accent')) === 'oklch(0.6 0.18 200)'
    );
    await noOverflow(page, `themes ${theme}`, ctx);
    await shot(page, ctx, `themes-${theme}-${scheme}`, false);
    check(
      ctx,
      `${theme} page has no runtime errors`,
      errors.length === 0,
      errors.join('; ')
    );
  } finally {
    await context.close();
  }
}

export async function verifyThemeCompatibility(browser: Browser, ctx: Ctx) {
  await verifyTheme(browser, ctx, 'default', 'light');
  await verifyTheme(browser, ctx, 'glass', 'light');
  await verifyTheme(browser, ctx, 'brutalism', 'dark');
  await verifyTheme(browser, ctx, 'mouve', 'light');
}
