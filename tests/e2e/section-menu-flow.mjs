import { assert, MODES, PRESETS, trackErrors } from './support.mjs';

function collectGeometry(page, scope) {
  return page.evaluate((scope) => {
    const rect = (element) => {
      const box = element.getBoundingClientRect();
      return {
        x: box.x,
        y: box.y,
        right: box.right,
        bottom: box.bottom,
        width: box.width,
      };
    };
    const triggerNode = document.querySelector(
      `${scope} [data-slot="select-trigger"]`
    );
    const menuNode = document.querySelector('[data-slot="select-popover"]');
    const options = [...menuNode.querySelectorAll('[role="option"]')];
    return {
      trigger: rect(triggerNode),
      triggerClass: triggerNode.className,
      menu: rect(menuNode),
      menuClass: menuNode.className,
      optionRects: options.map(rect),
      optionClasses: options.map((option) => option.className),
      overflow: document.documentElement.scrollWidth - innerWidth,
      viewport: innerWidth,
      legacyMenuCount: document.querySelectorAll('.docs-section-menu').length,
    };
  }, scope);
}

function assertGeometry(geometry, label) {
  assert(
    geometry.triggerClass.includes('select__trigger'),
    `${label}: trigger uses HeroUI Select styles`
  );
  assert(
    geometry.menuClass.includes('select__popover') &&
      geometry.legacyMenuCount === 0,
    `${label}: popover uses native HeroUI Select styles`
  );
  assert(
    geometry.trigger.width >= 150 &&
      geometry.trigger.x >= 0 &&
      geometry.trigger.right <= geometry.viewport + 1,
    `${label}: trigger fits the sidebar/drawer`
  );
  assert(
    geometry.menu.x >= 0 &&
      geometry.menu.right <= geometry.viewport + 1 &&
      geometry.menu.bottom <= 900,
    `${label}: menu stays inside the viewport`
  );
  assert(
    geometry.optionRects.length === 2 &&
      geometry.optionRects.every(
        (box) =>
          box.x >= geometry.menu.x - 1 &&
          box.right <= geometry.menu.right + 1 &&
          box.y >= geometry.menu.y - 1 &&
          box.bottom <= geometry.menu.bottom + 1
      ) &&
      geometry.optionClasses.every((className) =>
        className.includes('list-box-item')
      ),
    `${label}: options use native HeroUI ListBox item styles`
  );
  assert(geometry.overflow <= 1, `${label}: no horizontal overflow`);
}

async function assertSelection(popover, label) {
  const options = popover.locator('[role="option"]');
  assert(
    (await options.count()) === 2 &&
      (await options.nth(0).getAttribute('aria-selected')) === 'true' &&
      (await options.nth(1).getAttribute('aria-selected')) === 'false',
    `${label}: current section is selected`
  );
  assert(
    (await options
      .nth(0)
      .locator('[data-slot="list-box-item-indicator"]')
      .getAttribute('data-visible')) === 'true' &&
      (await options
        .nth(1)
        .locator('[data-slot="list-box-item-indicator"]')
        .getAttribute('data-visible')) === null,
    `${label}: HeroUI item indicator marks selection`
  );
}

async function measureMenu(page, scope, label) {
  const trigger = page.locator(`${scope} [data-slot="select-trigger"]`);
  await trigger.click();
  const popover = page.locator('[data-slot="select-popover"]');
  await popover.waitFor();
  await page.waitForTimeout(250);
  const geometry = await collectGeometry(page, scope);
  assertGeometry(geometry, label);
  await assertSelection(popover, label);
  await page.keyboard.press('Escape');
  await popover.waitFor({ state: 'hidden' });
}

async function verifyCase(
  browser,
  baseUrl,
  { preset, mode, locale, mobile, width = 1296 }
) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  const errors = trackErrors(page);
  await page.addInitScript(
    ({ preset, mode, locale }) => {
      localStorage.setItem(
        'heroui-editor-theme',
        JSON.stringify({ preset, mode })
      );
      localStorage.setItem('heroui-editor-locale', locale);
    },
    { preset, mode, locale }
  );
  const base = locale === 'en' ? '' : '/zh-CN';
  await page.goto(`${baseUrl}${base}/docs/installation`, {
    waitUntil: 'domcontentloaded',
  });
  await page.locator('.docs-body-loading').waitFor({ state: 'detached' });
  const label = `${preset}/${mode}/${locale}/${mobile ? `m${width}` : 'desktop'}`;
  if (mobile) {
    await page.locator('.docs-mobile-bar button').last().click();
    await page.getByRole('dialog').waitFor();
    await page.waitForTimeout(250);
    await measureMenu(page, '.docs-drawer', label);
  } else {
    await measureMenu(page, '.docs-sidebar', label);
  }
  assert(errors.length === 0, `${label}: console errors ${errors.join('; ')}`);
  await page.close();
}

export async function verifySectionMenuFlow(browser, baseUrl) {
  for (const preset of PRESETS) {
    for (const mode of MODES) {
      for (const locale of ['en', 'zh-CN']) {
        await verifyCase(browser, baseUrl, {
          preset,
          mode,
          locale,
          mobile: false,
        });
      }
    }
  }
  for (const preset of ['default', 'glass']) {
    for (const locale of ['en', 'zh-CN']) {
      for (const width of [390, 360]) {
        await verifyCase(browser, baseUrl, {
          preset,
          mode: 'light',
          locale,
          mobile: true,
          width,
        });
      }
    }
  }
}
