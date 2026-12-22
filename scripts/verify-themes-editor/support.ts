import type { Browser, BrowserContext, Page } from 'playwright';
import { type Context, check } from '../verify-design-system/helpers.ts';

/** Set THEMES_URL to check a server that is already running. */
export const base = process.env.THEMES_URL ?? 'http://127.0.0.1:5275';

export const LIGHT_ACCENT = 'oklch(0.62 0.2 145)';
export const LIGHT_BACKGROUND = 'oklch(0.965 0.02 145)';
export const LIGHT_SURFACE_SECONDARY = 'oklch(0.93 0.025 145)';
export const LIGHT_RADIUS = '1.25rem';
export const LIGHT_FIELD_RADIUS = '1.5rem';
export const LIGHT_SPACING = '0.375rem';
export const LIGHT_SANS = 'Georgia, "Times New Roman", serif';
export const LIGHT_HEADING = '"Times New Roman", Georgia, serif';
export const LIGHT_SURFACE_SHADOW = '0 2px 6px oklch(0 0 0 / 0.25)';
export const LIGHT_GLASS_BLUR = '18px';
export const DARK_ACCENT = 'oklch(0.82 0.12 145)';
export const DARK_BACKGROUND = 'oklch(0.16 0.02 145)';

export type Ctx = Context;

export async function tokenValue(page: Page, name: string): Promise<string> {
  return page.evaluate(
    (property) =>
      getComputedStyle(document.documentElement)
        .getPropertyValue(property)
        .trim(),
    name
  );
}

export async function resolvedColor(page: Page, name: string): Promise<string> {
  return page.evaluate((property) => {
    const probe = document.createElement('div');
    probe.style.color = `var(${property})`;
    document.body.append(probe);
    const value = getComputedStyle(probe).color;
    probe.remove();
    return value;
  }, name);
}

export async function computed(
  page: Page,
  selector: string,
  property: string
): Promise<string> {
  return page
    .locator(selector)
    .first()
    .evaluate(
      (element, prop) => getComputedStyle(element).getPropertyValue(prop),
      property
    );
}

export function px(value: string): number {
  const number = Number.parseFloat(value);
  return value.trim().endsWith('rem') ? number * 16 : number;
}

export async function waitResolved(page: Page, resolved: 'light' | 'dark') {
  await page.waitForFunction(
    (mode) => document.documentElement.dataset.themeResolved === mode,
    resolved
  );
}

export async function waitToken(page: Page, name: string, expected: string) {
  await page.waitForFunction(
    ([property, value]) =>
      getComputedStyle(document.documentElement)
        .getPropertyValue(property as string)
        .trim() === value,
    [name, expected]
  );
}

export async function newTrackedContext(
  browser: Browser,
  viewport = { width: 1296, height: 900 },
  permissions: string[] = []
): Promise<{ context: BrowserContext; page: Page; errors: string[] }> {
  const context = await browser.newContext({ viewport });
  if (permissions.length > 0)
    await context.grantPermissions(permissions, { origin: base });
  const page = await context.newPage();
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  return { context, page, errors };
}

export async function noOverflow(
  page: Page,
  label: string,
  ctx: Ctx
): Promise<void> {
  const widths = await page.evaluate(() => ({
    doc: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
    viewport: window.innerWidth,
  }));
  check(
    ctx,
    `${label} has no horizontal overflow`,
    widths.doc <= widths.viewport + 1 && widths.body <= widths.viewport + 1,
    JSON.stringify(widths)
  );
}

/** The code panel is a dialog; it covers the bar until it is closed. */
export async function openPanel(page: Page, tab: 0 | 1 | 2) {
  const panel = page.locator('.theme-panel');
  if (!(await panel.isVisible())) {
    await page.locator('.stage-tools button').last().click();
    await panel.waitFor();
  }
  await panel.getByRole('tab').nth(tab).click();
  return panel;
}

export async function closePanel(page: Page) {
  await page.keyboard.press('Escape');
  await page.locator('.theme-panel').waitFor({ state: 'detached' });
}

export function variable(page: Page, token: string) {
  return page.locator(`.theme-panel textarea[data-token="${token}"]`);
}

/** Fills variables in the panel and closes it. */
export async function fillTokens(
  page: Page,
  values: ReadonlyArray<readonly [string, string]>
) {
  await openPanel(page, 1);
  for (const [token, value] of values) await variable(page, token).fill(value);
  await closePanel(page);
}

export async function chooseMode(page: Page, mode: 'light' | 'dark') {
  await page
    .locator('.mode-switch button')
    .nth(mode === 'light' ? 0 : 1)
    .click();
  await waitResolved(page, mode);
}

/** The icon buttons at the end of the dock. */
export async function dockAction(
  page: Page,
  action: 'undo' | 'redo' | 'random' | 'reset'
) {
  const at = ['undo', 'redo', 'random', 'reset'].indexOf(action);
  await page.locator('.dock-actions button').nth(at).click();
}
