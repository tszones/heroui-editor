import { mkdir, writeFile } from 'node:fs/promises';
import { verifyEditorAndSettings } from './playground-interactions.mjs';
import {
  artifactDir,
  assertDrawerStable,
  assertNoOverflow,
  baseUrl,
  readConfig,
  shot,
  waitForPlayground,
} from './playground-support.mjs';
import { assert, launchBrowser, trackErrors } from './support.mjs';

const PRESETS = ['default', 'glass', 'brutalism', 'mouve'];
const MODES = ['light', 'dark'];
const SIZES = [
  { name: 'desktop', width: 1296, height: 900 },
  { name: 'mobile', width: 390, height: 844 },
  { name: 'narrow', width: 360, height: 800 },
];
const LOCALES = [
  { locale: 'en', prefix: '', lang: 'en' },
  { locale: 'zh-CN', prefix: '/zh-CN', lang: 'zh-CN' },
];

async function readMatrixState(page) {
  return page.evaluate(() => ({
    lang: document.documentElement.lang,
    preset: document.documentElement.dataset.themePreset,
    mode: document.documentElement.dataset.themeMode,
    resolved: document.documentElement.dataset.themeResolved,
    panelVisible:
      document.querySelector('.playground-panel')?.getBoundingClientRect()
        .width > 0 ?? false,
    mobileButtonVisible: Array.from(
      document.querySelectorAll('.playground-mobile-only')
    ).some((node) => node.getBoundingClientRect().width > 0),
  }));
}

function shouldCapture(item, size, mode, preset) {
  return (
    preset === 'default' ||
    (size.name === 'desktop' &&
      mode === 'light' &&
      item.locale === 'en' &&
      preset !== 'default') ||
    (size.name === 'mobile' &&
      mode === 'dark' &&
      item.locale === 'zh-CN' &&
      preset === 'glass')
  );
}

async function runMatrixCase(page, item, size, mode, preset, report) {
  await page.evaluate(
    ({ preset, mode, locale }) => {
      localStorage.setItem(
        'heroui-editor-theme',
        JSON.stringify({ preset, mode })
      );
      localStorage.setItem('heroui-editor-locale', locale);
    },
    { preset, mode, locale: item.locale }
  );
  await page.goto(`${baseUrl}${item.prefix}/playground`, {
    waitUntil: 'domcontentloaded',
  });
  await waitForPlayground(page);
  const current = await readMatrixState(page);
  const label = `${item.locale} ${size.name} ${mode} ${preset}`;
  assert(current.lang === item.lang, `${label} lang ${current.lang}`);
  assert(current.preset === preset, `${label} preset ${current.preset}`);
  assert(current.mode === mode, `${label} mode ${current.mode}`);
  assert(current.resolved === mode, `${label} resolved ${current.resolved}`);
  if (size.width >= 1024) {
    assert(current.panelVisible, `${label} panel visible`);
    assert(!current.mobileButtonVisible, `${label} mobile button hidden`);
  } else {
    assert(!current.panelVisible, `${label} panel hidden`);
    assert(current.mobileButtonVisible, `${label} mobile button visible`);
  }
  await assertNoOverflow(page, label);
  report.matrix.push({ label, ...current, overflow: false });
  if (shouldCapture(item, size, mode, preset)) {
    const name = `matrix-${item.locale}-${size.name}-${mode}-${preset}`;
    await shot(page, name);
    report.screenshots.push(`${name}.jpg`);
  }
}

async function verifyMatrix(browser, report) {
  const context = await browser.newContext({
    viewport: { width: 1296, height: 900 },
  });
  const page = await context.newPage();
  const errors = trackErrors(page);
  await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
  for (const item of LOCALES) {
    for (const size of SIZES) {
      await page.setViewportSize({ width: size.width, height: size.height });
      for (const mode of MODES) {
        for (const preset of PRESETS) {
          await runMatrixCase(page, item, size, mode, preset, report);
        }
      }
    }
  }
  assert(errors.length === 0, 'matrix console errors: ' + errors.join(' ; '));
  report.checks.push(
    `${report.matrix.length} locale/viewport/theme combinations load without overflow or console errors`
  );
  await context.close();
}

async function verifyDeepLinksAndEntries(browser, report) {
  const context = await browser.newContext({
    viewport: { width: 1296, height: 900 },
  });
  const page = await context.newPage();
  const errors = trackErrors(page);
  await page.goto(`${baseUrl}/playground?preset=comments`, {
    waitUntil: 'domcontentloaded',
  });
  await waitForPlayground(page);
  assert((await readConfig(page)).comments === true, 'comments deep link');
  assert(
    (await page.getByRole('complementary', { name: 'Comments' }).count()) === 1,
    'comments deep link panel'
  );
  await page.goto(
    `${baseUrl}/zh-CN/playground?preset=writing&enable=suggestionsPanel`,
    { waitUntil: 'domcontentloaded' }
  );
  await waitForPlayground(page);
  assert(
    (await page.locator('header.playground-header p').innerText()).includes(
      '实时文档'
    ),
    'zh playground copy'
  );
  assert(
    (await page.locator('[data-suggestion-panel]').count()) === 1,
    'zh capability deep link'
  );
  for (const [route, expected] of [
    ['/docs/introduction', '/playground?preset=full'],
    ['/zh-CN/docs/editor', '/zh-CN/playground?preset=full'],
    ['/examples', '/playground?preset=writing'],
    ['/blocks', '/playground?preset=writing'],
  ]) {
    await page.goto(baseUrl + route, { waitUntil: 'domcontentloaded' });
    await page.locator('h1').first().waitFor();
    const link = page.locator(`main a[href="${expected}"]`).first();
    await link.waitFor({ timeout: 8000 });
    assert((await link.count()) >= 1, `${route} links to ${expected}`);
  }
  await page.goto(`${baseUrl}/docs/content-state`, {
    waitUntil: 'domcontentloaded',
  });
  await page.locator('h1').first().waitFor();
  assert(
    new URL(page.url()).pathname === '/docs/content-state',
    'content-state kept'
  );
  await page.goto(`${baseUrl}/playground`, { waitUntil: 'domcontentloaded' });
  await waitForPlayground(page);
  assert(
    new URL(page.url()).pathname === '/playground',
    'playground no longer redirects'
  );
  const markdown = await page.request.get(`${baseUrl}/playground.md`);
  assert(markdown.ok(), 'playground markdown 200');
  assert(
    (markdown.headers()['content-type'] ?? '').includes('text/markdown'),
    'playground markdown content type'
  );
  assert(
    errors.length === 0,
    'deep link console errors: ' + errors.join(' ; ')
  );
  report.checks.push(
    'deep links, docs/examples/templates entries and legacy routes verified'
  );
  await context.close();
}

async function assertMobileLayoutFits(page, label) {
  const layout = await page.evaluate(() => {
    const box = (selector) => {
      const element = document.querySelector(selector);
      if (!element) return null;
      const rect = element.getBoundingClientRect();
      return {
        left: rect.left,
        right: rect.right,
        width: rect.width,
        height: rect.height,
      };
    };
    const trigger = document.querySelector('.playground-mobile-only');
    const rect = trigger?.getBoundingClientRect();
    const hit = rect
      ? document.elementFromPoint(
          rect.left + rect.width / 2,
          rect.top + rect.height / 2
        )
      : null;
    return {
      preset: box('.playground-presets'),
      editor: box('.playground-editor'),
      trigger: box('.playground-mobile-only'),
      triggerClickable: Boolean(
        trigger && hit && (trigger === hit || trigger.contains(hit))
      ),
      viewport: window.innerWidth,
    };
  });
  for (const key of ['preset', 'editor', 'trigger']) {
    const rect = layout[key];
    assert(
      rect &&
        rect.width > 0 &&
        rect.height > 0 &&
        rect.left >= -1 &&
        rect.right <= layout.viewport + 1,
      `${key} fits viewport at ${label}`
    );
  }
  assert(
    layout.triggerClickable,
    `Configure editor entry reachable at ${label}`
  );
}

async function verifyDrawerOpen(page, item, width, report) {
  const label = item.locale === 'en' ? 'Configure editor' : '配置编辑器';
  const trigger = page.getByRole('button', { name: label });
  await trigger.focus();
  await trigger.click();
  const dialog = page.getByRole('dialog');
  await dialog.waitFor();
  await assertDrawerStable(page);
  assert(
    await dialog.getByRole('switch').first().isVisible(),
    'drawer settings visible'
  );
  await assertNoOverflow(page, `drawer ${item.locale} ${width}`);
  const name = `mobile-drawer-${item.locale}-${width}`;
  await shot(page, name);
  report.screenshots.push(`${name}.jpg`);
  await page.mouse.wheel(0, 500);
  await page.waitForTimeout(100);
  assert(
    (await page.evaluate(() => window.scrollY)) === 0,
    'background does not scroll while drawer is open'
  );
  for (let index = 0; index < 6; index += 1) {
    await page.keyboard.press('Tab');
    assert(
      await page.evaluate(() => {
        const openDialog = document.querySelector('[role="dialog"]');
        return Boolean(
          openDialog &&
            document.activeElement &&
            openDialog.contains(document.activeElement)
        );
      }),
      'Tab keeps focus inside the drawer'
    );
  }
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  assert(
    await trigger.evaluate((element) => element === document.activeElement),
    'closing the drawer restores focus to the trigger'
  );
  assert(
    (await page.evaluate(
      () => getComputedStyle(document.documentElement).overflow
    )) !== 'hidden',
    'background scroll lock is released after close'
  );
  assert(
    await page.locator('.playground-editor [role="textbox"]').isVisible(),
    'editor remains after drawer'
  );
}

async function verifyMobileDrawer(browser, report) {
  for (const item of LOCALES) {
    for (const width of [390, 360]) {
      const context = await browser.newContext({
        viewport: { width, height: 844 },
        permissions: ['clipboard-read', 'clipboard-write'],
      });
      const page = await context.newPage();
      const errors = trackErrors(page);
      await page.goto(`${baseUrl}${item.prefix}/playground`, {
        waitUntil: 'domcontentloaded',
      });
      await waitForPlayground(page);
      await assertMobileLayoutFits(page, `${item.locale} ${width}`);
      await verifyDrawerOpen(page, item, width, report);
      assert(
        errors.length === 0,
        `drawer console errors: ${errors.join(' ; ')}`
      );
      await context.close();
    }
  }
  report.checks.push(
    'mobile drawer settles to opaque/backdrop-covered state, locks background scroll, traps Tab focus, restores trigger focus on Escape and fits at 390/360 in both locales'
  );
}

const browser = await launchBrowser();
const report = { checks: [], matrix: [], screenshots: [], consoleErrors: [] };
try {
  await mkdir(artifactDir, { recursive: true });
  await verifyMatrix(browser, report);
  await verifyEditorAndSettings(browser, report);
  await verifyDeepLinksAndEntries(browser, report);
  await verifyMobileDrawer(browser, report);
  await writeFile(
    `${artifactDir}/verification.json`,
    JSON.stringify(report, null, 2)
  );
  process.stdout.write(JSON.stringify(report) + '\n');
} finally {
  await browser.close();
}
