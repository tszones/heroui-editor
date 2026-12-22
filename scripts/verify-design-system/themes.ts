import type { Browser, Context } from './helpers.ts';
import {
  check,
  css,
  expectContains,
  expectTokenLength,
  expectValue,
  lengthToken,
  resolvedToken,
  shot,
  token,
} from './helpers.ts';

const BASE = 'http://127.0.0.1:5274';
const FRAME = '[data-editor-frame]';
const UPPER = 'upper' + 'case';

async function verifyBrutalism(browser: Browser, ctx: Context) {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 900 },
  });
  await page.goto(`${BASE}/playground?design-system=brutalism&scheme=light`, {
    waitUntil: 'networkidle',
  });
  await page.locator(FRAME).waitFor();
  check(
    ctx,
    'brutalism data-theme',
    (await page.locator('html').getAttribute('data-theme')) ===
      'brutalism-light'
  );
  await expectTokenLength(ctx, page, 'brutalism radius token', '--radius', 0);
  await expectValue(
    ctx,
    page,
    'brutalism editor frame radius',
    FRAME,
    'border-radius',
    '0px',
    0.1
  );
  await expectContains(
    ctx,
    page,
    'brutalism heading font',
    'main h1',
    'font-family',
    'Anton'
  );
  const headingTransform = await css(page, 'main h1', 'text-transform');
  check(
    ctx,
    'brutalism heading transform',
    headingTransform === UPPER,
    headingTransform
  );
  await expectContains(
    ctx,
    page,
    'brutalism body font',
    'body',
    'font-family',
    'Share Tech Mono'
  );
  await expectValue(
    ctx,
    page,
    'brutalism official button override',
    '.button',
    'font-weight',
    '700',
    0
  );
  const editorTransform = await css(page, `${FRAME} h2`, 'text-transform');
  check(
    ctx,
    'brutalism editor heading transform',
    editorTransform === UPPER,
    editorTransform
  );
  await shot(page, ctx, 'brutalism-light-playground-desktop');
  await page.close();
}

async function verifyMouve(browser: Browser, ctx: Context) {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 900 },
  });
  await page.goto(`${BASE}/playground?design-system=mouve&scheme=dark`, {
    waitUntil: 'networkidle',
  });
  await page.locator(FRAME).waitFor();
  const html = page.locator('html');
  check(
    ctx,
    'mouve dark has dark class',
    (await html.getAttribute('class'))?.includes('dark') === true
  );
  check(
    ctx,
    'mouve dark data-theme',
    (await html.getAttribute('data-theme')) === 'mouve-dark'
  );
  check(
    ctx,
    'mouve radius token',
    Math.abs((await lengthToken(page, '--radius')) - 12) < 0.1,
    await token(page, '--radius')
  );
  check(
    ctx,
    'mouve field-radius resolves from radius',
    Math.abs(
      Number.parseFloat(await resolvedToken(page, '--field-radius')) - 18
    ) < 0.1,
    await resolvedToken(page, '--field-radius')
  );
  await expectValue(
    ctx,
    page,
    'mouve editor frame radius',
    FRAME,
    'border-radius',
    '18px'
  );
  await shot(page, ctx, 'mouve-dark-playground-desktop');
  // The playground has no primary button; the home page does.
  await page.goto(`${BASE}/?design-system=mouve&scheme=dark`, {
    waitUntil: 'networkidle',
  });
  const primary = page.locator('.button--primary').first();
  await primary.waitFor();
  const shadow = await primary.evaluate(
    (element) => getComputedStyle(element).boxShadow
  );
  check(
    ctx,
    'mouve official button shadow',
    shadow !== 'none' && shadow.length > 0,
    shadow
  );
  await page.close();
}

export async function verifyOtherThemes(browser: Browser, ctx: Context) {
  await verifyBrutalism(browser, ctx);
  await verifyMouve(browser, ctx);
}
