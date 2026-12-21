import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { textContrast } from './purchases-contrast.mjs';
import { labels, mockPurchases } from './purchases-support.mjs';
import {
  assert,
  checkOverflow,
  launchBrowser,
  trackErrors,
} from './support.mjs';

const base = process.env.BASE_URL ?? 'http://127.0.0.1:5274';
const output = fileURLToPath(
  new URL('../../artifacts/purchases-redesign/', import.meta.url)
);
mkdirSync(output, { recursive: true });
const browser = await launchBrowser();
const report = {
  base,
  data: 'Synthetic network fixtures only; no login or payment service contacted.',
  checks: [],
  screenshots: [],
  contrast: [],
};

function check(name, passed) {
  assert(passed, name);
  report.checks.push(name);
}

async function screenshot(page, name) {
  await checkOverflow(page, name);
  const ratios = await textContrast(page);
  const minimum = Math.min(...ratios);
  check(name + ' field text contrast meets 4.5:1', minimum >= 4.5);
  report.contrast.push({
    screenshot: name,
    minimum: Number(minimum.toFixed(2)),
  });
  const path = name + '.png';
  await page.screenshot({ path: output + path, fullPage: true });
  report.screenshots.push(path);
}

async function openScenario(locale, mode, width) {
  const context = await browser.newContext({
    viewport: { width, height: width === 390 ? 844 : 900 },
    reducedMotion: 'reduce',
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
  const state = await mockPurchases(page);
  return { context, page, state, errors };
}

async function tabChecks(page, copy, prefix) {
  const orders = page.getByRole('tab', { name: copy.orders, exact: true });
  const access = page.getByRole('tab', { name: copy.access, exact: true });
  await orders.waitFor();
  await page
    .getByRole('button', { name: copy.download, exact: true })
    .waitFor();
  check(
    prefix + ' defaults to orders',
    (await orders.getAttribute('aria-selected')) === 'true'
  );
  check(
    prefix + ' hides CLI controls from first panel',
    !(await page.getByRole('textbox', { name: copy.name }).isVisible())
  );
  check(
    prefix + ' no release version in page',
    !/Version|版本|0\.3\.0|0\.2\.1/.test(await page.locator('main').innerText())
  );
  await screenshot(page, prefix + '-orders');
  await orders.focus();
  await page.keyboard.press('ArrowRight');
  await page.getByRole('textbox', { name: copy.name }).waitFor();
  check(
    prefix + ' arrow key selects and focuses access',
    (await access.getAttribute('aria-selected')) === 'true' &&
      (await access.evaluate((el) => el === document.activeElement))
  );
  await page.keyboard.press('Home');
  check(
    prefix + ' Home returns to orders',
    (await orders.getAttribute('aria-selected')) === 'true'
  );
  await access.click();
  await page.getByText('Development laptop', { exact: true }).waitFor();
  check(
    prefix + ' click selects access and hides downloads',
    !(await page
      .getByRole('button', { name: copy.download, exact: true })
      .isVisible())
  );
  check(
    prefix + ' exactly two CLI commands',
    (await page.getByRole('tabpanel').locator('.docs-command-line').count()) ===
      2
  );
  check(
    prefix + ' no version in access panel',
    !/Version|版本|0\.3\.0|0\.2\.1/.test(
      await page.getByRole('tabpanel').innerText()
    )
  );
  await screenshot(page, prefix + '-access');
}

async function interactionChecks(page, state, copy, prefix) {
  const panel = page.getByRole('tabpanel');
  const firstCommand = panel.locator('.docs-command-line').first();
  await firstCommand.getByRole('button').click();
  check(
    prefix + ' command copy works',
    (await page.evaluate(() => window.fixtureCopies.at(-1))) ===
      'npx heroui-editor-pro login'
  );
  await page.getByRole('textbox', { name: copy.name }).fill('Synthetic CI key');
  await page.getByRole('button', { name: copy.create, exact: true }).click();
  await panel.getByText('Synthetic CI key', { exact: true }).waitFor();
  check(prefix + ' create issues one request', state.createCount === 1);
  await page.getByRole('button', { name: copy.copy, exact: true }).click();
  check(
    prefix + ' revealed value copies exactly',
    (await page.evaluate(() => window.fixtureCopies.at(-1))) === state.revealed
  );
  check(
    prefix + ' revealed value stays outside token list',
    !(await panel.locator('ul').innerText()).includes(state.revealed)
  );
  await screenshot(page, prefix + '-access-revealed');
  const card = panel.locator('li').filter({ hasText: 'Synthetic CI key' });
  await card.getByRole('button', { name: copy.revoke, exact: true }).click();
  await card
    .getByRole('button', { name: copy.revoke, exact: true })
    .waitFor({ state: 'detached' });
  check(
    prefix + ' revoke uses created token id',
    state.revokedIds[0] === 'fixture-created-1'
  );
  const reads = state.tokenReads;
  await page.getByRole('tab', { name: copy.orders, exact: true }).click();
  const downloaded = page.waitForEvent('download');
  await page.getByRole('button', { name: copy.download, exact: true }).click();
  const file = await downloaded;
  check(
    prefix + ' download preserves request and filename',
    state.ticketCount === 1 &&
      state.downloadCount === 1 &&
      file.suggestedFilename() === 'heroui-editor-blocks-pro-fixture-.zip'
  );
  await page.getByRole('tab', { name: copy.access, exact: true }).click();
  check(
    prefix + ' switching retains revealed value without refetching',
    (await page
      .getByRole('tabpanel')
      .getByText(state.revealed, { exact: true })
      .isVisible()) && reads === state.tokenReads
  );
  await page.getByRole('textbox', { name: copy.name }).fill('Enter submission');
  await page.getByRole('textbox', { name: copy.name }).press('Enter');
  await panel.getByText('Enter submission', { exact: true }).waitFor();
  check(
    prefix + ' keyboard form submission creates once',
    state.createCount === 2
  );
}

async function failureChecks() {
  const { context, page, state } = await openScenario('en', 'light', 390);
  state.failDownload = true;
  await page.goto(base + '/purchases');
  await page
    .getByRole('button', { name: 'Download archive', exact: true })
    .click();
  await page
    .getByRole('alert')
    .filter({ hasText: 'Download could not be completed.' })
    .waitFor();
  check(
    'download failure remains visible and clears busy state',
    await page
      .getByRole('button', { name: 'Download archive', exact: true })
      .isEnabled()
  );
  await page.getByRole('tab', { name: 'CLI & tokens', exact: true }).click();
  state.failRevoke = true;
  await page
    .getByRole('button', { name: 'Revoke', exact: true })
    .first()
    .click();
  await page
    .getByRole('alert')
    .filter({ hasText: 'Could not revoke the token.' })
    .waitFor();
  check(
    'revoke failure remains visible without marking a token revoked',
    state.revokedIds.length === 0
  );
  state.failRevoke = false;
  await page.reload();
  await page.getByRole('tab', { name: 'CLI & tokens', exact: true }).click();
  const longName = 'n'.repeat(64);
  state.revealed = 'fixture-only-' + 'x'.repeat(100);
  await page.getByRole('textbox', { name: 'Token name' }).fill(longName);
  await page.getByRole('textbox', { name: 'Token name' }).press('Enter');
  await page.getByText(longName, { exact: true }).waitFor();
  await screenshot(page, 'en-390-light-access-long-values');
  check('maximum token names and long revealed values fit 390px', true);
  await context.close();
}

async function stateChecks() {
  const { context, page, state } = await openScenario('en', 'light', 390);
  let release;
  state.tokens = [];
  state.orders = [];
  state.tokenGate = new Promise((resolve) => {
    release = resolve;
  });
  await page.goto(base + '/purchases');
  await page.getByText('No purchases yet', { exact: true }).waitFor();
  await page.getByRole('tab', { name: 'CLI & tokens', exact: true }).click();
  await page.getByRole('tabpanel').locator('[data-slot="spinner"]').waitFor();
  check('token loading uses existing spinner', true);
  release();
  await page.getByText('No tokens yet.', { exact: true }).waitFor();
  check(
    'empty orders and unlicensed token panel remain usable',
    await page
      .getByText('No active Blocks Pro purchase.', { exact: true })
      .isVisible()
  );
  state.failCreate = true;
  await page.getByRole('button', { name: 'Create token', exact: true }).click();
  await page
    .getByRole('alert')
    .filter({ hasText: 'Could not create the token.' })
    .waitFor();
  check('create errors remain visible', true);
  state.failTokens = true;
  await page.reload();
  await page.getByRole('tab', { name: 'CLI & tokens', exact: true }).click();
  await page
    .getByRole('alert')
    .filter({ hasText: 'Could not load tokens.' })
    .waitFor();
  check('token load errors remain visible', true);
  state.failOrders = true;
  await page.reload();
  await page
    .getByRole('alert')
    .filter({ hasText: 'Could not load purchases.' })
    .waitFor();
  state.failOrders = false;
  await page.getByRole('button', { name: 'Try again', exact: true }).click();
  await page.getByText('No purchases yet', { exact: true }).waitFor();
  check('purchase error retry recovers', true);
  state.authenticated = false;
  await page.reload();
  await page.waitForURL('**/login?next=%2Fpurchases');
  check('anonymous purchases still redirect to login', true);
  await context.close();
}

try {
  for (const locale of ['en', 'zh-CN']) {
    for (const width of [1296, 390]) {
      for (const mode of ['light', 'dark']) {
        const prefix = `${locale}-${width}-${mode}`;
        const { context, page, state, errors } = await openScenario(
          locale,
          mode,
          width
        );
        await page.goto(
          base + (locale === 'en' ? '' : '/zh-CN') + '/purchases'
        );
        await page.evaluate(() => document.fonts.ready);
        const copy = labels(locale);
        await tabChecks(page, copy, prefix);
        if (
          mode === 'light' &&
          ((locale === 'en' && width === 1296) ||
            (locale === 'zh-CN' && width === 390))
        )
          await interactionChecks(page, state, copy, prefix);
        check(prefix + ' no console or page errors', errors.length === 0);
        await context.close();
      }
    }
  }
  await stateChecks();
  await failureChecks();
  report.passed = true;
} finally {
  writeFileSync(
    output + 'browser-validation.json',
    JSON.stringify(report, null, 2) + '\n'
  );
  await browser.close();
}
process.stdout.write(
  JSON.stringify({
    passed: report.passed,
    checks: report.checks.length,
    screenshots: report.screenshots.length,
  }) + '\n'
);
