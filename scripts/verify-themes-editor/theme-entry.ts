import type { Browser } from 'playwright';
import { check, shot } from '../verify-design-system/helpers.ts';
import {
  base,
  type Ctx,
  newTrackedContext,
  revealDisclosure,
} from './support.ts';

async function verifyEntryLocale(
  browser: Browser,
  ctx: Ctx,
  locale: 'en' | 'zh-CN',
  docsPath: string,
  expectedHref: string,
  editLabel: string,
  heading: string
) {
  const { context, page, errors } = await newTrackedContext(browser);
  try {
    await page.goto(`${base}${docsPath}`, { waitUntil: 'networkidle' });
    await page.locator('.docs-controls .theme-trigger').click();
    const popover = page.locator('.theme-popover');
    await popover.waitFor();
    const link = popover.locator('.theme-guide-link');
    await link.waitFor();
    check(
      ctx,
      `${locale} theme menu Edit theme links to the in-site editor`,
      (await link.getAttribute('href')) === expectedHref &&
        (await link.getAttribute('target')) === null &&
        (await link.getAttribute('aria-label')) === editLabel &&
        (await link.innerText()).trim() === editLabel,
      `${await link.getAttribute('href')} | ${await link.innerText()}`
    );
    await shot(page, ctx, `themes-entry-${locale}-popover`, false);
    await link.click();
    await page.waitForFunction(
      (path) => window.location.pathname === path,
      expectedHref
    );
    await page.locator('h1', { hasText: heading }).waitFor();
    await revealDisclosure(page, 'tokens');
    check(
      ctx,
      `${locale} Edit theme opens /themes without 404`,
      (await page.locator('.themes-group').count()) === 6 &&
        (await page.locator('.themes-input').count()) >= 40
    );
    await shot(page, ctx, `themes-entry-${locale}-navigated`, false);
    check(
      ctx,
      `${locale} theme entry navigation has no runtime errors`,
      errors.length === 0,
      errors.join('; ')
    );
  } finally {
    await context.close();
  }
}

export async function verifyThemeEntry(browser: Browser, ctx: Ctx) {
  await verifyEntryLocale(
    browser,
    ctx,
    'en',
    '/docs/introduction',
    '/themes',
    'Edit theme',
    'Design System'
  );
  await verifyEntryLocale(
    browser,
    ctx,
    'zh-CN',
    '/zh-CN/docs/introduction',
    '/zh-CN/themes',
    '编辑主题',
    '设计系统'
  );
}
