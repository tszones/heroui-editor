import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { assert, launchBrowser, trackErrors } from './support.mjs';

const MATRIX = [
  { width: 1296, height: 900 },
  { width: 1024, height: 800 },
];
const LOCALES = ['en', 'zh-CN'];
const MODES = ['light', 'dark'];
const DESIGN_SYSTEMS = ['default', 'glass', 'brutalism'];
function overlaps(a, b) {
  return !(
    a.right <= b.left ||
    b.right <= a.left ||
    a.bottom <= b.top ||
    b.bottom <= a.top
  );
}
async function readTrigger(page) {
  return page.evaluate(() => {
    const trigger = document.querySelector('.site-header .theme-trigger');
    if (!trigger) return null;
    const box = (element) => {
      if (!element) return null;
      const r = element.getBoundingClientRect();
      return {
        left: r.left,
        top: r.top,
        right: r.right,
        bottom: r.bottom,
        width: r.width,
        height: r.height,
      };
    };
    const style = getComputedStyle(trigger);
    const probe = document.createElement('div');
    document.body.append(probe);
    const transparentBackground = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return {
      rect: box(trigger),
      style: {
        paddingInline: style.paddingInline,
        gap: style.gap,
        borderRadius: style.borderRadius,
        background: style.backgroundColor,
        outlineStyle: style.outlineStyle,
        boxShadow: style.boxShadow,
      },
      transparentBackground,
      scrollWidth: trigger.scrollWidth,
      clientWidth: trigger.clientWidth,
      swatch: box(trigger.querySelector('.theme-trigger-swatch')),
      chevron: box(trigger.querySelector('.theme-trigger-chevron')),
      search: box(document.querySelector('.site-header .docs-icon-button')),
      github: box(document.querySelector('.site-header .header-github')),
      language: box(
        document.querySelector('.site-header .header-language-trigger')
      ),
      signIn: box(document.querySelector('.site-header .site-header-cta')),
      documentScrollWidth: document.documentElement.scrollWidth,
      viewportWidth: window.innerWidth,
    };
  });
}
function assertTriggerGeometry(label, data) {
  assert(data, `${label}: theme trigger exists`);
  assert(
    data.rect.width >= 43.5,
    `${label}: theme trigger width >= 44px: ${data.rect.width}`
  );
  assert(
    Math.abs(data.rect.height - 32) <= 0.5,
    `${label}: theme trigger keeps 32px height: ${data.rect.height}`
  );
  assert(
    data.scrollWidth <= data.clientWidth + 0.5,
    `${label}: theme trigger content does not overflow: ${data.scrollWidth} > ${data.clientWidth}`
  );
  assert(
    data.style.background === data.transparentBackground,
    `${label}: theme trigger resting background is transparent: ${data.style.background}`
  );
  assert(
    data.documentScrollWidth <= data.viewportWidth + 1,
    `${label}: no horizontal document overflow: ${data.documentScrollWidth} > ${data.viewportWidth}`
  );
  assertPartsInside(label, data);
  assertNoNeighborOverlap(label, data);
}
function assertPartsInside(label, data) {
  assert(
    data.swatch && data.chevron,
    `${label}: theme trigger keeps swatch and chevron`
  );
  for (const [name, part] of [
    ['swatch', data.swatch],
    ['chevron', data.chevron],
  ]) {
    assert(
      part.left >= data.rect.left - 0.5 && part.right <= data.rect.right + 0.5,
      `${label}: ${name} stays inside trigger padding: ${JSON.stringify(part)} vs ${JSON.stringify(data.rect)}`
    );
  }
}
function assertNoNeighborOverlap(label, data) {
  for (const [name, neighbor] of [
    ['search', data.search],
    ['GitHub', data.github],
    ['Language', data.language],
    ['Sign in', data.signIn],
  ]) {
    assert(neighbor, `${label}: ${name} control is present`);
    assert(
      !overlaps(data.rect, neighbor),
      `${label}: theme trigger does not overlap ${name}: ${JSON.stringify(data.rect)} vs ${JSON.stringify(neighbor)}`
    );
  }
}
async function openScenario(browser, origin, width, height, locale, mode) {
  const context = await browser.newContext({
    viewport: { width, height },
    colorScheme: mode,
  });
  await context.addInitScript(
    ({ locale, mode }) => {
      localStorage.setItem(
        'heroui-editor-theme',
        JSON.stringify({ preset: 'default', mode })
      );
      localStorage.setItem('heroui-editor-locale', locale);
    },
    { locale, mode }
  );
  const page = await context.newPage();
  const errors = trackErrors(page);
  const base = locale === 'en' ? '' : '/zh-CN';
  await page.goto(`${origin}${base}/`, { waitUntil: 'domcontentloaded' });
  await page.locator('.site-header .theme-trigger').waitFor();
  return { context, page, errors };
}
async function scrollCapsule(page) {
  await page.evaluate(() => window.scrollTo(0, 500));
  await page.waitForFunction(
    () =>
      document.querySelector('.site-header')?.getAttribute('data-scrolled') ===
      'true'
  );
  await page.waitForTimeout(380);
}
async function assertFocusRing(page, label, artifacts) {
  const viewport = page.viewportSize();
  await page.evaluate(() => document.activeElement?.blur());
  let focused = false;
  for (let index = 0; index < 20; index += 1) {
    await page.keyboard.press('Tab');
    focused = await page.evaluate(() =>
      document.activeElement?.matches('.site-header .theme-trigger')
    );
    if (focused) break;
  }
  assert(focused, `${label}: theme trigger is keyboard focusable`);
  const state = await page.evaluate(() => {
    const trigger = document.querySelector('.site-header .theme-trigger');
    const style = getComputedStyle(trigger);
    return {
      focusVisible: trigger.matches(':focus-visible'),
      outlineStyle: style.outlineStyle,
      boxShadow: style.boxShadow,
    };
  });
  assert(
    state.focusVisible &&
      (state.boxShadow !== 'none' || state.outlineStyle !== 'none'),
    `${label}: keyboard focus ring is visible: ${JSON.stringify(state)}`
  );
  if (artifacts) {
    await page.screenshot({
      path: join(artifacts, `${label}-focus.png`),
      clip: { x: 0, y: 0, width: viewport.width, height: 160 },
    });
  }
}
async function assertHoverAndExpanded(page, label, artifacts, rest) {
  const viewport = page.viewportSize();
  const trigger = page.locator('.site-header .theme-trigger');
  const visibleBackground = (state) =>
    state.style.background !== rest.style.background &&
    state.style.background !== rest.transparentBackground;
  await trigger.hover();
  await page.waitForTimeout(180);
  const hovered = await readTrigger(page);
  assert(
    visibleBackground(hovered),
    `${label}: hover background is visible: ${hovered.style.background}`
  );
  if (artifacts) {
    await page.screenshot({
      path: join(artifacts, `${label}-hover.png`),
      clip: { x: 0, y: 0, width: viewport.width, height: 160 },
    });
  }
  await trigger.click();
  const popover = page.locator('.theme-popover');
  await popover.waitFor();
  assert(
    (await trigger.getAttribute('aria-expanded')) === 'true',
    `${label}: theme trigger exposes expanded state`
  );
  const expanded = await readTrigger(page);
  assert(
    visibleBackground(expanded),
    `${label}: expanded background is visible: ${expanded.style.background}`
  );
  await page.keyboard.press('Escape');
  await popover.waitFor({ state: 'hidden' });
}
async function assertInteractiveStates(page, label, artifacts) {
  await assertFocusRing(page, label, artifacts);
  const rest = await readTrigger(page);
  await assertHoverAndExpanded(page, label, artifacts, rest);
}
async function verifyMatrixCase(
  browser,
  origin,
  artifacts,
  size,
  locale,
  mode,
  results
) {
  const label = `${size.width}x${size.height}-${locale}-${mode}`;
  const { context, page, errors } = await openScenario(
    browser,
    origin,
    size.width,
    size.height,
    locale,
    mode
  );
  try {
    await scrollCapsule(page);
    const data = await readTrigger(page);
    assertTriggerGeometry(label, data);
    assert(
      data.style.gap === '4px',
      `${label}: theme trigger gap uses 4px token: ${data.style.gap}`
    );
    assert(
      data.style.paddingInline === '6px',
      `${label}: theme trigger inline padding uses 6px token: ${data.style.paddingInline}`
    );
    await assertInteractiveStates(page, label, artifacts);
    await page.mouse.move(0, 0);
    await page.evaluate(() => document.activeElement?.blur());
    await page.waitForTimeout(180);
    if (artifacts) {
      await page.screenshot({
        path: join(artifacts, `${label}.png`),
        animations: 'disabled',
      });
    }
    assert(
      errors.length === 0,
      `${label}: no console errors: ${errors.join('; ')}`
    );
    results.push({ test: 'header-theme-trigger', label, ...dataSummary(data) });
  } finally {
    await context.close();
  }
}
function dataSummary(data) {
  return {
    width: data.rect.width,
    height: data.rect.height,
    padding: data.style.paddingInline,
    gap: data.style.gap,
    radius: data.style.borderRadius,
  };
}
async function verifyDesignSystemCase(
  browser,
  origin,
  artifacts,
  designSystem,
  mode,
  results
) {
  const label = `token-${designSystem}-${mode}`;
  const context = await browser.newContext({
    viewport: { width: 1296, height: 900 },
    colorScheme: mode,
  });
  const page = await context.newPage();
  const errors = trackErrors(page);
  try {
    const query =
      designSystem === 'default'
        ? `?scheme=${mode}`
        : `?design-system=${designSystem}&scheme=${mode}`;
    await page.goto(`${origin}/${query}`, { waitUntil: 'domcontentloaded' });
    await page.locator('.site-header .theme-trigger').waitFor();
    await scrollCapsule(page);
    const data = await readTrigger(page);
    assertTriggerGeometry(label, data);
    if (artifacts) {
      await page.screenshot({
        path: join(artifacts, `${label}.png`),
        animations: 'disabled',
      });
    }
    assert(
      errors.length === 0,
      `${label}: no console errors: ${errors.join('; ')}`
    );
    results.push({
      test: 'header-theme-trigger-tokens',
      label,
      ...dataSummary(data),
    });
  } finally {
    await context.close();
  }
}
async function verifyMobileCase(browser, origin, results) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
  });
  await context.addInitScript(() => {
    localStorage.setItem('heroui-editor-locale', 'en');
  });
  const page = await context.newPage();
  const errors = trackErrors(page);
  try {
    await page.goto(`${origin}/pricing`, { waitUntil: 'domcontentloaded' });
    await page.locator('h1').waitFor();
    assert(
      (await page.locator('.site-header .theme-trigger:visible').count()) === 0,
      'mobile header hides the theme trigger'
    );
    await page
      .locator('header.site-header button[aria-label="Open site menu"]')
      .click();
    await page.getByRole('dialog').waitFor();
    const drawerTrigger = page.locator('.docs-drawer .theme-trigger:visible');
    await drawerTrigger.waitFor();
    const drawerBox = await drawerTrigger.boundingBox();
    assert(
      drawerBox && drawerBox.width >= 43.5 && drawerBox.height >= 27.5,
      `mobile drawer theme trigger keeps its oversized hit area: ${JSON.stringify(drawerBox)}`
    );
    assert(
      errors.length === 0,
      `mobile header no console errors: ${errors.join('; ')}`
    );
    results.push({ test: 'header-theme-trigger-mobile', drawerBox });
  } finally {
    await context.close();
  }
}
export async function verifyHeaderThemeTrigger(browser, origin, results = []) {
  const artifacts = process.env.HEADER_THEME_ARTIFACTS;
  if (artifacts) await mkdir(artifacts, { recursive: true });
  for (const size of MATRIX) {
    for (const locale of LOCALES) {
      for (const mode of MODES) {
        await verifyMatrixCase(
          browser,
          origin,
          artifacts,
          size,
          locale,
          mode,
          results
        );
      }
    }
  }
  for (const designSystem of DESIGN_SYSTEMS) {
    for (const mode of MODES) {
      await verifyDesignSystemCase(
        browser,
        origin,
        artifacts,
        designSystem,
        mode,
        results
      );
    }
  }
  await verifyMobileCase(browser, origin, results);
  return results;
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const origin = process.env.HEADER_THEME_ORIGIN ?? 'http://localhost:5273';
  const browser = await launchBrowser();
  try {
    const results = await verifyHeaderThemeTrigger(browser, origin, []);
    if (process.env.HEADER_THEME_ARTIFACTS) {
      await mkdir(process.env.HEADER_THEME_ARTIFACTS, { recursive: true });
      await writeFile(
        join(process.env.HEADER_THEME_ARTIFACTS, 'measurements.json'),
        JSON.stringify(results, null, 2)
      );
    }
    process.stdout.write(
      `Passed ${results.length} header theme trigger cases\n`
    );
  } finally {
    await browser.close();
  }
}
