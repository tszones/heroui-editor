import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  openLanguageMenu,
  verifyHeaderLinks,
  verifyLanguageMenu,
  verifySiteChrome,
  waitForDrawerSettled,
} from './site-chrome.mjs';
import {
  assert,
  checkOverflow,
  launchBrowser,
  trackErrors,
} from './support.mjs';

const origin = process.env.BASE_URL ?? 'http://localhost:5273';
const artifacts =
  process.env.HEADER_NAV_ARTIFACTS ?? 'artifacts/header-nav-cleanup';
const report = { checks: [], screenshots: [], errors: [] };
await mkdir(artifacts, { recursive: true });

async function settle(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      document
        .getAnimations()
        .filter(
          (animation) =>
            animation.playState === 'running' &&
            animation.timeline instanceof DocumentTimeline &&
            animation.effect?.getComputedTiming().iterations !== Infinity
        )
        .map((animation) => animation.finished.catch(() => undefined))
    );
  });
}

async function shot(page, name) {
  process.stdout.write(`Capture ${name}\n`);
  await settle(page);
  await checkOverflow(page, name);
  const path = join(artifacts, `${name}.png`);
  await page.screenshot({ path, animations: 'disabled' });
  report.screenshots.push(path);
}

async function assertHeaderGeometry(page, selector, label) {
  const data = await page.locator(selector).evaluate((header) => {
    const box = header.getBoundingClientRect();
    const controls = [...header.querySelectorAll('a, button')]
      .filter((element) => {
        const rect = element.getBoundingClientRect();
        return (
          rect.width > 0 &&
          rect.height > 0 &&
          getComputedStyle(element).visibility !== 'hidden'
        );
      })
      .map((element) => {
        const rect = element.getBoundingClientRect();
        return {
          name: element.getAttribute('aria-label') ?? element.textContent,
          left: rect.left,
          right: rect.right,
          top: rect.top,
          bottom: rect.bottom,
        };
      });
    return { left: box.left, right: box.right, controls };
  });
  for (const control of data.controls) {
    assert(
      control.left >= data.left - 1 && control.right <= data.right + 1,
      `${label}: ${control.name} inside header`
    );
  }
  for (let i = 1; i < data.controls.length; i += 1) {
    const a = data.controls[i - 1];
    const b = data.controls[i];
    assert(
      a.right <= b.left + 1 || a.bottom <= b.top || b.bottom <= a.top,
      `${label}: ${a.name} / ${b.name} do not overlap`
    );
  }
  report.checks.push({ label, geometry: data });
}

async function captureLanguage(page, scope, stem, locale) {
  await verifyLanguageMenu(page, scope, locale);
  const trigger = await openLanguageMenu(page, scope);
  await shot(page, `${stem}-language`);
  await page.keyboard.press('Escape');
  await page.locator('.header-language-popover').waitFor({ state: 'hidden' });
  await trigger.evaluate((element) => element.blur());
  await page.mouse.move(0, 0);
}

async function verifySite(page, stem, locale, width) {
  await page.locator('.site-header').waitFor();
  await shot(page, `${stem}-home-top`);
  await assertHeaderGeometry(page, '.site-header-inner', `${stem}-top`);
  if (width >= 1024) {
    await verifyHeaderLinks(page.locator('.site-header'));
    await captureLanguage(
      page,
      page.locator('.site-header'),
      `${stem}-home-top`,
      locale
    );
  } else {
    assert(
      await page.locator('.site-header .docs-icon-button').isVisible(),
      'Mobile header keeps search'
    );
    assert(
      await page.locator('.site-header .site-header-cta').isVisible(),
      'Mobile header keeps account'
    );
    assert(
      await page.locator('.site-menu-trigger').isVisible(),
      'Mobile header keeps menu'
    );
  }
  await page.evaluate(() => scrollTo(0, 500));
  await page.waitForFunction(
    () => document.querySelector('.site-header')?.dataset.scrolled === 'true'
  );
  await shot(page, `${stem}-home-scrolled`);
  await assertHeaderGeometry(page, '.site-header-inner', `${stem}-scrolled`);
  if (width >= 1024) {
    await captureLanguage(
      page,
      page.locator('.site-header'),
      `${stem}-home-scrolled`,
      locale
    );
  } else {
    await captureSiteDrawer(page, stem, locale);
  }
}

async function captureSiteDrawer(page, stem, locale) {
  await page.locator('.site-menu-trigger').click();
  const drawer = page.getByRole('dialog');
  await drawer.waitFor();
  await waitForDrawerSettled(page);
  await verifyHeaderLinks(drawer);
  assert(
    (await drawer.locator('nav a').count()) === 3,
    'Site drawer has exactly three navigation links'
  );
  await shot(page, `${stem}-home-drawer`);
  await captureLanguage(page, drawer, `${stem}-home-drawer`, locale);
  await page.keyboard.press('Escape');
  await drawer.waitFor({ state: 'hidden' });
}

async function verifyDocs(page, prefix, stem, locale, width) {
  await page.goto(`${origin}${prefix}/docs/introduction`, {
    waitUntil: 'domcontentloaded',
  });
  await page.locator('.docs-article h1').first().waitFor();
  await page.locator('.docs-body-loading').waitFor({ state: 'detached' });
  await shot(page, `${stem}-docs-top`);
  if (width >= 1024) {
    const controls = page.locator('.docs-controls');
    await verifyHeaderLinks(controls);
    await captureLanguage(page, controls, `${stem}-docs`, locale);
  } else {
    const bar = page.locator('.docs-mobile-bar');
    assert(
      await bar.locator('.header-github').isVisible(),
      'Docs mobile bar shows GitHub'
    );
    await assertHeaderGeometry(page, '.docs-mobile-bar', `${stem}-docs-bar`);
    await bar.locator('button').last().click();
    const drawer = page.getByRole('dialog');
    await drawer.waitFor();
    await waitForDrawerSettled(page);
    await verifyHeaderLinks(drawer);
    await shot(page, `${stem}-docs-drawer`);
    await captureLanguage(page, drawer, `${stem}-docs-drawer`, locale);
    await page.keyboard.press('Escape');
    await drawer.waitFor({ state: 'hidden' });
  }
}

async function verifyEmailWorkbench(page, prefix, stem, locale) {
  await page.goto(`${origin}${prefix}/blocks/email-editor`, {
    waitUntil: 'domcontentloaded',
  });
  await page.locator('[data-email-sheet] [contenteditable="true"]').waitFor();
  const bar = page.locator('.email-workbench-bar');
  const language = bar.locator('.header-language-trigger');
  assert(
    (await language.innerText()) === '',
    'Email workbench language is icon-only'
  );
  const box = await language.boundingBox();
  const theme = await bar.locator('.theme-trigger').boundingBox();
  assert(
    box && box.width === 32 && box.height === 32,
    'Email language keeps a compact square hit area'
  );
  assert(
    theme && Math.abs(box.y + box.height / 2 - theme.y - theme.height / 2) < 1,
    'Email language and theme align'
  );
  await assertHeaderGeometry(page, '.email-workbench-bar', `${stem}-email-bar`);
  await shot(page, `${stem}-email-top`);
  await captureLanguage(page, bar, `${stem}-email`, locale);
}

async function matrixCase(browser, locale, mode, width) {
  const context = await browser.newContext({
    viewport: { width, height: 900 },
    colorScheme: mode,
  });
  await context.addInitScript(
    ({ locale, mode }) => {
      localStorage.setItem(
        'heroui-editor-theme',
        JSON.stringify({ preset: 'default', mode })
      );
      localStorage.setItem('heroui-editor-locale', locale);
    },
    { locale, mode }
  );
  const page = await context.newPage();
  const errors = trackErrors(page);
  const prefix = locale === 'en' ? '' : '/zh-CN';
  const stem = `${locale}-${mode}-${width}`;
  try {
    await page.goto(`${origin}${prefix}/`, { waitUntil: 'domcontentloaded' });
    await page.locator('.landing-demo [contenteditable="true"]').waitFor();
    await verifySite(page, stem, locale, width);
    await verifyDocs(page, prefix, stem, locale, width);
    await verifyEmailWorkbench(page, prefix, stem, locale);
    assert(
      errors.length === 0,
      `${stem} has no browser errors: ${errors.join('; ')}`
    );
  } finally {
    report.errors.push(...errors);
    await context.close();
  }
}

async function docsLanguageTrigger(page, width) {
  if (width < 1024) {
    await page.locator('.docs-mobile-bar button').last().click();
    await page.getByRole('dialog').waitFor();
    await waitForDrawerSettled(page);
  }
  return page.locator(
    width < 1024
      ? '.docs-drawer-footer .header-language-trigger'
      : '.docs-controls .header-language-trigger'
  );
}

async function verifyLocaleSwitch(browser, width) {
  const context = await browser.newContext({
    viewport: { width, height: 900 },
  });
  const page = await context.newPage();
  const path = '/docs/theming?header=nav-cleanup#theme-presets-on-this-site';
  try {
    await page.goto(origin + path, { waitUntil: 'domcontentloaded' });
    await (await docsLanguageTrigger(page, width)).click();
    await page
      .getByRole('menuitemradio', { name: '简体中文', exact: true })
      .click();
    await page.waitForURL(origin + '/zh-CN' + path);
    assert(
      (await page.evaluate(() =>
        localStorage.getItem('heroui-editor-locale')
      )) === 'zh-CN',
      'Selected Chinese locale persists'
    );
    await page.reload();
    assert(
      (await page.locator('html').getAttribute('lang')) === 'zh-CN',
      'Chinese locale survives reload'
    );
    await (await docsLanguageTrigger(page, width)).click();
    await page
      .getByRole('menuitemradio', { name: 'English', exact: true })
      .click();
    await page.waitForURL(origin + path);
    assert(
      (await page.evaluate(() =>
        localStorage.getItem('heroui-editor-locale')
      )) === 'en',
      'Selected English locale persists'
    );
    report.checks.push({
      test: 'locale-path-query-hash-storage-reload',
      width,
    });
  } finally {
    await context.close();
  }
}

const browser = await launchBrowser();
try {
  await verifySiteChrome(browser, origin, report.checks);
  for (const locale of ['en', 'zh-CN']) {
    for (const mode of ['light', 'dark']) {
      for (const width of [1296, 390])
        await matrixCase(browser, locale, mode, width);
    }
  }
  for (const width of [1296, 390]) await verifyLocaleSwitch(browser, width);
  report.checks.push({
    test: 'full-matrix',
    locales: ['en', 'zh-CN'],
    modes: ['light', 'dark'],
    widths: [1296, 390],
  });
  process.stdout.write(
    `Passed Header navigation, theme and locale regressions; captured ${report.screenshots.length} screenshots in ${artifacts}\n`
  );
} finally {
  await browser.close();
  await writeFile(
    join(artifacts, 'verification.json'),
    JSON.stringify(report, null, 2)
  );
}
