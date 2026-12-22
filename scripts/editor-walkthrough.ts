import { join } from 'node:path';
import type { Browser, Page } from 'playwright';

/** What a page says and shows while the main parts of the editor are used. */
export async function useEditor(browser: Browser, url: string, dark: boolean) {
  const page = await browser.newPage({ colorScheme: dark ? 'dark' : 'light' });
  page.setDefaultTimeout(15_000);
  const problems: string[] = [];
  page.on('console', (message) => {
    if (['error', 'warning'].includes(message.type()))
      problems.push(message.text());
  });
  page.on('pageerror', (error) => problems.push(error.message));
  try {
    await page.goto(url, { timeout: 90_000 });
    await page
      .locator('[contenteditable=true]')
      .first()
      .waitFor()
      .catch(() => {
        throw new Error('The editor did not appear. ' + problems.join('\n'));
      });
    await typeHeading(page);
    problems.push(...(await checkLook(page)));
    const shots = process.env.INSTALL_SHOTS;
    if (shots)
      await page.screenshot({
        path: join(shots, `${new URL(url).port}${dark ? '-dark' : ''}.png`),
      });
    await useSelectionToolbar(page);
    problems.push(...(await useMenus(page)));
    return problems;
  } finally {
    await page.close();
  }
}

/** The first visit to a dev server compiles the page and may reload it. */
export async function warmUp(browser: Browser, url: string) {
  const page = await browser.newPage();
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  try {
    await page.goto(url, { timeout: 180_000 });
    await surface(page)
      .waitFor({ timeout: 90_000 })
      .catch(() => {
        throw new Error('No editor in the dev server. ' + errors.join('\n'));
      });
    await page.waitForTimeout(3000);
  } finally {
    await page.close();
  }
}

const surface = (page: Page) => page.locator('[contenteditable=true]').first();

async function typeHeading(page: Page) {
  await surface(page).click();
  await page.keyboard.type('# Hello');
  await page.keyboard.press('Enter');
  await page.keyboard.type('world');
  await surface(page).locator('h1', { hasText: 'Hello' }).waitFor();
}

async function checkLook(page: Page) {
  const look = await surface(page).evaluate((root) => {
    const size = (tag: string) => {
      const line = root.querySelector(tag);
      return line ? Number.parseFloat(getComputedStyle(line).fontSize) : 0;
    };
    const style = getComputedStyle(document.documentElement);
    return {
      larger: size('h1') > size('p') * 1.4,
      height: root.getBoundingClientRect().height,
      styles: style.getPropertyValue('--heroui-editor-styles') !== '',
      // Red text in a saved document; early HeroUI v3 has no such variable.
      colors: style.getPropertyValue('--danger-soft-foreground') !== '',
    };
  });
  const problems: string[] = [];
  if (!look.larger || look.height < 60)
    problems.push('The heading or the h-56 class has no style');
  if (!look.styles) problems.push('styles.css did not go through Tailwind');
  if (!look.colors) problems.push('The text colors are not defined');
  return problems;
}

async function useSelectionToolbar(page: Page) {
  await surface(page).press('Shift+Home');
  const toolbar = page.locator('[data-editor-floating-toolbar]').first();
  await toolbar.getByRole('button', { name: 'Bold' }).click();
  await surface(page).locator('p strong').waitFor();
  await page.keyboard.press('Escape');
}

async function useMenus(page: Page) {
  await surface(page).press('Control+End');
  await page.keyboard.press('Enter');
  await page.keyboard.type('/');
  const option = page.getByRole('option').first();
  await option.waitFor();
  const { height = 0 } = (await option.boundingBox()) ?? {};
  await page.keyboard.type('quote');
  await page.keyboard.press('Enter');
  await surface(page).locator('blockquote').waitFor();

  const table = page.getByRole('button', { name: 'Insert table' }).first();
  await table.click();
  await page.getByRole('dialog').getByRole('button').last().click();
  await surface(page).locator('table').waitFor();

  const image = page.getByRole('button', { name: 'Insert image' }).first();
  await image.click();
  const dialog = page.getByRole('dialog');
  await dialog.waitFor();
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'detached' });
  return height < 28 ? [`Slash menu rows are ${height}px high`] : [];
}
