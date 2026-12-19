import type { Browser, BrowserContext, Page } from 'playwright';
import { type Context, check } from '../verify-design-system/helpers.ts';

export const base = 'http://127.0.0.1:5275';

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

export async function revealDisclosure(page: Page, id: 'tokens' | 'css') {
  const trigger = page.locator(`[data-themes-disclosure="${id}"]:visible`);
  if ((await trigger.getAttribute('aria-expanded')) !== 'true')
    await trigger.click();
}

export async function fillToken(page: Page, label: string, value: string) {
  await revealDisclosure(page, 'tokens');
  await page
    .getByLabel(label, { exact: true })
    .locator('visible=true')
    .fill(value);
}

export async function choosePreview(
  page: Page,
  label: 'Light' | 'Dark' | 'System'
) {
  await page
    .getByRole('group', { name: 'Preview' })
    .getByRole('button', { name: label, exact: true })
    .click();
}
