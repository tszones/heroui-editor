import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  assert,
  checkOverflow,
  launchBrowser,
  MODES,
  PRESETS,
} from './support.mjs';
import {
  verifyDownloadBusy,
  verifyImageDialog,
  verifyPurchasesLoading,
} from './unified-loading-account-flow.mjs';
import {
  assertNoVisibleCopy,
  assertSkeletonVisible,
  assertSpinnerVisible,
  check,
  closeContext,
  installReviewLoadingProbe,
  newThemePage,
  REPORT,
  shot,
  sleep,
  writeReport,
} from './unified-loading-support.mjs';

const args = Object.fromEntries(
  process.argv.slice(2).map((arg) => {
    const [key, value] = arg.replace(/^--/, '').split('=');
    return [key, value ?? 'true'];
  })
);
const base =
  args['base-url'] ??
  process.env.UNIFIED_LOADING_URL ??
  'http://127.0.0.1:5399';
const outputDir = fileURLToPath(
  new URL(
    args.out ??
      process.env.UNIFIED_LOADING_ARTIFACTS ??
      '../../artifacts/unified-loading/',
    import.meta.url
  )
);
mkdirSync(outputDir, { recursive: true });
REPORT.base = base;
const scope = args.scope ?? 'all';
if (!['all', 'docs', 'actions'].includes(scope))
  throw new Error(`Unknown loading test scope: ${scope}`);

async function holdChunk(page, pattern) {
  let release;
  const held = new Promise((resolve) => {
    release = resolve;
  });
  await page.route(pattern, async (route) => {
    await held;
    await route.continue();
  });
  return release;
}

async function verifyLoadingStatus(region, label, name) {
  const status = region.locator('output.sr-only[aria-live="polite"]');
  check(`${name} has one hidden polite status`, (await status.count()) === 1);
  check(
    `${name} keeps its localized status`,
    (await status.textContent()) === label
  );
}

async function verifyRouteLoading(browser) {
  const { context, page, errors } = await newThemePage(
    browser,
    'default',
    'light'
  );
  await page.route('**/assets/login-*.js', async (route) => {
    await sleep(1600);
    await route.continue();
  });
  await page.goto(`${base}/`, { waitUntil: 'domcontentloaded' });
  await page.locator('.landing-hero').waitFor();
  await page.getByRole('link', { name: 'Sign in', exact: true }).click();
  await assertSpinnerVisible(page.locator('main'), 'route fallback');
  assert(
    await page
      .locator('main .site-container output[aria-live="polite"]')
      .count(),
    'route fallback keeps a polite status'
  );
  await assertNoVisibleCopy(page, 'route loading');
  await checkOverflow(page, 'route loading');
  await shot(page, outputDir, '01-route-loading-en-light');
  REPORT.checks.push({
    name: 'route loading captures spinner after Sign In',
    ok: true,
  });
  await page.getByRole('heading', { name: 'Sign in', level: 1 }).waitFor();
  await closeContext(context, errors, 'route loading');
}

async function verifyLoginPending(browser) {
  const { context, page, errors } = await newThemePage(
    browser,
    'glass',
    'dark'
  );
  await page.route('**/api/auth/sign-in/email', async (route) => {
    await sleep(1500);
    await route
      .fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true }),
      })
      .catch(() => {});
  });
  await page.goto(`${base}/login`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('heading', { name: 'Sign in', level: 1 }).waitFor();
  await page.locator('main input[name="email"]').fill('reader@example.test');
  await page.getByLabel('Password').fill('wrong-password');
  const submit = page.getByRole('button', { name: 'Sign in', exact: true });
  await submit.click();
  await assertSpinnerVisible(submit, 'login submit');
  check(
    'login pending keeps stable label',
    (await submit.innerText()).includes('Sign in'),
    await submit.innerText()
  );
  check(
    'login pending aria-busy',
    (await submit.getAttribute('aria-busy')) === 'true'
  );
  check('login pending disabled', (await submit.isDisabled()) === true);
  const status = page.locator('form output.sr-only[aria-live="polite"]');
  check(
    'login pending sr-only status',
    (await status.innerText()).includes('Signing in…'),
    await status.innerText()
  );
  await assertNoVisibleCopy(page, 'login pending');
  await checkOverflow(page, 'login pending');
  await shot(page, outputDir, '02-login-pending-glass-dark');
  await closeContext(context, errors, 'login pending');
}

async function verifyGithubPending(browser) {
  const { context, page, errors } = await newThemePage(
    browser,
    'default',
    'light',
    {
      locale: 'zh-CN',
    }
  );
  await page.route('**/api/auth/sign-in/social', async (route) => {
    await sleep(1500);
    await route
      .fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({}),
      })
      .catch(() => {});
  });
  await page.goto(`${base}/zh-CN/login`, { waitUntil: 'domcontentloaded' });
  const github = page
    .locator('button[data-slot="button"]')
    .filter({ hasText: '使用 GitHub 继续' });
  await github.click();
  await assertSpinnerVisible(github, 'github pending');
  check(
    'github pending keeps stable label',
    (await github.innerText()).includes('使用 GitHub 继续')
  );
  check(
    'github pending aria-busy',
    (await github.getAttribute('aria-busy')) === 'true'
  );
  check('github pending disabled', (await github.isDisabled()) === true);
  const status = page.locator('output.sr-only[aria-live="polite"]');
  check(
    'github pending sr-only status',
    (await status.innerText()).includes('正在跳转…')
  );
  await assertNoVisibleCopy(page, 'github pending');
  await checkOverflow(page, 'github pending');
  await shot(page, outputDir, '03-github-pending-zh-light');
  await closeContext(context, errors, 'github pending');
}

async function verifyDocsLoading(browser, locale) {
  const { context, page, errors } = await newThemePage(
    browser,
    'default',
    'light',
    { locale }
  );
  const release = await holdChunk(page, '**/assets/content-*.js');
  const prefix = locale === 'en' ? '' : '/zh-CN';
  const label = `docs loading ${locale}`;
  await page.goto(`${base}${prefix}/docs/blocks`, {
    waitUntil: 'domcontentloaded',
  });
  const feedback = page.locator('.docs-loading-feedback');
  await assertSkeletonVisible(feedback, label);
  await verifyLoadingStatus(
    feedback,
    locale === 'en' ? 'Loading…' : '正在加载…',
    label
  );
  await assertNoVisibleCopy(page, label);
  await checkOverflow(page, label);
  await shot(page, outputDir, `04-docs-loading-${locale}-light`);
  release();
  await page.locator('.docs-prose h2').first().waitFor();
  check(
    `${label} is replaced by document content`,
    (await feedback.count()) === 0
  );
  check(
    `${label} leaves no content spinner`,
    (await page.locator('.docs-prose [data-slot="spinner"]').count()) === 0
  );
  await closeContext(context, errors, label);
}

async function verifySearchFallback(browser, locale) {
  const { context, page, errors } = await newThemePage(
    browser,
    'default',
    'light',
    { locale }
  );
  const prefix = locale === 'en' ? '' : '/zh-CN';
  const label = `search fallback ${locale}`;
  await page.goto(`${base}${prefix}/docs/blocks`, {
    waitUntil: 'domcontentloaded',
  });
  await page.locator('.docs-prose h2').first().waitFor();
  const release = await holdChunk(page, '**/assets/search-dialog-*.js');
  await page
    .getByRole('button', {
      name: locale === 'en' ? 'Search documentation' : '搜索文档',
      exact: true,
    })
    .click();
  const dialog = page.getByRole('dialog');
  await dialog.waitFor();
  await assertSkeletonVisible(dialog, label);
  await verifyLoadingStatus(
    dialog,
    locale === 'en' ? 'Loading…' : '正在加载…',
    label
  );
  await assertNoVisibleCopy(page, label);
  await checkOverflow(page, label);
  await shot(page, outputDir, `05-search-fallback-${locale}-light`);
  const input = dialog.getByRole('searchbox');
  release();
  await input.waitFor();
  check(
    `${label} is replaced by search input`,
    (await dialog.locator('.docs-loading-lines').count()) === 0
  );
  await input.fill(locale === 'en' ? 'uploads' : '图片');
  await dialog.locator('.docs-search-result').first().waitFor();
  check(
    `${label} produces real search results`,
    (await dialog.locator('.docs-search-result').count()) > 0
  );
  check(
    `${label} leaves no spinner`,
    (await dialog.locator('[data-slot="spinner"]').count()) === 0
  );
  await shot(page, outputDir, `05-search-results-${locale}-light`);
  await closeContext(context, errors, label);
}

async function verifyDocumentOutput(browser, locale) {
  const { context, page, errors } = await newThemePage(
    browser,
    'default',
    'light',
    { locale }
  );
  await page.addInitScript(() => {
    window.__documentOutputLoading = null;
    new MutationObserver(() => {
      if (window.__documentOutputLoading) return;
      const example = document.querySelector('[data-document-example]');
      const skeleton = example?.querySelector('.docs-loading-lines');
      if (!skeleton) return;
      window.__documentOutputLoading = {
        lines: skeleton.children.length,
        spinners: example.querySelectorAll('[data-slot="spinner"]').length,
        status: skeleton.previousElementSibling?.matches(
          'output.sr-only[aria-live="polite"]'
        )
          ? skeleton.previousElementSibling.textContent
          : null,
      };
    }).observe(document, { childList: true, subtree: true });
  });
  const prefix = locale === 'en' ? '' : '/zh-CN';
  await page.goto(`${base}${prefix}/docs/content-state`, {
    waitUntil: 'domcontentloaded',
  });
  const example = page.locator('[data-document-example]');
  await example.locator('[contenteditable="true"]').waitFor();
  await page.waitForFunction(() =>
    document
      .querySelector('[data-document-example] pre code')
      ?.textContent?.includes('"root"')
  );
  const seen = await page.evaluate(() => window.__documentOutputLoading);
  check(
    `document output ${locale} starts with only skeleton lines`,
    seen?.lines === 3 && seen.spinners === 0,
    JSON.stringify(seen)
  );
  check(
    `document output ${locale} keeps its localized status`,
    seen?.status ===
      (locale === 'en' ? 'Preparing document output…' : '正在生成文档输出…'),
    JSON.stringify(seen)
  );
  check(
    `document output ${locale} removes the skeleton when ready`,
    (await example.locator('.docs-loading-lines').count()) === 0
  );
  check(
    `document output ${locale} leaves no loading status`,
    (await example
      .locator('output.sr-only')
      .filter({
        hasText:
          locale === 'en' ? 'Preparing document output…' : '正在生成文档输出…',
      })
      .count()) === 0
  );
  await checkOverflow(page, `document output ${locale}`);
  await shot(page, outputDir, `document-output-ready-${locale}`);
  await closeContext(context, errors, `document output ${locale}`);
}

async function verifyThemePreset(browser, preset, mode) {
  const { context, page, errors } = await newThemePage(browser, preset, mode, {
    locale: 'en',
  });
  const release = await holdChunk(page, '**/assets/content-*.js');
  await page.goto(`${base}/docs/blocks`, { waitUntil: 'domcontentloaded' });
  await page.locator('.docs-loading-feedback').waitFor({ state: 'visible' });
  const skeleton = await assertSkeletonVisible(
    page.locator('.docs-loading-feedback'),
    `docs loading ${preset}/${mode}`
  );
  const background = await skeleton
    .locator('span')
    .first()
    .evaluate((node) => getComputedStyle(node).backgroundColor);
  check(
    `skeleton color resolves in ${preset}/${mode}`,
    Boolean(background) && background !== 'rgba(0, 0, 0, 0)',
    background
  );
  await assertNoVisibleCopy(page, `docs loading ${preset}/${mode}`);
  await checkOverflow(page, `docs loading ${preset}/${mode}`);
  await shot(page, outputDir, `theme-docs-loading-${preset}-${mode}`);
  release();
  await page.locator('.docs-prose h2').first().waitFor();
  await closeContext(context, errors, `theme ${preset}/${mode}`);
}

async function verifyReducedMotion(browser) {
  const { context, page, errors } = await newThemePage(
    browser,
    'default',
    'light',
    {
      reducedMotion: 'reduce',
      locale: 'en',
    }
  );
  const release = await holdChunk(page, '**/assets/content-*.js');
  await page.goto(`${base}/docs/blocks`, { waitUntil: 'domcontentloaded' });
  await page.locator('.docs-loading-feedback').waitFor({ state: 'visible' });
  const skeleton = await assertSkeletonVisible(
    page.locator('.docs-loading-feedback'),
    'reduced motion skeleton'
  );
  check(
    'reduced motion keeps skeleton lines static',
    (await skeleton
      .locator('span')
      .first()
      .evaluate((node) => getComputedStyle(node).animationName)) === 'none'
  );
  release();
  await page.locator('.docs-prose h2').first().waitFor();
  await closeContext(context, errors, 'reduced motion');
}

async function verifyThemeMatrix(browser) {
  for (const preset of PRESETS) {
    for (const mode of MODES) {
      await verifyThemePreset(browser, preset, mode);
    }
  }
  await verifyReducedMotion(browser);
}

async function verifyPlayground(browser) {
  const { context, page, errors } = await newThemePage(
    browser,
    'default',
    'light'
  );
  await installReviewLoadingProbe(page);
  await page.goto(`${base}/playground?preset=full`, {
    waitUntil: 'domcontentloaded',
  });
  await page.locator('.playground-editor [contenteditable="true"]').waitFor();
  const seen = await page.evaluate(() => ({
    seen: window.__reviewLoadingSeen,
    text: window.__reviewLoadingText,
  }));
  check(
    'playground review panels render loading spinners before editor ready',
    seen.seen,
    JSON.stringify(seen)
  );
  for (const phrase of ['Loading playground…', '正在加载 Playground…'])
    check(
      `playground review fallback text has no ${phrase}`,
      !seen.text.includes(phrase),
      seen.text
    );
  await assertNoVisibleCopy(page, 'playground loaded');
  await checkOverflow(page, 'playground loaded');
  await shot(page, outputDir, '06-playground-loaded-en-light');
  await closeContext(context, errors, 'playground review');
}

const browser = await launchBrowser();
try {
  if (scope === 'all') await verifyRouteLoading(browser);
  if (scope === 'all' || scope === 'actions') {
    await verifyLoginPending(browser);
    await verifyGithubPending(browser);
    await verifyDownloadBusy(browser, base, outputDir);
    await verifyImageDialog(browser, base, outputDir);
  }
  if (scope === 'all' || scope === 'docs') {
    for (const locale of ['en', 'zh-CN']) {
      await verifyDocsLoading(browser, locale);
      await verifySearchFallback(browser, locale);
      await verifyDocumentOutput(browser, locale);
    }
    await verifyThemeMatrix(browser);
  }
  if (scope === 'all') {
    await verifyPlayground(browser);
    await verifyPurchasesLoading(browser, base, outputDir);
  }
  writeReport(outputDir, base);
} finally {
  await browser.close();
}
