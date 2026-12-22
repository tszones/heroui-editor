import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assert, launchBrowser, trackErrors } from './support.mjs';

const baseUrl =
  process.env.EXAMPLES_NAVIGATION_URL ??
  process.env.BASE_URL ??
  'http://127.0.0.1:5273';
const outputDir = fileURLToPath(
  new URL('../../artifacts/examples-navigation/after/', import.meta.url)
);
mkdirSync(outputDir, { recursive: true });
const screenshots = [];
const checks = [];

async function openPage(
  browser,
  { preset, mode, locale, width, height = 900 }
) {
  const context = await browser.newContext({ viewport: { width, height } });
  await context.addInitScript(
    ({ preset, mode, locale }) => {
      localStorage.setItem(
        'heroui-editor-theme',
        JSON.stringify({ preset, mode })
      );
      localStorage.setItem('heroui-editor-locale', locale);
    },
    { preset, mode, locale }
  );
  const page = await context.newPage();
  const errors = trackErrors(page);
  return { context, page, errors };
}

async function captureMenu(browser, options) {
  const { preset, mode, locale, width } = options;
  const { context, page, errors } = await openPage(browser, options);
  const prefix = locale === 'zh-CN' ? '/zh-CN' : '';
  await page.goto(
    `${baseUrl}${prefix}/docs/introduction?design-system=${preset}&scheme=${mode}`,
    { waitUntil: 'domcontentloaded' }
  );
  await page.locator('.docs-prose h2[id]').first().waitFor();
  if (width < 768) {
    await page.locator('.docs-mobile-bar button').last().click();
    await page.getByRole('dialog').waitFor();
    await page.waitForTimeout(250);
    await page.locator('.docs-drawer [data-slot="select-trigger"]').click();
  } else {
    await page.locator('.docs-sidebar [data-slot="select-trigger"]').click();
  }
  const popover = page.locator('[data-slot="select-popover"]');
  await popover.waitFor();
  await page.waitForTimeout(250);
  const name = `menu-${locale}-${preset}-${mode}-${width}.png`;
  await page.screenshot({
    path: join(outputDir, name),
    animations: 'disabled',
  });
  screenshots.push(name);
  assert(errors.length === 0, `${name} console errors: ${errors.join('; ')}`);
  checks.push(name);
  await context.close();
}

async function captureExample(browser, options, position, slug, title) {
  const { preset, mode, locale, width } = options;
  const { context, page, errors } = await openPage(browser, options);
  const prefix = locale === 'zh-CN' ? '/zh-CN' : '';
  await page.goto(
    `${baseUrl}${prefix}/examples/${slug}?design-system=${preset}&scheme=${mode}`,
    { waitUntil: 'domcontentloaded' }
  );
  await page.locator('.docs-example-card').waitFor();
  assert(
    (await page.locator('.docs-article > section h1').innerText()) === title,
    `${locale} ${slug} heading`
  );
  const pager = page.locator('.docs-article > nav[data-pager="examples"]');
  await pager.scrollIntoViewIfNeeded();
  await page.waitForTimeout(200);
  const name = `example-${position}-${locale}-${preset}-${mode}-${width}.png`;
  await page.screenshot({
    path: join(outputDir, name),
    animations: 'disabled',
  });
  screenshots.push(name);
  assert(errors.length === 0, `${name} console errors: ${errors.join('; ')}`);
  checks.push(name);
  await context.close();
}

const browser = await launchBrowser();
try {
  const desktop = { width: 1296, height: 900 };
  const mobile = { width: 390, height: 900 };
  for (const locale of ['en', 'zh-CN']) {
    for (const mode of ['light', 'dark']) {
      await captureMenu(browser, {
        preset: 'default',
        mode,
        locale,
        ...desktop,
      });
      await captureMenu(browser, {
        preset: 'default',
        mode,
        locale,
        ...mobile,
      });
    }
  }
  for (const preset of ['glass', 'brutalism', 'mouve']) {
    await captureMenu(browser, {
      preset,
      mode: 'light',
      locale: 'en',
      ...desktop,
    });
    await captureMenu(browser, {
      preset,
      mode: 'dark',
      locale: 'zh-CN',
      ...desktop,
    });
    await captureMenu(browser, {
      preset,
      mode: 'light',
      locale: 'zh-CN',
      ...mobile,
    });
    await captureMenu(browser, {
      preset,
      mode: 'dark',
      locale: 'en',
      ...mobile,
    });
  }
  const positions = [
    { position: 'first', slug: 'basic-editor', title: ['Editor', '编辑器'] },
    { position: 'middle', slug: 'tables', title: ['Tables', '表格'] },
    {
      position: 'last',
      slug: 'custom-composition',
      title: ['Custom composition', '自定义组合'],
    },
  ];
  for (const locale of ['en', 'zh-CN']) {
    for (const mode of ['light', 'dark']) {
      for (const { position, slug, title } of positions) {
        const localizedTitle = locale === 'zh-CN' ? title[1] : title[0];
        await captureExample(
          browser,
          { preset: 'default', mode, locale, ...desktop },
          position,
          slug,
          localizedTitle
        );
        await captureExample(
          browser,
          { preset: 'default', mode, locale, ...mobile },
          position,
          slug,
          localizedTitle
        );
      }
    }
  }
  writeFileSync(
    join(outputDir, 'report.json'),
    JSON.stringify(
      {
        checkedAt: new Date().toISOString(),
        baseUrl,
        checks,
        screenshots,
      },
      null,
      2
    )
  );
  writeFileSync(
    join(outputDir, 'report.md'),
    [
      '# Examples navigation evidence',
      '',
      `Base URL: ${baseUrl}`,
      `Checks: ${checks.length}`,
      '',
      ...checks.map((name) => `- PASS — ${name}`),
      '',
    ].join('\n')
  );
  process.stdout.write(
    `Captured ${screenshots.length} examples-navigation screenshots in ${outputDir}\n`
  );
} finally {
  await browser.close();
}
