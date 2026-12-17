import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from 'playwright';

export type Browser = import('playwright').Browser;
export type Result = { name: string; ok: boolean; value?: string };

export interface Context {
  artifacts: string;
  results: Result[];
}

export function createContext(artifacts: string): Context {
  mkdirSync(artifacts, { recursive: true });
  return { artifacts, results: [] };
}

export function check(
  ctx: Context,
  name: string,
  condition: boolean,
  value?: unknown
): void {
  const ok = Boolean(condition);
  ctx.results.push({
    name,
    ok,
    value: value === undefined ? undefined : String(value),
  });
  if (!ok) console.error('FAIL', name, value ?? '');
}

export function close(
  actual: string,
  expected: string,
  tolerance = 0.6
): boolean {
  return (
    Math.abs(Number.parseFloat(actual) - Number.parseFloat(expected)) <=
    tolerance
  );
}

export function toPx(value: string): number {
  const number = Number.parseFloat(value);
  return value.trim().endsWith('rem') ? number * 16 : number;
}

export async function token(page: Page, name: string): Promise<string> {
  return page.evaluate(
    (property) =>
      getComputedStyle(document.documentElement)
        .getPropertyValue(property)
        .trim(),
    name
  );
}

export async function lengthToken(page: Page, name: string): Promise<number> {
  return toPx(await token(page, name));
}

/** Resolve a token (including calc()) through a real element. */
export async function resolvedToken(page: Page, name: string): Promise<string> {
  return page.evaluate((property) => {
    const probe = document.createElement('div');
    probe.style.borderRadius = `var(${property})`;
    document.body.append(probe);
    const value = getComputedStyle(probe).borderRadius;
    probe.remove();
    return value;
  }, name);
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

export async function css(
  page: Page,
  selector: string,
  property: string
): Promise<string> {
  const locator = page.locator(selector).first();
  await locator.waitFor({ state: 'visible', timeout: 8000 });
  return locator.evaluate(
    (element, prop) => getComputedStyle(element).getPropertyValue(prop),
    property
  );
}

export async function shot(
  page: Page,
  ctx: Context,
  name: string,
  fullPage = true
): Promise<void> {
  await page.screenshot({
    path: join(ctx.artifacts, `${name}.png`),
    fullPage,
  });
}

export async function expectContains(
  ctx: Context,
  page: Page,
  name: string,
  selector: string,
  property: string,
  expected: string
): Promise<string> {
  const actual = await css(page, selector, property);
  check(ctx, name, actual.includes(expected), actual);
  return actual;
}

export async function expectValue(
  ctx: Context,
  page: Page,
  name: string,
  selector: string,
  property: string,
  expected: string,
  tolerance = 0.6
): Promise<string> {
  const actual = await css(page, selector, property);
  check(ctx, name, close(actual, expected, tolerance), actual);
  return actual;
}

export async function expectTokenContains(
  ctx: Context,
  page: Page,
  name: string,
  tokenName: string,
  expected: string
): Promise<string> {
  const actual = await token(page, tokenName);
  check(ctx, name, actual.includes(expected), actual);
  return actual;
}

export async function expectTokenLength(
  ctx: Context,
  page: Page,
  name: string,
  tokenName: string,
  expected: number,
  tolerance = 0.1
): Promise<string> {
  const raw = await token(page, tokenName);
  const actual = await lengthToken(page, tokenName);
  check(ctx, name, close(String(actual), String(expected), tolerance), raw);
  return raw;
}

export async function expectColorToken(
  ctx: Context,
  page: Page,
  name: string,
  selector: string,
  property: string,
  tokenName: string
): Promise<string> {
  const actual = await css(page, selector, property);
  const expected = await resolvedColor(page, tokenName);
  check(ctx, name, actual === expected, actual);
  return actual;
}

export type ValueCase = [
  name: string,
  selector: string,
  property: string,
  expected: string,
  tolerance?: number,
];
export type ContainsCase = [
  name: string,
  selector: string,
  property: string,
  expected: string,
];
export type TokenLengthCase = [
  name: string,
  tokenName: string,
  expected: number,
  tolerance?: number,
];
export type ColorCase = [
  name: string,
  selector: string,
  property: string,
  tokenName: string,
];

export async function runValueCases(
  ctx: Context,
  page: Page,
  cases: ValueCase[]
) {
  for (const [name, selector, property, expected, tolerance] of cases)
    await expectValue(ctx, page, name, selector, property, expected, tolerance);
}

export async function runContainsCases(
  ctx: Context,
  page: Page,
  cases: ContainsCase[]
) {
  for (const [name, selector, property, expected] of cases)
    await expectContains(ctx, page, name, selector, property, expected);
}

export async function runTokenLengthCases(
  ctx: Context,
  page: Page,
  cases: TokenLengthCase[]
) {
  for (const [name, tokenName, expected, tolerance] of cases)
    await expectTokenLength(ctx, page, name, tokenName, expected, tolerance);
}

export async function runColorCases(
  ctx: Context,
  page: Page,
  cases: ColorCase[]
) {
  for (const [name, selector, property, tokenName] of cases)
    await expectColorToken(ctx, page, name, selector, property, tokenName);
}
