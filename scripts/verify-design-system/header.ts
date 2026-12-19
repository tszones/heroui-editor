import type { Page } from 'playwright';
import type { Browser, Context } from './helpers.ts';
import { check, css, resolvedColor, shot } from './helpers.ts';

const BASE = 'http://127.0.0.1:5274';

interface HeaderCase {
  name: string;
  url: string;
  blur: string;
  radiusExpected: string;
}

async function headerExpression(page: Page, expression: string) {
  return page.evaluate((value) => {
    const probe = document.createElement('div');
    probe.style.color = value;
    document.body.append(probe);
    const result = getComputedStyle(probe).color;
    probe.remove();
    return result;
  }, expression);
}

async function verifyHeaderTop(ctx: Context, page: Page, item: HeaderCase) {
  const header = page.locator('.site-header');
  await header.waitFor();
  const headerHeight = await header.evaluate(
    (el) => getComputedStyle(el).height
  );
  check(
    ctx,
    `${item.name} header reserves 64px`,
    headerHeight === '64px',
    headerHeight
  );
  const topInner = await css(page, '.site-header-inner', 'border-radius');
  check(
    ctx,
    `${item.name} header top is transparent`,
    topInner === '0px',
    topInner
  );
  await page.evaluate(() => window.scrollTo(0, 300));
  await page.waitForFunction(
    () =>
      document.querySelector('.site-header')?.getAttribute('data-scrolled') ===
      'true'
  );
  await page.waitForTimeout(350);
}

async function assertHeaderScrolled(
  ctx: Context,
  page: Page,
  item: HeaderCase
) {
  const innerRadius = await css(page, '.site-header-inner', 'border-radius');
  check(
    ctx,
    `${item.name} scrolled header radius follows --radius`,
    innerRadius === item.radiusExpected,
    innerRadius
  );
  const expectedBacking = await headerExpression(page, 'var(--background)');
  const surface = await css(page, '.site-header-inner', 'background-color');
  check(
    ctx,
    `${item.name} scrolled header occludes with the page background`,
    surface === expectedBacking,
    surface
  );
  const veil = await page.evaluate(() => {
    const inner = document.querySelector('.site-header-inner');
    if (!inner) return { background: '', opacity: '' };
    const style = getComputedStyle(inner, '::before');
    return {
      background: style.backgroundColor,
      opacity: style.opacity,
    };
  });
  const expectedVeil = await headerExpression(
    page,
    'color-mix(in oklab, var(--surface-secondary) 80%, transparent)'
  );
  check(
    ctx,
    `${item.name} scrolled header keeps the surface veil`,
    veil.background === expectedVeil && veil.opacity === '1',
    `${veil.background} @ ${veil.opacity}`
  );
  const border = await resolvedColor(page, '--border');
  const shadow = await css(page, '.site-header-inner', 'box-shadow');
  check(
    ctx,
    `${item.name} scrolled header border`,
    shadow.includes(border),
    shadow
  );
  const blur = await css(page, '.site-header-inner', 'backdrop-filter');
  check(
    ctx,
    `${item.name} scrolled header blur`,
    blur.includes(`blur(${item.blur})`),
    blur
  );
  const ctaRadius = await css(page, '.site-header-cta', 'border-radius');
  check(
    ctx,
    `${item.name} header CTA radius follows --radius`,
    ctaRadius === item.radiusExpected,
    ctaRadius
  );
  const surfaceToken = await resolvedColor(page, '--surface');
  const ctaSurface = await css(page, '.site-header-cta', 'background-color');
  check(
    ctx,
    `${item.name} header CTA surface`,
    ctaSurface === surfaceToken,
    ctaSurface
  );
}

async function verifyHeaderCase(
  browser: Browser,
  ctx: Context,
  item: HeaderCase,
  fixture?: string
) {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 900 },
  });
  await page.goto(`${BASE}${item.url}`, { waitUntil: 'networkidle' });
  if (fixture) await page.addStyleTag({ content: fixture });
  await verifyHeaderTop(ctx, page, item);
  await assertHeaderScrolled(ctx, page, item);
  await shot(page, ctx, `header-scrolled-${item.name}`, false);
  await page.close();
}

export async function verifyHeader(
  browser: Browser,
  ctx: Context,
  defaultFixture: string,
  glassFixture: string
) {
  const cases: HeaderCase[] = [
    { name: 'default', url: '/', blur: '0px', radiusExpected: '32px' },
    {
      name: 'default-export',
      url: '/?scheme=light',
      blur: '11px',
      radiusExpected: '16px',
    },
    {
      name: 'glass-light',
      url: '/?design-system=glass&scheme=light',
      blur: '20px',
      radiusExpected: '64px',
    },
    {
      name: 'brutalism-light',
      url: '/?design-system=brutalism&scheme=light',
      blur: '0px',
      radiusExpected: '0px',
    },
    {
      name: 'mouve-dark',
      url: '/?design-system=mouve&scheme=dark',
      blur: '0px',
      radiusExpected: '48px',
    },
  ];
  for (const item of cases) {
    const fixture =
      item.name === 'default-export'
        ? defaultFixture
        : item.name.startsWith('glass')
          ? glassFixture
          : undefined;
    await verifyHeaderCase(browser, ctx, item, fixture);
  }
}
