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

async function waitForDrawerSettled(page) {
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

async function verifyMobileDrawer(page, origin) {
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto(`${origin}/examples`, { waitUntil: 'domcontentloaded' });
  await page.locator('h1').waitFor();
  await page
    .locator('header.site-header button[aria-label="Open site menu"]')
    .click();
  await page.getByRole('dialog').waitFor();
  await waitForDrawerSettled(page);
  const drawer = page.getByRole('dialog').locator('nav a');
  const drawerLabels = await drawer.allInnerTexts();
  assert(
    drawerLabels.includes('Templates') && !drawerLabels.includes('Blocks'),
    'mobile site drawer uses Templates'
  );
  assert(
    (await page
      .getByRole('dialog')
      .locator('nav a[href$="/blocks"]')
      .count()) === 1,
    'mobile drawer has one Templates destination'
  );
  await noOverflow(page);
  await page.keyboard.press('Escape');
}

async function verifyDesktopHeader(page) {
  const header = page.locator('header.site-header nav a');
  assert(
    JSON.stringify(await header.allInnerTexts()) ===
      JSON.stringify(['Docs', 'Examples', 'Playground', 'Templates']),
    'desktop header keeps four primary links and uses Templates instead of Blocks'
  );
  assert(
    (await page
      .locator('header.site-header nav a[href$="/pricing"]')
      .count()) === 0,
    'Pricing is folded into the desktop More menu'
  );
  await page
    .locator('header.site-header button[aria-label="More links"]')
    .click();
  const more = page.locator('.header-more-popover');
  await more.waitFor();
  const moreItems = await more.getByRole('menuitem').allInnerTexts();
  for (const label of [
    'Pricing',
    'AI tools',
    'GitHub',
    'English',
    '简体中文',
  ]) {
    assert(
      moreItems.some((item) => item.includes(label)),
      `More menu includes ${label}`
    );
  }
  assert(
    (await more
      .locator('a[href*="github.com/tszones/heroui-editor"]')
      .count()) === 0,
    'GitHub lives in the More menu action rather than a separate header control'
  );
  await page.keyboard.press('Escape');
  await more.waitFor({ state: 'hidden' });
}

export async function verifySiteChrome(browser, origin, results) {
  const page = await browser.newPage({
    viewport: { width: 1296, height: 900 },
  });
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.goto(`${origin}/examples`, { waitUntil: 'domcontentloaded' });
  await page.locator('h1').waitFor();
  await verifyDesktopHeader(page);
  const templateHref = await page
    .locator('header.site-header nav a', { hasText: 'Templates' })
    .getAttribute('href');
  assert(templateHref === '/blocks', 'header Templates points at /blocks');
  const footerLinks = page.locator('footer.site-footer nav a');
  const footerLabels = await footerLinks.allInnerTexts();
  assert(
    footerLabels.includes('Examples') &&
      footerLabels.includes('Playground') &&
      footerLabels.includes('Templates'),
    'footer exposes Examples and Templates'
  );
  const related = await page
    .locator('.examples-page nav a')
    .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('href')));
  assert(
    JSON.stringify(related) ===
      JSON.stringify([
        '/docs/introduction',
        '/docs/blocks',
        '/playground?preset=writing',
        '/blocks',
      ]),
    'Examples links back to docs, guides and templates'
  );
  await page.goto(`${origin}/zh-CN/examples`, {
    waitUntil: 'domcontentloaded',
  });
  await page.locator('h1').waitFor();
  assert(
    (await page
      .locator('header.site-header nav a[href$="/blocks"]')
      .innerText()) === '模板',
    'Chinese header uses 模板'
  );
  assert(
    (await page
      .locator('footer.site-footer nav a[href$="/blocks"]')
      .innerText()) === '模板',
    'Chinese footer uses 模板'
  );
  await verifyMobileDrawer(page, origin);
  await verifyHeaderThemeTrigger(browser, origin, results);
  assert(errors.length === 0, 'site chrome errors: ' + errors.join('; '));
  results.push({ test: 'site-chrome', footerLabels });
  await page.close();
}
