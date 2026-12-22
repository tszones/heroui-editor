import { assert, trackErrors } from './support.mjs';

export const DESIGN_PRESETS = [
  'default',
  'sky',
  'lavender',
  'mint',
  'netflix',
  'uber',
  'spotify',
  'coinbase',
  'airbnb',
  'discord',
  'rabbit',
];

async function verifyPopoverContents(page, popover) {
  assert(
    (await popover.locator('.theme-preset-grid').getByRole('radio').count()) ===
      11,
    'eleven official palettes'
  );
  assert(
    (await popover.getByRole('switch').count()) === 1,
    'real palette saturation switch'
  );
  assert(
    (await popover.locator('.theme-mode-row').getByRole('radio').count()) === 3,
    'appearance modes live inside the theme popup'
  );
  assert(
    (await popover.locator('.theme-vibrant small').count()) === 0,
    'theme popup has no explanatory subcopy'
  );
  await verifyPaletteKeyboard(page, popover);
  for (const preset of DESIGN_PRESETS) {
    await popover
      .locator(`.theme-swatch-option:has(input[value="${preset}"])`)
      .click();
    await page.waitForFunction(
      (id) => document.documentElement.dataset.themePreset === id,
      preset
    );
  }
  await popover.getByRole('switch').check();
  const accentValue = () =>
    page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue(
        '--accent-soft-foreground'
      )
    );
  const vibrant = await accentValue();
  await popover.getByRole('switch').uncheck();
  assert(
    vibrant !== (await accentValue()),
    'Vibrant changes real semantic colors'
  );
  await popover.getByRole('switch').check();
  const editLink = popover.locator('.theme-guide-link');
  assert(
    (await editLink.getAttribute('href')) === '/themes',
    'Edit theme links to the in-site Design System editor'
  );
  assert(
    (await editLink.getAttribute('target')) === null &&
      (await editLink.allInnerTexts()).join(' ').trim() === 'Edit theme',
    'Edit theme stays an in-site labeled link without a new tab'
  );
}

export async function verifyThemeSwitcherFlow(browser, baseUrl) {
  const context = await browser.newContext({
    viewport: { width: 1296, height: 900 },
  });
  const page = await context.newPage();
  const errors = trackErrors(page);
  await page.goto(baseUrl + '/docs/introduction');
  const trigger = page.locator('.docs-controls .theme-trigger');
  await trigger.click();
  const popover = page.locator('.theme-popover');
  await verifyPopoverContents(page, popover);
  await page.keyboard.press('Escape');
  await popover.waitFor({ state: 'hidden' });
  assert(
    await trigger.evaluate((e) => e === document.activeElement),
    'Escape restores palette trigger focus'
  );
  await page.reload();
  await trigger.waitFor();
  assert(
    await page.evaluate(
      () =>
        document.documentElement.dataset.themePreset === 'rabbit' &&
        document.documentElement.dataset.vibrantPalette === 'true'
    ),
    'palette and saturation survive first paint and hydration'
  );
  await verifyModes(page);
  await verifyLegacy(page);
  assert(errors.length === 0, 'theme console errors: ' + errors.join('; '));
  await context.close();
}

async function verifyPaletteKeyboard(page, popover) {
  await popover.getByRole('radio', { name: 'Default', exact: true }).focus();
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(
    () => document.documentElement.dataset.themePreset === 'sky'
  );
  await page.keyboard.press('ArrowLeft');
  await page.waitForFunction(
    () => document.documentElement.dataset.themePreset === 'default'
  );
  const toggle = popover.getByRole('switch');
  await toggle.focus();
  await page.keyboard.press('Space');
  await page.waitForFunction(
    () => document.documentElement.dataset.vibrantPalette === 'true'
  );
  await page.keyboard.press('Space');
  await page.waitForFunction(
    () => document.documentElement.dataset.vibrantPalette === 'false'
  );
}

async function verifyModes(page) {
  await page.evaluate(() => {
    localStorage.setItem(
      'heroui-editor-theme',
      JSON.stringify({ preset: 'default', mode: 'system' })
    );
  });
  await page.reload();
  const trigger = page.locator('.docs-controls .theme-trigger');
  await trigger.click();
  const popover = page.locator('.theme-popover');
  for (const expected of ['dark', 'light', 'system']) {
    await popover
      .locator(`.theme-mode-option:has(input[value="${expected}"])`)
      .click();
    await page.waitForFunction(
      (value) => document.documentElement.dataset.themeMode === value,
      expected
    );
  }
  for (const scheme of ['dark', 'light']) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.waitForFunction(
      (value) => document.documentElement.dataset.themeResolved === value,
      scheme
    );
  }
  await popover.locator('.theme-mode-option:has(input[value="dark"])').click();
  await page.waitForFunction(
    () => document.documentElement.dataset.themeMode === 'dark'
  );
  await page.keyboard.press('Escape');
  await popover.waitFor({ state: 'hidden' });
}

async function verifyLegacy(page) {
  for (const preset of ['default', 'glass', 'brutalism', 'mouve']) {
    for (const mode of ['light', 'dark']) {
      await page.evaluate(
        (value) =>
          localStorage.setItem('heroui-editor-theme', JSON.stringify(value)),
        { preset, mode }
      );
      await page.reload();
      await page.locator('.docs-controls .theme-trigger').waitFor();
      assert(
        await page.evaluate(
          ({ preset, mode }) => {
            const root = document.documentElement;
            return (
              root.dataset.themePreset === preset &&
              root.dataset.themeMode === mode &&
              root.classList.contains(mode) &&
              getComputedStyle(root).getPropertyValue('--accent').trim() !== ''
            );
          },
          { preset, mode }
        ),
        `legacy ${preset}/${mode} first paint remains valid`
      );
    }
  }
}
