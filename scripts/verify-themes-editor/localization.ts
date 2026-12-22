import type { Browser } from 'playwright';
import { check, shot } from '../verify-design-system/helpers.ts';
import {
  base,
  type Ctx,
  closePanel,
  fillTokens,
  LIGHT_ACCENT,
  newTrackedContext,
  noOverflow,
  openPanel,
  tokenValue,
  waitToken,
} from './support.ts';

async function verifyChineseDesktop(browser: Browser, ctx: Ctx) {
  const desktop = await newTrackedContext(browser);
  try {
    await desktop.page.goto(`${base}/zh-CN/themes?scheme=light`, {
      waitUntil: 'networkidle',
    });
    await desktop.page.locator('h1', { hasText: '主题' }).waitFor();
    await openPanel(desktop.page, 1);
    check(
      ctx,
      'Chinese themes route renders localized UI',
      (await desktop.page.title()).includes('设计系统') &&
        (await desktop.page.getByLabel('强调色', { exact: true }).count()) ===
          1 &&
        (await desktop.page.evaluate(() => document.documentElement.lang)) ===
          'zh-CN'
    );
    await closePanel(desktop.page);
    const english = await desktop.page
      .locator('main button[aria-label^="Scroll tabs"]')
      .count();
    const translated = await desktop.page
      .locator('main button[aria-label$="滚动标签"]')
      .count();
    check(
      ctx,
      'tab scroll buttons are named in Chinese',
      english === 0 && translated === 2,
      `${english} English, ${translated} Chinese`
    );
    const footerHref = await desktop.page
      .locator('footer.site-footer nav a', { hasText: '主题' })
      .getAttribute('href');
    check(
      ctx,
      'footer links to localized themes route',
      footerHref === '/zh-CN/themes',
      footerHref ?? ''
    );
    await fillTokens(desktop.page, [['--accent', LIGHT_ACCENT]]);
    await waitToken(desktop.page, '--accent', LIGHT_ACCENT);
    check(ctx, 'variables edit live on the Chinese page', true);
    await noOverflow(desktop.page, 'zh-CN themes desktop', ctx);
    await shot(desktop.page, ctx, 'themes-zh-desktop');
    check(
      ctx,
      'zh-CN themes page has no runtime errors',
      desktop.errors.length === 0,
      desktop.errors.join('; ')
    );
  } finally {
    await desktop.context.close();
  }
}

async function verifyMobileLocale(
  browser: Browser,
  ctx: Ctx,
  locale: string,
  path: string,
  title: string
) {
  const mobile = await newTrackedContext(browser, { width: 390, height: 900 });
  try {
    await mobile.page.goto(`${base}${path}`, { waitUntil: 'networkidle' });
    await mobile.page.locator('h1', { hasText: title }).waitFor();
    await noOverflow(mobile.page, `${locale} themes mobile`, ctx);
    await fillTokens(mobile.page, [['--accent', 'oklch(0.6 0.17 260)']]);
    await waitToken(mobile.page, '--accent', 'oklch(0.6 0.17 260)');
    check(
      ctx,
      `${locale} mobile themes editor remains usable`,
      (await tokenValue(mobile.page, '--accent')) === 'oklch(0.6 0.17 260)'
    );
    await noOverflow(mobile.page, `${locale} themes mobile after editing`, ctx);
    await shot(mobile.page, ctx, `themes-mobile-${locale}`);
    check(
      ctx,
      `${locale} mobile page has no runtime errors`,
      mobile.errors.length === 0,
      mobile.errors.join('; ')
    );
  } finally {
    await mobile.context.close();
  }
}

export async function verifyLocalizationAndMobile(browser: Browser, ctx: Ctx) {
  await verifyChineseDesktop(browser, ctx);
  await verifyMobileLocale(
    browser,
    ctx,
    'en',
    '/themes?scheme=light',
    'Themes'
  );
  await verifyMobileLocale(
    browser,
    ctx,
    'zh-CN',
    '/zh-CN/themes?scheme=light',
    '主题'
  );
}
