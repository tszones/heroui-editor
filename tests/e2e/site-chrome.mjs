import { verifyHeaderIconStates } from './header-icon-states.mjs';
import { verifyHeaderThemeTrigger } from './header-theme-trigger.mjs';
import { assert } from './support.mjs';

async function noOverflow(page) {
  const result = await page.evaluate(() => ({
    doc: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
    viewport: window.innerWidth,
  }));
  assert(
    result.doc <= result.viewport + 1 && result.body <= result.viewport + 1,
    `site drawer overflow: ${JSON.stringify(result)}`
  );
}

export async function waitForDrawerSettled(page) {
  await page.waitForFunction(() => {
    const backdrop = document.querySelector('.docs-drawer-backdrop');
    const content = backdrop?.querySelector('.drawer__content');
    return Boolean(
      backdrop &&
        content &&
        content.getAttribute('data-entering') !== 'true' &&
        getComputedStyle(content).animationName === 'none' &&
        Number(getComputedStyle(backdrop).opacity) === 1
    );
  });
}

function assertPrimaryLinks(labels, locale) {
  const expected =
    locale === 'en'
      ? ['Docs', 'Components', 'Templates', 'Playground', 'Pro', 'Pricing']
      : ['文档', '组件', '模板', 'Playground', 'Pro', '定价'];
  assert(
    JSON.stringify(labels) === JSON.stringify(expected),
    `${locale} header navigation lists the main pages: ${labels}`
  );
}

export async function verifyHeaderLinks(scope) {
  const github = scope.locator('.header-github');
  assert(await github.isVisible(), 'GitHub icon is visible');
  assert(
    (await github.getAttribute('href')) ===
      'https://github.com/tszones/heroui-editor',
    'GitHub links to the public repository'
  );
  assert(
    (await github.getAttribute('target')) === '_blank',
    'GitHub opens a new tab'
  );
  assert(
    (await github.getAttribute('rel')) === 'noopener noreferrer',
    'GitHub isolates the external tab'
  );
  const language = scope.locator('.header-language-trigger');
  assert(await language.isVisible(), 'Language icon is visible');
  assert(
    (await language.innerText()) === '',
    'Language trigger contains no language text'
  );
  assert(
    (await language.locator('svg[aria-hidden="true"]').count()) === 1,
    'Language trigger is one icon'
  );
  assert(
    Boolean(await language.getAttribute('aria-label')),
    'Language trigger has an accessible name'
  );
}

export async function openLanguageMenu(page, scope) {
  const trigger = scope.locator('.header-language-trigger');
  const box = await trigger.boundingBox();
  assert(box && box.width > 0 && box.height > 0, 'Language trigger is visible');
  // Playwright's automatic scroll-into-view moves sticky headers; click where a user does.
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await page.locator('.header-language-popover').waitFor();
  await page.waitForFunction(() => {
    const popover = document.querySelector('.header-language-popover');
    return (
      popover &&
      !popover.hasAttribute('data-entering') &&
      popover.contains(document.activeElement)
    );
  });
  return trigger;
}

export async function verifyLanguageMenu(page, scope, locale) {
  const scrollY = await page.evaluate(() => window.scrollY);
  const trigger = await openLanguageMenu(page, scope);
  const menu = page.locator('.header-language-popover');
  await menu.waitFor();
  assert(
    (await trigger.getAttribute('aria-expanded')) === 'true',
    'Language trigger exposes its open state'
  );
  assert(
    Math.abs((await page.evaluate(() => window.scrollY)) - scrollY) <= 1,
    'Opening language keeps the page scroll position'
  );
  assert(
    JSON.stringify(await menu.getByRole('menuitemradio').allInnerTexts()) ===
      JSON.stringify(['English', '简体中文']),
    'Language menu shows only the two native language names'
  );
  const selected = menu.getByRole('menuitemradio', {
    name: locale === 'en' ? 'English' : '简体中文',
    exact: true,
  });
  assert(
    (await selected.getAttribute('aria-checked')) === 'true',
    'Current locale is selected'
  );
  assert(
    await selected.locator('.header-language-check').isVisible(),
    'Current locale checkmark is visible'
  );
  await page.keyboard.press('Escape');
  await menu.waitFor({ state: 'hidden' });
  await page.waitForFunction(() =>
    document.activeElement?.matches('.header-language-trigger')
  );
  assert(
    (await trigger.getAttribute('aria-expanded')) === 'false',
    'Language trigger exposes its closed state'
  );
  assert(
    Math.abs((await page.evaluate(() => window.scrollY)) - scrollY) <= 1,
    'Closing language keeps the page scroll position'
  );
}

async function verifyMobileDrawer(page, origin, locale) {
  await page.setViewportSize({ width: 390, height: 900 });
  const prefix = locale === 'en' ? '' : '/zh-CN';
  await page.goto(`${origin}${prefix}/pricing`, {
    waitUntil: 'domcontentloaded',
  });
  await page.locator('h1').waitFor();
  await page.locator('.site-menu-trigger').click();
  const dialog = page.getByRole('dialog');
  await dialog.waitFor();
  await waitForDrawerSettled(page);
  assertPrimaryLinks(await dialog.locator('nav a').allInnerTexts(), locale);
  assert(
    (await dialog
      .locator('nav a[href$="/pricing"]')
      .getAttribute('aria-current')) === 'page',
    'Mobile Pricing has the active state'
  );
  await verifyHeaderLinks(dialog);
  await verifyLanguageMenu(page, dialog, locale);
  await noOverflow(page);
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
}

async function verifyDesktopHeader(page, locale) {
  const header = page.locator('header.site-header');
  assertPrimaryLinks(await header.locator('nav a').allInnerTexts(), locale);
  const pricing = header.locator('nav a[href$="/pricing"]');
  assert(
    await pricing.isVisible(),
    'Pricing is a visible primary navigation link'
  );
  assert(
    (await pricing.getAttribute('aria-current')) === 'page',
    'Pricing has the active state'
  );
  assert(
    (await header.locator('.header-more-trigger').count()) === 0,
    'Header has no More button'
  );
  assert(
    (await header
      .locator(
        'a[href$="/examples"], a[href$="/blocks"], a[href$="/docs/ai-tools"]'
      )
      .count()) === 0,
    'Header has no Examples, Layouts or AI tools entry'
  );
  await verifyHeaderLinks(header);
  await verifyLanguageMenu(page, header, locale);
  await verifyHeaderIconStates(page, header);
}

export async function verifySiteChrome(browser, origin, results) {
  const page = await browser.newPage({
    viewport: { width: 1296, height: 900 },
  });
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  for (const locale of ['en', 'zh-CN']) {
    await page.setViewportSize({ width: 1296, height: 900 });
    await page.goto(`${origin}${locale === 'en' ? '' : '/zh-CN'}/pricing`, {
      waitUntil: 'domcontentloaded',
    });
    await page.locator('h1').waitFor();
    await verifyDesktopHeader(page, locale);
    const footerLabels = await page
      .locator('footer.site-footer nav a')
      .allInnerTexts();
    for (const label of locale === 'en'
      ? ['Examples', 'Templates', 'AI tools']
      : ['示例', '模板', 'AI 工具']) {
      assert(footerLabels.includes(label), `Footer keeps ${label}`);
    }
    await verifyMobileDrawer(page, origin, locale);
    results.push({ test: 'site-chrome', locale, footerLabels });
  }
  await verifyHeaderThemeTrigger(browser, origin, results);
  assert(errors.length === 0, 'site chrome errors: ' + errors.join('; '));
  await page.close();
}
