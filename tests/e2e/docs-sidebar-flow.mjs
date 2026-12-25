// Run against a site server with BASE_URL and optional DOCS_SIDEBAR_EVIDENCE.
// For native Firefox checks: xvfb-run -a env DOCS_SIDEBAR_HEADED=1
// DOCS_SIDEBAR_BROWSERS=firefox node tests/e2e/docs-sidebar-flow.mjs
// DOCS_SIDEBAR_CLASSIC=1 additionally exercises always-visible system bars.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, firefox, webkit } from 'playwright';
import { assert } from './support.mjs';
import { finger } from './block-drag-support.mjs';

const base = process.env.BASE_URL || 'http://127.0.0.1:5273';
const evidence = process.env.DOCS_SIDEBAR_EVIDENCE;
const engines = (process.env.DOCS_SIDEBAR_BROWSERS || 'chromium').split(',');
const results = [];
if (evidence) mkdirSync(evidence, { recursive: true });

async function screenshot(page, name) {
  if (evidence) await page.screenshot({ path: join(evidence, `${name}.png`), fullPage: false });
}

async function open(page, path, preset = 'default', mode = 'light') {
  await page.goto(`${base}${path}?design-system=${preset}&scheme=${mode}`);
  await page.locator('.docs-sidebar-viewport').waitFor({ state: 'attached' });
  await page.locator('.docs-prose').waitFor();
  await page.locator('.docs-prose > .docs-body-loading').waitFor({ state: 'hidden' });
  await page.evaluate(() => document.fonts.ready);
}

async function geometry(page) {
  return page.evaluate(() => {
    const rect = (s) => {
      const r = document.querySelector(s).getBoundingClientRect();
      return { x: r.x, y: r.y, width: r.width, height: r.height };
    };
    const viewport = document.querySelector('.docs-sidebar-viewport');
    return {
      sidebar: rect('.docs-sidebar'), viewport: rect('.docs-sidebar-viewport'),
      links: rect('.docs-site-links'), main: rect('.docs-main'),
      scrollTop: viewport.scrollTop, scrollHeight: viewport.scrollHeight,
      overflow: document.documentElement.scrollWidth - innerWidth,
      sidebarBorder: getComputedStyle(document.querySelector('.docs-sidebar')).borderInlineEndWidth,
      linksBorder: getComputedStyle(document.querySelector('.docs-site-links')).borderTopWidth,
      theme: document.documentElement.dataset.theme,
    };
  });
}

async function desktop(page, engine) {
  for (const width of [1296, 1440]) {
    await page.setViewportSize({ width, height: 750 });
    for (const locale of ['', '/zh-CN']) {
      for (const path of ['/docs/introduction', '/docs/toolbar', '/docs/quick-start', '/docs/installation', '/examples/basic-editor']) {
        await open(page, locale + path);
        const viewport = page.locator('.docs-sidebar-viewport');
        const before = await geometry(page);
        assert(before.sidebarBorder === '0px' && before.linksBorder === '0px', 'navigation separators removed');
        assert(before.overflow <= 1, 'no page horizontal overflow');
        assert(before.sidebar.width === 264, 'sidebar width preserved');
        await viewport.locator('a').first().hover();
        await viewport.locator('a').first().focus();
        await page.mouse.move(width / 2, 80);
        const after = await geometry(page);
        assert(JSON.stringify(before.viewport) === JSON.stringify(after.viewport), 'focus does not shift viewport');
        assert(before.main.x === after.main.x && before.main.width === after.main.width, 'focus does not shift article horizontally');
        results.push({ engine, width, path: locale + path, ...after });
      }
    }
  }
}

async function states(page, engine) {
  await page.setViewportSize({ width: 1296, height: 750 });
  for (const [preset, mode] of [['default', 'light'], ['default', 'dark'], ['lavender', 'light']]) {
    await open(page, '/zh-CN/docs/toolbar', preset, mode);
    const prefix = `${engine}-${preset}-${mode}`;
    const viewport = page.locator('.docs-sidebar-viewport');
    const link = viewport.locator('a[href$="/docs/introduction"]');
    const box = await viewport.boundingBox();
    await page.mouse.move(700, 100);
    await screenshot(page, `${prefix}-rest`);
    await link.hover();
    await screenshot(page, `${prefix}-text-hover`);
    await link.focus();
    await page.mouse.move(700, 100);
    assert(await link.evaluate((e) => e.matches(':focus-visible')), 'keyboard focus ring remains');
    await screenshot(page, `${prefix}-focus`);
    if (engine !== 'firefox') {
      const paint = await viewport.evaluate((e) => {
        const thumb = getComputedStyle(e, '::-webkit-scrollbar-thumb');
        const track = getComputedStyle(e, '::-webkit-scrollbar-track');
        return { width: getComputedStyle(e, '::-webkit-scrollbar').width, inset: thumb.borderLeftWidth, track: track.backgroundColor };
      });
      assert(paint.width === '16px' && paint.inset === '5px', '16px target and 6px paint');
      assert(paint.track === 'rgba(0, 0, 0, 0)', 'transparent track during focus');
    }
    // Begin inside the transparent inset, outside the painted 6px thumb.
    const x = box.x + box.width - 2;
    const y = box.y + 15;
    await page.mouse.move(x, y);
    await screenshot(page, `${prefix}-thumb-hover`);
    await page.mouse.down();
    await screenshot(page, `${prefix}-pressed`);
    await page.mouse.move(x, box.y + box.height - 5, { steps: 15 });
    await screenshot(page, `${prefix}-drag-end`);
    await page.mouse.up();
    const end = await viewport.evaluate((e) => ({ top: e.scrollTop, max: e.scrollHeight - e.clientHeight }));
    assert(end.top >= end.max - 2, `transparent inset drag reaches end (${JSON.stringify(end)})`);
    await page.mouse.move(x, box.y + box.height - 20);
    await page.mouse.down();
    await page.mouse.move(x, box.y - 20, { steps: 15 });
    await page.mouse.up();
    assert(await viewport.evaluate((e) => e.scrollTop < 2), 'native drag returns to start');
    await link.hover();
    await page.mouse.wheel(0, 450);
    await page.waitForFunction(() => document.querySelector('.docs-sidebar-viewport').scrollTop > 50);
    await link.focus();
    await page.keyboard.press('Tab');
    assert(await viewport.evaluate((e) => e.contains(document.activeElement)), 'Tab stays in navigation');
    await page.keyboard.press('PageDown');
    await page.waitForFunction(() => document.querySelector('.docs-sidebar-viewport').scrollTop > 50);
    await page.keyboard.press('PageUp');
    await viewport.locator('a[href$="/docs/installation"]').click();
    await page.waitForURL('**/zh-CN/docs/installation');
    assert(await viewport.locator('[aria-current="page"]').getAttribute('href') === '/zh-CN/docs/installation', 'selected navigation follows link');
    await open(page, '/zh-CN/docs/toolbar', preset, mode);
    const toc = page.locator('.docs-toc a[href$="#build-your-own-controls"]');
    await toc.click();
    await page.waitForFunction(() => {
      const r = document.getElementById('build-your-own-controls').getBoundingClientRect();
      return r.top >= 0 && r.top < innerHeight;
    });
    assert(await toc.getAttribute('aria-current') === 'location', 'right outline location indicator remains');
    results.push({ engine, preset, mode, states: 'rest, text hover, focus, thumb hover, pressed, drag, wheel, Tab, PageDown/Up, link, anchor' });
  }
}

async function sectionMenu(page, engine) {
  await open(page, '/docs/quick-start');
  const trigger = page.locator('.docs-sidebar-header .select__trigger').first();
  await trigger.focus();
  await page.keyboard.press('Enter');
  const menu = page.getByRole('listbox');
  await menu.waitFor();
  await screenshot(page, `${engine}-section-menu`);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Escape');
  assert(await trigger.evaluate((e) => e === document.activeElement), 'section menu returns focus');
  await trigger.click();
  await page.getByRole('option', { name: 'Examples', exact: true }).click();
  await page.waitForURL('**/examples');
  await page.locator('h1').first().waitFor();
  await open(page, '/examples/basic-editor');
  assert(await page.locator('.docs-sidebar').isVisible(), 'example detail reuses navigation');
  // Real application switches in this disposable context, not root-class simulation.
  await page.locator('.docs-controls .header-mode-button').click();
  await page.locator('.docs-controls .header-mode-button').click();
  await page.waitForFunction(() => document.documentElement.dataset.theme === 'dark');
  await screenshot(page, `${engine}-switched-dark`);
  await page.locator('.docs-controls .header-mode-button').click();
  await page.waitForFunction(() => document.documentElement.dataset.theme === 'light');
  await screenshot(page, `${engine}-switched-light`);
}

async function contrast(page, engine) {
  for (const media of [{ forcedColors: 'active' }, { contrast: 'more' }]) {
    await page.emulateMedia({ forcedColors: 'none', contrast: 'no-preference', ...media });
    await open(page, '/docs/introduction');
    const viewport = page.locator('.docs-sidebar-viewport');
    await viewport.hover();
    assert(await viewport.evaluate((e) => getComputedStyle(e).scrollbarColor) === 'auto', 'contrast uses system scrollbar');
    await screenshot(page, `${engine}-${media.forcedColors ? 'forced-colors' : 'increased-contrast'}`);
    await viewport.locator('a').first().focus();
    assert(await viewport.locator('a').first().evaluate((e) => e.matches(':focus-visible')), 'contrast focus remains');
  }
  await page.emulateMedia({ forcedColors: 'none', contrast: 'no-preference' });
}

async function mobile(browser, engine) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: engine !== 'firefox' });
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    await open(page, '/zh-CN/docs/installation');
    await page.getByRole('button', { name: '打开文档菜单', exact: true }).click();
    const drawer = page.locator('.docs-drawer');
    await drawer.waitFor();
    await page.waitForFunction(() => {
      const r = document.querySelector('.docs-drawer').getBoundingClientRect();
      return r.left >= 0 && r.right <= innerWidth + 1;
    });
    const links = drawer.locator('.docs-site-links');
    assert(await links.evaluate((e) => getComputedStyle(e).borderTopWidth) === '0px', 'mobile selector separator removed');
    const viewport = drawer.locator('.docs-sidebar-viewport');
    assert(await viewport.evaluate((e) => getComputedStyle(e).scrollbarColor) === 'auto', 'touch keeps native scrollbars');
    const border = await drawer.evaluate((e) => getComputedStyle(e).borderInlineEndWidth);
    results.push({ engine, mobileDrawerBorder: border });
    if (engine === 'chromium') {
      const box = await viewport.boundingBox();
      const touch = await finger(context, page);
      const x = box.x + 70, y = box.y + Math.min(box.height - 30, 260);
      await touch.down({ x, y });
      await touch.move({ x, y: y - 180 });
      await touch.up();
      await page.waitForFunction(() => document.querySelector('.docs-drawer .docs-sidebar-viewport').scrollTop > 0);
    }
    await screenshot(page, `${engine}-mobile-drawer`);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'mobile no overflow');
    await page.keyboard.press('Escape');
    await drawer.waitFor({ state: 'hidden' });
  } finally { await context.close(); }
}

for (const engine of engines) {
  // Firefox headless suppresses native scrollbar geometry. Use a disposable
  // display (xvfb-run) with DOCS_SIDEBAR_HEADED=1 for native drag verification.
  const browser = await { chromium, firefox, webkit }[engine].launch({
    headless: process.env.DOCS_SIDEBAR_HEADED !== '1',
    ignoreDefaultArgs: ['--hide-scrollbars'],
    ...(engine === 'firefox' && process.env.DOCS_SIDEBAR_CLASSIC === '1' ? {
      firefoxUserPrefs: { 'widget.gtk.overlay-scrollbars.enabled': false, 'ui.useOverlayScrollbars': 0 },
    } : {}),
  });
  const context = await browser.newContext({ viewport: { width: 1296, height: 750 } });
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    console.log(`${engine}: checking states`);
    await states(page, engine);
    console.log(`${engine}: checking selector`);
    await sectionMenu(page, engine);
    console.log(`${engine}: checking contrast`);
    await contrast(page, engine);
    console.log(`${engine}: checking mobile`);
    await mobile(browser, engine);
    console.log(`${engine}: checking route and width matrix`);
    await desktop(page, engine);
    console.log(`${engine}: docs sidebar behavior passed`);
    if (evidence) writeFileSync(join(evidence, `${engine}-results.json`), JSON.stringify(results.filter((r) => r.engine === engine), null, 2));
  } finally { await browser.close(); }
}
if (evidence) writeFileSync(join(evidence, 'results.json'), JSON.stringify(results, null, 2));
