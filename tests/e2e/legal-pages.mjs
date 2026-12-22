import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { textContrast } from './purchases-contrast.mjs';
import {
  assert,
  checkOverflow,
  launchBrowser,
  trackErrors,
} from './support.mjs';

const origin = process.env.LEGAL_PAGES_URL || 'http://127.0.0.1:5278';
const artifacts = fileURLToPath(
  new URL('../../artifacts/legal-pages/', import.meta.url)
);
const results = [];

function localized(locale, route) {
  return (locale === 'en' ? '' : '/zh-CN') + route;
}

async function verifySeo(page, locale, document) {
  const canonical = await page
    .locator('link[rel="canonical"]')
    .getAttribute('href');
  assert(
    canonical === origin + localized(locale, '/' + document),
    'canonical URL'
  );
  const alternate = page.locator('link[hreflang="zh-CN"]');
  assert(
    (await alternate.getAttribute('href')).endsWith('/zh-CN/' + document),
    'hreflang'
  );
}

async function verifyPage(page, locale, document) {
  const title =
    document === 'terms'
      ? locale === 'en'
        ? 'Terms of Service'
        : '服务条款'
      : locale === 'en'
        ? 'Privacy Policy'
        : '隐私政策';
  await page.locator('main h1', { hasText: title }).waitFor();
  assert(
    (await page.title()) === `${title} | HeroUI Editor`,
    'localized SEO title'
  );
  assert(
    (await page.locator('main time').textContent()) ===
      (locale === 'en'
        ? 'Last updated: December 21, 2026'
        : '最后更新：2026年12月21日'),
    'update date'
  );
  const emails = page.locator('main a[href="mailto:support@tszones.com"]');
  assert((await emails.count()) >= 2, 'support email links');
  assert(
    (await emails.first().textContent()) === 'support@tszones.com',
    'email label'
  );
  await verifySeo(page, locale, document);
  if (document === 'terms')
    assert(
      (await page
        .locator(`main a[href="${localized(locale, '/purchases')}"]`)
        .count()) === 1,
      'localized purchase link'
    );
  const contrast = await textContrast(page);
  assert(contrast.length > 10, 'all paragraphs measured');
  const minimumContrast = Math.min(...contrast);
  assert(minimumContrast >= 4.5, `body/date contrast ${minimumContrast}`);
  return { title, minimumContrast, emailLinks: await emails.count() };
}

async function checkFooter(page, locale) {
  const footer = page.locator('footer');
  for (const document of ['terms', 'privacy']) {
    const href = localized(locale, '/' + document);
    const link = footer.locator(`a[href="${href}"]`);
    assert((await link.count()) === 1, `footer ${href}`);
    await link.click();
    await page.waitForURL(origin + href);
    await page.locator('main article, main > article').waitFor();
    assert(
      (await page.locator('main h1').count()) === 1,
      'footer navigation rendered'
    );
    await checkOverflow(page, 'footer navigation');
  }
  const targets = await footer.locator('a').evaluateAll((links) =>
    links.map((link) => {
      const rect = link.getBoundingClientRect();
      return {
        width: rect.width,
        height: rect.height,
        left: rect.left,
        right: rect.right,
      };
    })
  );
  const viewport = page.viewportSize().width;
  const legalLinkColors = await footer
    .locator('.site-footer-meta-list a')
    .evaluateAll((links) => links.map((link) => getComputedStyle(link).color));
  const bodyColor = await page
    .locator('main p')
    .first()
    .evaluate((paragraph) => getComputedStyle(paragraph).color);
  assert(
    legalLinkColors.every((color) => color === bodyColor),
    'legal links use the readable foreground color'
  );
  assert(
    targets.every(
      (target) =>
        target.width > 0 &&
        target.height >= 28 &&
        target.left >= 0 &&
        target.right <= viewport
    ),
    'footer links fit and remain clickable'
  );
}

async function runCase(browser, locale, document, width, mode) {
  const context = await browser.newContext({
    viewport: { width, height: width === 390 ? 844 : 900 },
    colorScheme: mode,
  });
  await context.addInitScript(
    ({ locale, mode }) => {
      localStorage.setItem('heroui-editor-locale', locale);
      localStorage.setItem(
        'heroui-editor-theme',
        JSON.stringify({ preset: 'default', mode })
      );
    },
    { locale, mode }
  );
  const page = await context.newPage();
  // Static preview has no auth backend. This public-page matrix stays anonymous.
  await page.route('**/api/auth/get-session', (route) =>
    route.fulfill({ json: null })
  );
  const errors = trackErrors(page);
  const route = localized(locale, '/' + document);
  const response = await page.goto(origin + route, {
    waitUntil: 'networkidle',
  });
  assert(response.ok(), `${route} direct entry`);
  await page.evaluate(() => document.fonts.ready);
  const details = await verifyPage(page, locale, document);
  await checkOverflow(page, route);
  assert(
    (await page.locator('html').getAttribute('data-theme')) === mode,
    `resolved ${mode} theme`
  );
  const screenshot = `${locale}-${document}-${width}-${mode}.png`;
  await page.screenshot({ path: artifacts + screenshot, fullPage: true });
  await checkFooter(page, locale);
  assert(errors.length === 0, 'console/page errors: ' + errors.join('\n'));
  results.push({
    route,
    width,
    mode,
    ...details,
    screenshot,
    overflow: false,
    footerLinks: true,
    errors,
  });
  await context.close();
}

await mkdir(artifacts, { recursive: true });
const browser = await launchBrowser();
try {
  for (const locale of ['en', 'zh-CN'])
    for (const document of ['terms', 'privacy'])
      for (const width of [1296, 390])
        for (const mode of ['light', 'dark'])
          await runCase(browser, locale, document, width, mode);
  await writeFile(
    artifacts + 'browser-validation.json',
    JSON.stringify({ browser: browser.version(), origin, results }, null, 2) +
      '\n'
  );
  process.stdout.write(
    `Legal pages: ${results.length} cases passed; screenshots in ${artifacts}\n`
  );
} finally {
  await browser.close();
}
