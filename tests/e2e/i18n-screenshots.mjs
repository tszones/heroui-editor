import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import {
  assert,
  launchBrowser,
  MODES,
  PRESETS,
  SIZES,
  trackErrors,
} from './support.mjs';

const localeCases = [
  { locale: 'en', prefix: '' },
  { locale: 'zh-CN', prefix: '/zh-CN' },
];

const shotPages = [
  { name: 'landing', path: '' },
  { name: 'docs-blocks', path: '/docs/blocks' },
  { name: 'examples', path: '/examples/basic-editor' },
  { name: 'pricing', path: '/pricing' },
  { name: 'templates', path: '/blocks' },
  { name: 'blocks-flashcards', path: '/blocks/flashcards' },
  { name: 'notfound', path: '/missing-page-404' },
];

async function setStoredTheme(page, baseUrl, preset, mode) {
  if (page.url() === 'about:blank')
    await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
  await page.evaluate(
    ({ preset, mode }) => {
      localStorage.setItem(
        'heroui-editor-theme',
        JSON.stringify({ preset, mode })
      );
    },
    { preset, mode }
  );
}

async function waitForPage(page, locator) {
  // The 404 page holds the title in both languages and hides one of them.
  const shown = page.locator(locator).filter({ visible: true });
  await shown.first().waitFor({ timeout: 15000 });
  await page.waitForTimeout(160);
}

async function assertNoOverflow(page, label) {
  const result = await page.evaluate(() => ({
    doc: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
    viewport: window.innerWidth,
  }));
  assert(
    result.doc <= result.viewport + 1 && result.body <= result.viewport + 1,
    `${label} horizontal overflow: ${JSON.stringify(result)}`
  );
}

async function visibleLanguageSwitcher(page) {
  return page.evaluate(() =>
    Array.from(document.querySelectorAll('button[aria-label]')).some(
      (button) => {
        const label = button.getAttribute('aria-label') ?? '';
        if (
          !/language|语言|site menu|站点菜单|documentation menu|文档菜单/i.test(
            label
          )
        )
          return false;
        const rect = button.getBoundingClientRect();
        return (
          rect.width > 0 &&
          rect.height > 0 &&
          rect.right <= window.innerWidth + 1
        );
      }
    )
  );
}

async function verifyMatrix(browser, baseUrl) {
  const context = await browser.newContext({
    viewport: { width: 1296, height: 900 },
  });
  const page = await context.newPage();
  const errors = trackErrors(page);
  try {
    for (const item of localeCases) {
      for (const preset of PRESETS) {
        for (const mode of MODES) {
          for (const size of SIZES) {
            await page.setViewportSize({
              width: size.width,
              height: size.height,
            });
            await setStoredTheme(page, baseUrl, preset, mode);
            for (const route of ['', '/docs/blocks', '/pricing']) {
              const path = `${item.prefix}${route}` || '/';
              await page.goto(baseUrl + path, {
                waitUntil: 'domcontentloaded',
              });
              await waitForPage(page, 'h1');
              const state = await page.evaluate(() => ({
                preset: document.documentElement.dataset.themePreset,
                mode: document.documentElement.dataset.themeMode,
                resolved: document.documentElement.dataset.themeResolved,
                lang: document.documentElement.lang,
              }));
              assert(
                state.preset === preset,
                `${path} theme preset ${state.preset}`
              );
              assert(state.mode === mode, `${path} theme mode ${state.mode}`);
              assert(
                state.resolved === mode,
                `${path} theme resolved ${state.resolved}`
              );
              assert(
                state.lang === item.locale,
                `${path} html lang ${state.lang}`
              );
              await assertNoOverflow(
                page,
                `${item.locale} ${route || '/'} ${preset} ${mode} ${size.name}`
              );
              const visible = await visibleLanguageSwitcher(page);
              assert(
                visible,
                `${item.locale} ${route || '/'} ${size.name} language switcher visible`
              );
            }
          }
        }
      }
    }
    assert(
      errors.length === 0,
      'i18n matrix console errors: ' + errors.join('; ')
    );
  } finally {
    await context.close();
  }
}

async function captureScreenshots(browser, baseUrl, outputDir) {
  mkdirSync(outputDir, { recursive: true });
  const context = await browser.newContext({
    viewport: { width: 1296, height: 900 },
  });
  const page = await context.newPage();
  const errors = trackErrors(page);
  try {
    for (const item of localeCases) {
      for (const mode of MODES) {
        for (const size of SIZES) {
          await page.setViewportSize({
            width: size.width,
            height: size.height,
          });
          await setStoredTheme(page, baseUrl, 'default', mode);
          for (const target of shotPages) {
            const path = `${item.prefix}${target.path}` || '/';
            await page.goto(baseUrl + path, { waitUntil: 'domcontentloaded' });
            const locator =
              target.name === 'docs-blocks' ||
              target.name === 'templates' ||
              target.name === 'blocks-flashcards'
                ? '.docs-article > section h1'
                : 'h1';
            await waitForPage(page, locator);
            await assertNoOverflow(
              page,
              `shot ${item.locale} ${target.name} ${mode} ${size.name}`
            );
            await page.screenshot({
              path: join(
                outputDir,
                `${target.name}-${item.locale}-${mode}-${size.name}.jpg`
              ),
              type: 'jpeg',
              quality: 78,
            });
          }
          // Search dialog screenshot on blocks docs.
          const docsPath = `${item.prefix}/docs/blocks` || '/docs/blocks';
          await page.goto(baseUrl + docsPath, {
            waitUntil: 'domcontentloaded',
          });
          await waitForPage(page, '.docs-article h1');
          const searchTrigger =
            item.locale === 'zh-CN' ? '搜索文档' : 'Search documentation';
          const selector =
            size.name === 'mobile'
              ? `.docs-mobile-bar button[aria-label="${searchTrigger}"]`
              : `.docs-controls button[aria-label="${searchTrigger}"]`;
          await page.locator(selector).click();
          const input = page.locator(`input[aria-label="${searchTrigger}"]`);
          await input.waitFor();
          await input.fill(item.locale === 'zh-CN' ? '表格' : 'mermaid');
          await page.waitForTimeout(220);
          await page.screenshot({
            path: join(
              outputDir,
              `search-${item.locale}-${mode}-${size.name}.jpg`
            ),
            type: 'jpeg',
            quality: 78,
          });
        }
      }
    }
    assert(
      errors.length === 0,
      'i18n screenshot console errors: ' + errors.join('; ')
    );
  } finally {
    await context.close();
  }
}

export async function captureI18nShots(baseUrl, outputDir) {
  const browser = await launchBrowser();
  try {
    await verifyMatrix(browser, baseUrl);
    await captureScreenshots(browser, baseUrl, outputDir);
  } finally {
    await browser.close();
  }
}
