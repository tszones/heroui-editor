import { assert, MODES, PRESETS, trackErrors } from './support.mjs';

async function measureMenu(page, scope, label) {
  const trigger = page.locator(`${scope} .docs-section-trigger`);
  await trigger.click();
  const menu = page.locator('.docs-section-menu');
  await menu.waitFor();
  await page.waitForTimeout(250);
  const geometry = await page.evaluate((scope) => {
    const rect = (element) => {
      const box = element.getBoundingClientRect();
      return { x: box.x, y: box.y, right: box.right };
    };
    const triggerNode = document.querySelector(
      `${scope} .docs-section-trigger`
    );
    const menuNode = document.querySelector('.docs-section-menu');
    const item = menuNode.querySelector('[role="menuitemradio"]');
    return {
      trigger: rect(triggerNode),
      triggerKids: [...triggerNode.children].map(rect),
      menu: rect(menuNode),
      item: rect(item),
      itemKids: [...item.children].map(rect),
      overflow: document.documentElement.scrollWidth - innerWidth,
    };
  }, scope);
  const [triggerIcon, triggerLabel, triggerChevron] = geometry.triggerKids;
  const [itemIcon, itemLabel, itemCheck] = geometry.itemKids;
  assert(
    Math.abs(geometry.trigger.x - geometry.menu.x) <= 1 &&
      Math.abs(geometry.trigger.right - geometry.menu.right) <= 1,
    `${label}: menu matches trigger bounds`
  );
  assert(
    Math.abs(triggerIcon.x - itemIcon.x) <= 1 &&
      Math.abs(triggerLabel.x - itemLabel.x) <= 1 &&
      Math.abs(triggerChevron.right - itemCheck.right) <= 1,
    `${label}: menu columns align with trigger`
  );
  assert(
    Math.abs(
      triggerIcon.y - geometry.trigger.y - (itemIcon.y - geometry.item.y)
    ) <= 1,
    `${label}: menu icon centered like trigger`
  );
  assert(geometry.overflow <= 1, `${label}: no horizontal overflow`);
  await page.keyboard.press('Escape');
  await menu.waitFor({ state: 'hidden' });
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
