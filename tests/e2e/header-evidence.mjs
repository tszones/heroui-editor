import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import {
  assert,
  checkOverflow,
  launchBrowser,
  trackErrors,
} from './support.mjs';
import { verifyThemeSwitcherFlow } from './theme-flow.mjs';

const baseUrl = process.env.HEADER_BASE_URL ?? 'http://localhost:5279';
const artifactDir =
  process.env.HEADER_ARTIFACTS ??
  fileURLToPath(
    new URL('../../../../artifacts/official-header/', import.meta.url)
  );
const browser = await launchBrowser();
const report = { measurements: [], consoleErrors: [], checks: [] };
if (process.env.HEADER_REFRESH_AFTER === '1') {
  const previous = JSON.parse(
    await readFile(artifactDir + '/verification.json', 'utf8')
  );
  report.measurements = previous.measurements.filter(
    (entry) => entry.kind !== 'after'
  );
  for (const key of ['finalDesktopLanguagePopup', 'additionalChecks']) {
    if (previous[key] !== undefined) report[key] = previous[key];
  }
}
try {
  await verifyThemeSwitcherFlow(browser, baseUrl);
  report.checks.push(
    '11 palettes; real vibrant tokens; builder parameters; Escape/focus; persistence; OS media changes; all 4 legacy presets in light/dark'
  );
  await verifyLanguageAndSearch();
  await verifySiteHeader();
  const targets = [['after', baseUrl + '/docs/introduction']];
  if (process.env.HEADER_BEFORE_URL)
    targets.push([
      'before',
      process.env.HEADER_BEFORE_URL + '/docs/introduction',
    ]);
  if (process.env.HEADER_OFFICIAL === '1')
    targets.push(['official', 'https://heroui.com/en/docs/native/components']);
  for (const [kind, url] of targets) {
    for (const width of [1296, 390, 360]) {
      for (const mode of ['light', 'dark'])
        await capture(kind, url, width, mode);
    }
  }
  assert(
    report.consoleErrors.length === 0,
    'no new local console errors: ' + report.consoleErrors.join('; ')
  );
  await writeFile(
    artifactDir + '/verification.json',
    JSON.stringify(report, null, 2)
  );
  process.stdout.write(
    JSON.stringify({
      checks: report.checks,
      captures: report.measurements.length,
      consoleErrors: report.consoleErrors,
    }) + '\n'
  );
} finally {
  await browser.close();
}

async function verifySiteHeader() {
  const context = await browser.newContext();
  const page = await context.newPage();
  const errors = trackErrors(page);
  for (const width of [1296, 390, 360]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ['/', '/zh-CN']) {
      await page.goto(baseUrl + path);
      const header = page.locator('.site-header');
      await header.locator('.site-header-cta').waitFor();
      await checkOverflow(page, `site header ${width}${path}`);
      if (width < 1024) await header.locator('.site-menu-trigger').click();
      const theme =
        width < 1024
          ? page.locator('.site-drawer-tools .theme-trigger')
          : header.locator('.theme-trigger');
      await theme.click();
      const popup = page.locator('.theme-popover');
      await popup.waitFor();
      const box = await popup.boundingBox();
      assert(
        box.x >= 0 && box.x + box.width <= width + 1,
        'site theme popup fits'
      );
      await page.keyboard.press('Escape');
      await popup.waitFor({ state: 'hidden' });
      if (width < 1024) {
        await page.locator('.docs-drawer-close').click();
        await page.getByRole('dialog').waitFor({ state: 'hidden' });
      }
    }
  }
  report.consoleErrors.push(...errors);
  report.checks.push(
    'site navigation and sign-in entry retained; homepage en/zh-CN fits 1296/390/360'
  );
  await context.close();
}

async function verifyLanguageAndSearch() {
  const context = await browser.newContext({
    viewport: { width: 1296, height: 900 },
  });
  const page = await context.newPage();
  const errors = trackErrors(page);
  await page.goto(
    baseUrl + '/docs/theming?header=verify#theme-presets-on-this-site'
  );
  const language = page.locator('.docs-controls .header-language-trigger');
  await language.click();
  await page.getByRole('menuitemradio', { name: '简体中文' }).click();
  await page.waitForURL(
    '**/zh-CN/docs/theming?header=verify#theme-presets-on-this-site'
  );
  assert(
    await page.evaluate(
      () => localStorage.getItem('heroui-editor-locale') === 'zh-CN'
    ),
    'Chinese locale persists'
  );
  await page.reload();
  await page.locator('.docs-controls .header-language-trigger').click();
  await page.getByRole('menuitemradio', { name: 'English' }).click();
  await page.waitForURL(
    '**/docs/theming?header=verify#theme-presets-on-this-site'
  );
  await language.focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Escape');
  await page.getByRole('menu').waitFor({ state: 'hidden' });
  await page.waitForFunction(() =>
    document.activeElement?.classList.contains('header-language-trigger')
  );
  assert(
    await language.evaluate((e) => e === document.activeElement),
    'language Escape returns focus'
  );
  const github = page.locator('.docs-controls .header-github');
  assert(
    (await github.getAttribute('href')) ===
      'https://github.com/tszones/heroui-editor',
    'GitHub uses the public product repository'
  );
  assert(
    (await github.getAttribute('target')) === '_blank',
    'GitHub opens externally'
  );
  await page
    .getByRole('button', { name: 'Search documentation', exact: true })
    .click();
  await page.getByRole('searchbox').fill('installation');
  await page.locator('.docs-search-result').first().click();
  await page.waitForURL('**/docs/installation');
  assert(
    (await page
      .locator('.docs-controls .header-language-trigger')
      .getAttribute('aria-label')) === 'Choose a language',
    'search keeps the locale'
  );
  report.consoleErrors.push(...errors);
  report.checks.push(
    'language path/query/hash/persistence and keyboard focus; real search navigation; public GitHub external link'
  );
  await context.close();
}

async function capture(kind, url, width, mode) {
  process.stdout.write(`Capture ${kind} ${width} ${mode}\n`);
  const context = await browser.newContext({
    viewport: { width, height: 900 },
    deviceScaleFactor: 1,
    colorScheme: mode,
  });
  if (kind !== 'official')
    await context.addInitScript(() => {
      localStorage.setItem(
        'heroui-editor-theme',
        JSON.stringify({ preset: 'default', mode: 'system' })
      );
      localStorage.setItem('heroui-editor-locale', 'en');
    });
  const page = await context.newPage();
  const errors = kind === 'after' ? trackErrors(page) : [];
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  const search = page.getByRole('button', {
    name: kind === 'official' ? 'Open Search' : 'Search documentation',
    exact: true,
  });
  await search.waitFor();
  await page.evaluate(() => document.fonts.ready);
  if (kind === 'official') {
    const promoClose = page
      .getByRole('button', { name: 'Close', exact: true })
      .first();
    if (await promoClose.isVisible()) await promoClose.click();
  }
  await mkdir(artifactDir + '/' + kind, { recursive: true });
  const stem = `${artifactDir}/${kind}/${width}-${mode}`;
  await page.screenshot({
    path: stem + '-header.jpg',
    type: 'jpeg',
    quality: 85,
  });
  if (width < 768 && kind !== 'before') {
    await page
      .getByRole('button', {
        name: kind === 'official' ? 'Open Sidebar' : 'Open documentation menu',
        exact: true,
      })
      .click();
  }
  if (kind === 'official') {
    const promo = page.locator('div.fixed.end-6.bottom-6');
    try {
      await promo.waitFor({ state: 'visible', timeout: 3000 });
    } catch {
      /* Promotion may already be dismissed. */
    }
    if (await promo.isVisible())
      await promo
        .getByRole('button', { name: 'Close', exact: true })
        .last()
        .click();
  }
  if (kind === 'official' && width < 768) {
    const sidebar = page.getByRole('button', {
      name: 'Open Sidebar',
      exact: true,
    });
    if (await sidebar.isVisible()) await sidebar.click();
  }
  const metrics = await captureMenus(page, kind, width, stem);
  report.measurements.push({ kind, width, mode, ...metrics });
  await page.keyboard.press('Escape');
  if (kind === 'after') await checkOverflow(page, `header ${width}/${mode}`);
  report.consoleErrors.push(...errors);
  await context.close();
}

async function captureMenus(page, kind, width, stem) {
  const themePopup = await captureThemeMenu(page, kind, width, stem);
  const languagePopup = await captureLanguageMenu(page, kind, width, stem);
  return { themePopup, languagePopup };
}

async function captureThemeMenu(page, kind, width, stem) {
  const theme =
    kind === 'official'
      ? page.getByRole('button', { name: 'Design theme', exact: true }).first()
      : page.locator('.theme-trigger:visible').last();
  await theme.click();
  const popup = page.locator(
    kind === 'official' ? '[role="dialog"]:visible' : '.theme-popover'
  );
  await popup.waitFor();
  await settleOverlay(popup);
  const metrics = await popup.evaluate((dialog) => {
    const e = dialog.classList.contains('popover__dialog')
      ? dialog.parentElement
      : dialog;
    const box = e.getBoundingClientRect();
    const s = getComputedStyle(e);
    return {
      x: box.x,
      y: box.y,
      width: box.width,
      height: box.height,
      radius: s.borderRadius,
      shadow: s.boxShadow,
    };
  });
  if (kind === 'after')
    assertThemePopup(metrics, width, await theme.boundingBox());
  await page.screenshot({
    path: stem + '-theme.jpg',
    type: 'jpeg',
    quality: 85,
  });
  await page.keyboard.press('Escape');
  await popup.waitFor({ state: 'hidden' });
  return metrics;
}

function assertThemePopup(metrics, width, trigger) {
  assert(
    metrics.x >= 0 &&
      metrics.x + metrics.width <= width + 1 &&
      metrics.y >= 0 &&
      metrics.y + metrics.height <= 901,
    'theme popup remains in viewport'
  );
  const expectedX = width === 390 ? 20.8 : width === 360 ? 12 : null;
  if (expectedX !== null)
    assert(
      Math.abs(metrics.x - expectedX) <= 1,
      `theme popup x aligns with official at ${width}: ${metrics.x}`
    );
  if (width >= 1024) {
    assert(
      trigger &&
        Math.abs(metrics.x + metrics.width - trigger.x - trigger.width - 10) <=
          1,
      `desktop theme popup aligns with its trigger and cross offset: ${metrics.x}`
    );
    assert(
      trigger && Math.abs(metrics.y - trigger.y - trigger.height - 8) <= 1,
      `desktop theme popup keeps its trigger offset: ${metrics.y}`
    );
  }
}

async function captureLanguageMenu(page, kind, width, stem) {
  const language =
    kind === 'official'
      ? page.getByRole('button', { name: 'Choose a language', exact: true })
      : page
          .locator(
            kind === 'before'
              ? 'button[aria-label^="Change language"]:visible'
              : '.header-language-trigger:visible'
          )
          .last();
  await language.click();
  await page.getByRole('menu').waitFor();
  await settleOverlay(page.getByRole('menu'));
  const languagePopup =
    kind === 'after'
      ? await page.locator('.header-language-popover').evaluate((element) => {
          const box = element.getBoundingClientRect();
          const style = getComputedStyle(element);
          return {
            x: box.x,
            y: box.y,
            width: box.width,
            height: box.height,
            radius: style.borderRadius,
            shadow: style.boxShadow,
          };
        })
      : null;
  if (kind === 'after' && languagePopup)
    assertLanguagePopup(languagePopup, width);
  await page.screenshot({
    path: stem + '-language.jpg',
    type: 'jpeg',
    quality: 85,
  });
  return languagePopup;
}

function assertLanguagePopup(popup, width) {
  assert(
    Math.abs(popup.width - 216) <= 0.5 &&
      popup.height >= 80 &&
      popup.height <= 100,
    `language popup fits two options without a heading at ${width}: ${JSON.stringify(popup)}`
  );
  assert(
    popup.x >= 0 && popup.x + popup.width <= width + 1,
    `language popup fits viewport at ${width}: ${popup.x}`
  );
  if (width === 1296)
    assert(
      Math.abs(popup.y - 60) <= 1,
      `desktop language popup y aligns with official: ${popup.y}`
    );
}

async function settleOverlay(locator) {
  await locator.evaluate(async (element) => {
    const overlay = element.closest('[data-placement]') ?? element;
    await Promise.all(
      overlay
        .getAnimations({ subtree: true })
        .filter(
          (animation) =>
            animation.effect?.getComputedTiming().iterations !== Infinity
        )
        .map((animation) => animation.finished.catch(() => undefined))
    );
  });
}
