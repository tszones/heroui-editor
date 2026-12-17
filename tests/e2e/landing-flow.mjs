import { mkdirSync, writeFileSync } from 'node:fs';
import { home as en } from '../../site/i18n/messages/en/home.ts';
import { home as zh } from '../../site/i18n/messages/zh-CN/home.ts';
import {
  assert,
  checkOverflow,
  launchBrowser,
  PRESETS,
  trackErrors,
} from './support.mjs';

const base = process.env.BASE_URL ?? 'http://127.0.0.1:5473';
const output =
  process.env.LANDING_ARTIFACTS ??
  new URL('../../../../artifacts/landing-reference/after/', import.meta.url)
    .pathname;
mkdirSync(output, { recursive: true });
const browser = await launchBrowser();
const results = [];

async function assertLandingChrome(page, t, preset, mode, label) {
  await page.evaluate(() => document.fonts.ready);
  await checkOverflow(page, label);
  const heading = page.locator('h1');
  assert((await heading.count()) === 1, 'one primary heading');
  assert(
    (await heading.innerText()) ===
      t.hero.titleLine1 + '\n' + t.hero.titleLine2,
    'localized hero'
  );
  assert(
    (await page.locator('.landing-availability').innerText()) ===
      t.hero.installNote,
    'publication disclosure'
  );
  assert(
    (await page.locator('html').getAttribute('data-theme-preset')) === preset,
    'theme preset'
  );
  assert(
    (await page.locator('html').getAttribute('data-theme-resolved')) ===
      (mode === 'system' ? 'light' : mode),
    'resolved mode'
  );
  assert(
    (await page.locator('link[rel="canonical"]').count()) === 1,
    'canonical'
  );
  assert(
    (await page.locator('meta[property="og:title"]').count()) === 1,
    'Open Graph'
  );
  const jsonLd = await page
    .locator('script[type="application/ld+json"]')
    .allTextContents();
  assert(
    jsonLd.length > 0 && jsonLd.every((text) => Boolean(JSON.parse(text))),
    'valid JSON-LD'
  );
}

async function matrixCase(locale, t, preset, mode, width) {
  const context = await browser.newContext({
    viewport: { width, height: 900 },
    colorScheme: 'light',
    reducedMotion: 'reduce',
    hasTouch: width < 500,
  });
  await context.addInitScript(
    ({ preset, mode }) => {
      localStorage.setItem(
        'heroui-editor-theme',
        JSON.stringify({ preset, mode })
      );
    },
    { preset, mode }
  );
  const page = await context.newPage();
  const errors = trackErrors(page);
  const path = locale === 'en' ? '/' : '/zh-CN';
  await page.goto(base + path, { waitUntil: 'networkidle' });
  await page
    .getByRole('textbox', { name: t.demo.editorLabel, exact: true })
    .waitFor();
  await assertLandingChrome(
    page,
    t,
    preset,
    mode,
    `${locale}/${preset}/${mode}/${width}`
  );
  assert(errors.length === 0, 'browser errors: ' + errors.join('\n'));
  await page.screenshot({
    path: `${output}${locale}-${preset}-${mode}-${width}.png`,
  });
  results.push({ locale, preset, mode, width, errors, overflow: false });
  await context.close();
}

async function exerciseEditor(page, demo, editor, t) {
  const cell = editor.locator('td').first();
  await cell.click();
  await page.keyboard.press('End');
  await page.keyboard.type(' checked');
  assert((await cell.innerText()).includes(' checked'), 'editable table cell');
  await page.keyboard.press('Control+z');
  assert(!(await cell.innerText()).includes(' checked'), 'undo');
  const checkbox = demo.getByRole('checkbox', { name: 'Add a screenshot' });
  await checkbox.click({ position: { x: 8, y: 12 } });
  assert(
    (await checkbox.getAttribute('aria-checked')) === 'true',
    'checklist toggles'
  );
  await editor.click();
  await page.keyboard.press('Control+End');
  await page.keyboard.press('Enter');
  await page.keyboard.type('/');
  await page.locator('[role="listbox"][data-editor-scroll]').waitFor();
  await page.keyboard.press('Escape');
  await demo.getByRole('button', { name: t.demo.reset, exact: true }).focus();
  await page.keyboard.press('Enter');
  assert(
    (await demo
      .getByRole('checkbox', { name: 'Add a screenshot' })
      .getAttribute('aria-checked')) === 'false',
    'keyboard reset restores seed'
  );
  const codePreset = demo.getByRole('button', {
    name: t.demo.presets.code,
    exact: true,
  });
  await codePreset.focus();
  await page.keyboard.press('Space');
  assert(
    (await codePreset.getAttribute('aria-pressed')) === 'true',
    'keyboard preset selection'
  );
  await editor.locator('[data-highlight-language]').first().waitFor();
  await demo
    .getByRole('button', { name: t.demo.presets.checklist, exact: true })
    .click();
  assert(
    (await editor.innerText()).includes('Release checklist'),
    'return to checklist'
  );
}

async function visitTemplateAndReturn(page, demo, editor, t, localePrefix) {
  const templateLink = demo.getByRole('link', {
    name: t.demo.templates,
    exact: true,
  });
  await templateLink.click();
  await page.waitForURL('**/blocks/click-to-edit');
  assert(
    new URL(page.url()).pathname === localePrefix + '/blocks/click-to-edit',
    'template navigation'
  );
  await page.locator('.docs-article > section h1').waitFor();
  await page.goBack();
  await editor.waitFor();
}

async function editorFlow(locale, t, width) {
  const page = await browser.newPage({
    viewport: { width, height: 900 },
    hasTouch: width < 500,
  });
  const errors = trackErrors(page);
  const localePrefix = locale === 'en' ? '' : '/zh-CN';
  await page.goto(base + (locale === 'en' ? '/' : '/zh-CN'), {
    waitUntil: 'networkidle',
  });
  const demo = page.locator('.landing-demo');
  const editor = demo.getByRole('textbox', {
    name: t.demo.editorLabel,
    exact: true,
  });
  await editor.waitFor();
  await exerciseEditor(page, demo, editor, t);
  await visitTemplateAndReturn(page, demo, editor, t, localePrefix);
  await demo
    .getByRole('link', { name: t.demo.playground, exact: true })
    .click();
  await page.waitForURL('**/playground');
  assert(
    new URL(page.url()).pathname === localePrefix + '/playground',
    'playground link navigation'
  );
  await page.goBack();
  await editor.waitFor();
  const primary = page.locator('.landing-hero-actions a').first();
  await primary.focus();
  await page.keyboard.press('Enter');
  await page.waitForURL('**/docs/quick-start');
  assert(
    new URL(page.url()).pathname === localePrefix + '/docs/quick-start',
    'localized quick-start navigation'
  );
  assert(
    errors.length === 0,
    'interaction browser errors: ' + errors.join('\n')
  );
  await page.close();
}

try {
  for (const [locale, t] of [
    ['en', en],
    ['zh-CN', zh],
  ]) {
    for (const preset of PRESETS) {
      for (const mode of ['light', 'dark', 'system']) {
        for (const width of [1296, 390, 360])
          await matrixCase(locale, t, preset, mode, width);
      }
    }
    for (const width of [1296, 390]) await editorFlow(locale, t, width);
  }
  writeFileSync(
    `${output}matrix.json`,
    JSON.stringify({ cases: results, interactionFlows: 4 }, null, 2)
  );
  process.stdout.write(
    `Passed ${results.length} landing locale/theme/viewport cases and 4 editor/navigation flows.\n`
  );
} finally {
  await browser.close();
}
