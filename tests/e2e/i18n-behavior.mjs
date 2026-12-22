import { localeCases, waitForHeading } from './i18n-routes.mjs';
import { assert, trackErrors } from './support.mjs';

async function verifySearch(page, baseUrl) {
  const errors = trackErrors(page);
  for (const item of localeCases) {
    await page.goto(`${baseUrl}${item.prefix}/docs/blocks`, {
      waitUntil: 'domcontentloaded',
    });
    await waitForHeading(page, '.docs-article h1');
    const trigger =
      item.locale === 'zh-CN' ? '搜索文档' : 'Search documentation';
    await page
      .locator(`.docs-controls button[aria-label="${trigger}"]`)
      .click();
    const input = page.locator(`input[aria-label="${trigger}"]`);
    await input.waitFor();
    if (item.locale === 'zh-CN') {
      await input.fill('表格');
      await page.waitForTimeout(200);
      const results = await page.locator('.docs-search-result').allInnerTexts();
      assert(
        results.length > 0 && results[0].includes('块与格式'),
        'zh search finds 表格'
      );
      await input.fill('侧边面板');
      await page.waitForTimeout(200);
      const sheet = page.locator(
        '.docs-search-result[data-kind="templates"][href="/zh-CN/blocks/sheet-editor"]'
      );
      assert((await sheet.count()) === 1, 'zh search finds the sheet template');
      assert(
        (await sheet.innerText()).includes('侧边面板编辑器'),
        'zh sheet result uses the template title'
      );
      await input.fill('不存在xyz');
      await page.waitForTimeout(150);
      assert(
        (await page.locator('.docs-search-empty').innerText()).includes(
          '没有找到'
        ),
        'zh empty search copy'
      );
      await page.getByRole('button', { name: '关闭搜索' }).click();
    } else {
      await input.fill('mermaid');
      await page.waitForTimeout(200);
      const results = await page.locator('.docs-search-result').allInnerTexts();
      assert(
        results.length > 0 && results[0].includes('Mermaid'),
        'en search finds mermaid'
      );
      await input.fill('right-to-left');
      await page.waitForTimeout(200);
      const rtl = page.locator(
        '.docs-search-result[data-kind="examples"][href="/examples/right-to-left"]'
      );
      assert((await rtl.count()) === 1, 'en search finds right-to-left');
      assert(
        (await rtl.innerText()).includes('Right-to-left writing'),
        'right-to-left result uses the example title'
      );
      await input.fill('sheet');
      await page.waitForTimeout(200);
      const sheet = page.locator(
        '.docs-search-result[data-kind="templates"][href="/blocks/sheet-editor"]'
      );
      assert((await sheet.count()) === 1, 'en search finds the sheet template');
      await input.fill('no-such-feature-23851');
      await page.waitForTimeout(150);
      assert(
        (await page.locator('.docs-search-empty').innerText()).includes(
          'No pages found'
        ),
        'en empty search copy'
      );
      await page.getByRole('button', { name: 'Close search' }).click();
    }
    await page.waitForTimeout(120);
  }
  assert(errors.length === 0, 'search console errors: ' + errors.join('; '));
}

async function verifySwitchToChinese(page, baseUrl) {
  await page.goto(
    `${baseUrl}/examples/basic-editor?category=Blocks&q=table#top`,
    {
      waitUntil: 'domcontentloaded',
    }
  );
  await waitForHeading(page, '.docs-article > section h1');
  await page
    .locator('.docs-controls button[aria-label="Choose a language"]')
    .click();
  await page.getByRole('menuitemradio', { name: '简体中文' }).click();
  await page.waitForTimeout(500);
  const switched = new URL(page.url());
  assert(
    switched.pathname === '/zh-CN/examples/basic-editor',
    'switch keeps path'
  );
  assert(switched.search === '?category=Blocks&q=table', 'switch keeps query');
  assert(switched.hash === '#top', 'switch keeps hash');
  const lang = await page.locator('html').getAttribute('lang');
  assert(lang === 'zh-CN', 'switch updates html lang');
  const stored = await page.evaluate(() =>
    localStorage.getItem('heroui-editor-locale')
  );
  assert(stored === 'zh-CN', 'switch persists locale');
  const heading = await page.locator('h1').first().innerText();
  assert(heading === '编辑器', 'switch translates page');
}

async function verifyReloadAndPreference(page, baseUrl) {
  await page.reload({ waitUntil: 'domcontentloaded' });
  await waitForHeading(page, 'h1');
  assert(
    page
      .url()
      .includes('/zh-CN/examples/basic-editor?category=Blocks&q=table#top'),
    'reload keeps localized URL and hash'
  );
  const lang = await page.locator('html').getAttribute('lang');
  assert(lang === 'zh-CN', 'reload keeps lang');
  const heading = await page.locator('h1').first().innerText();
  assert(heading === '编辑器', 'reload keeps translation');
  await page.goto(`${baseUrl}/pricing`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(400);
  assert(
    new URL(page.url()).pathname === '/zh-CN/pricing',
    'stored preference redirects unprefixed URL'
  );
  const redirectLang = await page.locator('html').getAttribute('lang');
  assert(redirectLang === 'zh-CN', 'preference redirect lang');
}

async function verifySwitchBackToEnglish(page, baseUrl) {
  await page.goto(`${baseUrl}/zh-CN/docs/blocks?foo=1#tables`, {
    waitUntil: 'domcontentloaded',
  });
  await waitForHeading(page, '.docs-article h1');
  await page.locator('.docs-controls button[aria-label="选择语言"]').click();
  assert(
    (await page.locator('.header-language-title:visible').count()) === 0,
    'language menu shows options without explanatory title'
  );
  await page.getByRole('menuitemradio', { name: 'English' }).click();
  await page.waitForTimeout(400);
  const url = new URL(page.url());
  assert(
    url.pathname === '/docs/blocks' &&
      url.search === '?foo=1' &&
      url.hash === '#tables',
    'switch back preserves URL'
  );
  const lang = await page.locator('html').getAttribute('lang');
  assert(lang === 'en', 'switch back updates lang');
  const stored = await page.evaluate(() =>
    localStorage.getItem('heroui-editor-locale')
  );
  assert(stored === 'en', 'switch back persists');
}

async function verifyHistoryNavigation(page, baseUrl) {
  await page.goto(`${baseUrl}/zh-CN`, { waitUntil: 'domcontentloaded' });
  await waitForHeading(page, 'h1');
  await page
    .locator('header.site-header nav a', { hasText: '示例' })
    .first()
    .click();
  await page.waitForURL(
    (url) => url.pathname === '/zh-CN/examples/basic-editor'
  );
  assert(
    new URL(page.url()).pathname === '/zh-CN/examples/basic-editor',
    'zh nav to examples'
  );
  await page
    .locator('.docs-sidebar .docs-browse-links a[href$="/pricing"]')
    .click();
  await page.waitForURL((url) => url.pathname === '/zh-CN/pricing');
  assert(
    new URL(page.url()).pathname === '/zh-CN/pricing',
    'zh nav to pricing'
  );
  await page.goBack();
  await page.waitForTimeout(400);
  assert(
    new URL(page.url()).pathname === '/zh-CN/examples/basic-editor',
    'back returns to examples'
  );
  await page.goForward();
  await page.waitForTimeout(400);
  assert(
    new URL(page.url()).pathname === '/zh-CN/pricing',
    'forward returns to pricing'
  );
  const heading = await page.locator('h1').first().innerText();
  assert(heading === '免费，开源', 'forward renders zh pricing');
}

async function verifyLanguageSwitchAndHistory(page, baseUrl) {
  const errors = trackErrors(page);
  await verifySwitchToChinese(page, baseUrl);
  await verifyReloadAndPreference(page, baseUrl);
  await verifySwitchBackToEnglish(page, baseUrl);
  await verifyHistoryNavigation(page, baseUrl);
  assert(
    errors.length === 0,
    'language switch console errors: ' + errors.join('; ')
  );
}

export async function verifyI18nBehavior(browser, baseUrl) {
  const context = await browser.newContext({
    viewport: { width: 1296, height: 900 },
    locale: 'en-US',
  });
  const page = await context.newPage();
  try {
    await verifySearch(page, baseUrl);
    await verifyLanguageSwitchAndHistory(page, baseUrl);
  } finally {
    await context.close();
  }
}
