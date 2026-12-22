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
      '../../../../artifacts/unified-loading/',
    import.meta.url
  )
);
mkdirSync(outputDir, { recursive: true });
REPORT.base = base;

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
  await page.getByLabel('Email').fill('reader@example.test');
  await page.getByLabel('Password').fill('wrong-password');
  const submit = page.locator('form button[data-slot="button"]').first();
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

async function verifyDocsLoading(browser) {
  const { context, page, errors } = await newThemePage(
    browser,
    'default',
    'light'
  );
  await page.route('**/assets/content-*.js', async (route) => {
    await sleep(1700);
    await route.continue();
  });
  await page.goto(`${base}/docs/blocks`, { waitUntil: 'domcontentloaded' });
  await page.locator('.docs-loading-feedback').waitFor({ state: 'visible' });
  await assertSpinnerVisible(
    page.locator('.docs-loading-feedback'),
    'docs loading'
  );
  check(
    'docs loading keeps polite status',
    (await page
      .locator('.docs-loading-feedback output[aria-live="polite"]')
      .count()) === 1
  );
  await assertNoVisibleCopy(page, 'docs loading');
  await checkOverflow(page, 'docs loading');
  await shot(page, outputDir, '04-docs-loading-en-light');
  await closeContext(context, errors, 'docs loading');
}

async function verifySearchFallback(browser) {
  const { context, page, errors } = await newThemePage(
    browser,
    'default',
    'light'
  );
  await page.goto(`${base}/docs/blocks`, { waitUntil: 'domcontentloaded' });
  await page.locator('.docs-article > section h1').first().waitFor();
  await page.route('**/assets/search-dialog-*.js', async (route) => {
    await sleep(1400);
    await route.continue();
  });
  await page
    .getByRole('button', { name: 'Search documentation', exact: true })
    .click();
  const dialog = page.getByRole('dialog');
  await dialog.waitFor();
  await assertSpinnerVisible(dialog, 'search fallback');
  await assertNoVisibleCopy(page, 'search fallback');
  await checkOverflow(page, 'search fallback');
  await shot(page, outputDir, '05-search-fallback-en-light');
  REPORT.checks.push({
    name: 'search fallback centers spinner until dialog chunk loads',
    ok: true,
  });
  await dialog.getByRole('searchbox').waitFor();
  await closeContext(context, errors, 'search fallback');
}

async function verifyThemePreset(browser, preset, mode) {
  const { context, page, errors } = await newThemePage(browser, preset, mode);
  await page.route('**/assets/content-*.js', async (route) => {
    await sleep(1200);
    await route.continue();
  });
  await page.goto(`${base}/docs/blocks`, { waitUntil: 'domcontentloaded' });
  await page.locator('.docs-loading-feedback').waitFor({ state: 'visible' });
  const spinner = await assertSpinnerVisible(
    page.locator('.docs-loading-feedback'),
    `docs loading ${preset}/${mode}`
  );
  const style = await spinner.evaluate((node) => ({
    color: getComputedStyle(node).color,
    animation: getComputedStyle(node).animationName,
  }));
  check(
    `spinner color resolves in ${preset}/${mode}`,
    Boolean(style.color),
    style.color
  );
  await assertNoVisibleCopy(page, `docs loading ${preset}/${mode}`);
  await checkOverflow(page, `docs loading ${preset}/${mode}`);
  await shot(page, outputDir, `theme-docs-loading-${preset}-${mode}`);
  await closeContext(context, errors, `theme ${preset}/${mode}`);
}

async function verifyReducedMotion(browser) {
  const { context, page, errors } = await newThemePage(
    browser,
    'default',
    'light',
    {
      reducedMotion: 'reduce',
    }
  );
  await page.route('**/assets/content-*.js', async (route) => {
    await sleep(1200);
    await route.continue();
  });
  await page.goto(`${base}/docs/blocks`, { waitUntil: 'domcontentloaded' });
  await page.locator('.docs-loading-feedback').waitFor({ state: 'visible' });
  const spinner = await assertSpinnerVisible(
    page.locator('.docs-loading-feedback'),
    'reduced motion spinner'
  );
  check(
    'reduced motion stops spinner animation',
    (await spinner.evaluate((node) => getComputedStyle(node).animationName)) ===
      'none'
  );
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
  await verifyRouteLoading(browser);
  await verifyLoginPending(browser);
  await verifyGithubPending(browser);
  await verifyDocsLoading(browser);
  await verifySearchFallback(browser);
  await verifyThemeMatrix(browser);
  await verifyPlayground(browser);
  await verifyPurchasesLoading(browser, base, outputDir);
  await verifyDownloadBusy(browser, base, outputDir);
  await verifyImageDialog(browser, base, outputDir);
  writeReport(outputDir, base);
} finally {
  await browser.close();
}
