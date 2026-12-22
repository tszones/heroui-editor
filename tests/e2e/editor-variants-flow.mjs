import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import {
  assert,
  checkOverflow,
  launchBrowser,
  trackErrors,
} from './support.mjs';

const baseUrl = process.env.PLAYGROUND_BASE_URL ?? 'http://127.0.0.1:5273';
const artifactDir = fileURLToPath(
  new URL('../../artifacts/editor-variants/', import.meta.url)
);

function configParam(partial) {
  return Buffer.from(JSON.stringify(partial)).toString('base64url');
}

function playgroundUrl(prefix, partial) {
  const query = new URLSearchParams({ config: configParam(partial) });
  return `${baseUrl}${prefix}/playground?${query}`;
}

async function prepare(page, { locale, mode, prefix, partial }) {
  await page.goto(`${baseUrl}${prefix}/playground`, {
    waitUntil: 'domcontentloaded',
  });
  await page.evaluate(
    ({ locale, mode }) => {
      localStorage.setItem(
        'heroui-editor-theme',
        JSON.stringify({ preset: 'default', mode })
      );
      localStorage.setItem('heroui-editor-locale', locale);
    },
    { locale, mode }
  );
  await page.goto(playgroundUrl(prefix, partial), {
    waitUntil: 'domcontentloaded',
  });
  await page.locator('.playground-editor [contenteditable="true"]').waitFor();
  await page.evaluate(() => document.fonts?.ready);
  await page.waitForTimeout(180);
}

async function frameVariants(page) {
  return page.locator('[data-editor-frame]').evaluate((frame) => ({
    table: frame.getAttribute('data-editor-variant-table'),
    heading: frame.getAttribute('data-editor-variant-heading'),
    selectionToolbar: frame.getAttribute(
      'data-editor-variant-floating-toolbar'
    ),
    slashMenu: frame.getAttribute('data-editor-variant-slash-menu'),
  }));
}

async function appearance(page) {
  return page.evaluate(() => {
    const frame = document.querySelector('[data-editor-frame]');
    const heading = frame?.querySelector('h2');
    const table = frame?.querySelector('.heroui-editor-table');
    const band = table?.querySelector('tr:nth-child(2) td');
    const headingStyle = heading ? getComputedStyle(heading) : null;
    const tableStyle = table ? getComputedStyle(table) : null;
    const bandStyle = band ? getComputedStyle(band) : null;
    return {
      headingSize: headingStyle?.fontSize ?? '',
      headingWeight: headingStyle?.fontWeight ?? '',
      tableRadius: tableStyle?.borderRadius ?? '',
      tableShadow: tableStyle?.boxShadow ?? '',
      tableBorder: tableStyle?.borderTopColor ?? '',
      band: bandStyle?.backgroundColor ?? '',
    };
  });
}

async function shot(page, name, locator) {
  const target = locator ?? page;
  await target.screenshot({
    path: `${artifactDir}${name}.jpg`,
    type: 'jpeg',
    quality: 72,
  });
}

async function showFloating(page) {
  const paragraph = page
    .locator('.playground-editor [contenteditable="true"] p')
    .first();
  await paragraph.click({ position: { x: 24, y: 8 } });
  await page.keyboard.press('Home');
  await page.keyboard.down('Shift');
  await page.keyboard.press('End');
  await page.keyboard.up('Shift');
  const toolbar = page.locator('[data-editor-floating-toolbar]');
  await toolbar.waitFor();
  await page.waitForFunction(() => {
    const node = document.querySelector('[data-editor-floating-toolbar]');
    return node && getComputedStyle(node).visibility !== 'hidden';
  });
  return toolbar;
}

async function showSlash(page) {
  const editable = page.locator('.playground-editor [contenteditable="true"]');
  await editable.click();
  await page.evaluate(() => {
    const root = document.querySelector(
      '.playground-editor [contenteditable="true"]'
    );
    const paragraph = root?.querySelector('p');
    if (!root || !paragraph) return;
    const range = document.createRange();
    range.selectNodeContents(paragraph);
    range.collapse(false);
    const selection = getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
    root.focus();
  });
  await page.keyboard.press('Enter');
  await page.keyboard.type('/');
  const menu = page.locator('[data-editor-slash-menu]');
  try {
    await menu.waitFor({ timeout: 5000 });
  } catch (error) {
    const dump = await page.evaluate(() => ({
      text: document
        .querySelector('.playground-editor [contenteditable="true"]')
        ?.innerText?.slice(0, 240),
      active: document.activeElement?.getAttribute('aria-label'),
    }));
    throw new Error(`slash menu missing ${JSON.stringify(dump)}`, {
      cause: error,
    });
  }
  return menu;
}

async function dismissSlash(page) {
  await page.keyboard.press('Escape');
  await page.waitForTimeout(80);
}

const browser = await launchBrowser();
const page = await browser.newPage();
const errors = trackErrors(page);
const report = { checks: [], screenshots: [] };
await mkdir(artifactDir, { recursive: true });

try {
  await page.setViewportSize({ width: 1296, height: 900 });
  await prepare(page, {
    locale: 'en',
    mode: 'light',
    prefix: '',
    partial: {},
  });
  const baseline = await appearance(page);
  assert(baseline.headingSize !== '', 'default heading is measurable');
  assert(baseline.tableRadius !== '', 'default table is measurable');
  await shot(page, 'en-1296-light-default');
  report.screenshots.push('en-1296-light-default.jpg');

  const tables = ['striped', 'minimal', 'card'];
  const tableLooks = {};
  for (const table of tables) {
    await prepare(page, {
      locale: 'en',
      mode: 'light',
      prefix: '',
      partial: { tableVariant: table },
    });
    const attrs = await frameVariants(page);
    assert(attrs.table === table, `${table} table attribute ${attrs.table}`);
    const look = await appearance(page);
    tableLooks[table] = look;
    const region = page.locator('.heroui-editor-table').first();
    await region.scrollIntoViewIfNeeded();
    await shot(page, `en-1296-light-table-${table}`, region);
    report.screenshots.push(`en-1296-light-table-${table}.jpg`);
  }
  assert(
    tableLooks.striped.band !== baseline.band,
    `striped band matches default ${tableLooks.striped.band}`
  );
  assert(
    tableLooks.minimal.tableBorder !== baseline.tableBorder ||
      tableLooks.minimal.tableRadius !== baseline.tableRadius,
    'minimal table matches default chrome'
  );
  assert(
    tableLooks.card.tableRadius !== baseline.tableRadius,
    `card radius matches default ${tableLooks.card.tableRadius}`
  );
  await page.locator('.heroui-editor-table td').first().hover();
  await page.locator('[data-table-grip="row"]').waitFor();
  report.checks.push('card table hover actions remain available');

  const headings = ['editorial', 'compact'];
  for (const heading of headings) {
    await prepare(page, {
      locale: 'en',
      mode: 'light',
      prefix: '',
      partial: { headingVariant: heading },
    });
    const look = await appearance(page);
    assert(
      look.headingSize !== baseline.headingSize,
      `${heading} heading size matches default ${look.headingSize}`
    );
    const region = page.locator('.playground-editor h2').first();
    await region.scrollIntoViewIfNeeded();
    await shot(page, `en-1296-light-heading-${heading}`, region);
    report.screenshots.push(`en-1296-light-heading-${heading}.jpg`);
  }

  const bars = ['default', 'pill', 'minimal'];
  const radii = {};
  for (const selectionToolbar of bars) {
    await prepare(page, {
      locale: 'en',
      mode: 'light',
      prefix: '',
      partial: { selectionToolbarVariant: selectionToolbar },
    });
    const toolbar = await showFloating(page);
    const box = await toolbar.evaluate((node) => {
      const style = getComputedStyle(node);
      return {
        radius: style.borderRadius,
        shadow: style.boxShadow,
        variant: node.getAttribute('data-editor-variant-floating-toolbar'),
      };
    });
    assert(box.variant === selectionToolbar, `floating variant ${box.variant}`);
    radii[selectionToolbar] = box;
    await shot(page, `en-1296-light-floating-${selectionToolbar}`, toolbar);
    report.screenshots.push(`en-1296-light-floating-${selectionToolbar}.jpg`);
  }
  assert(
    radii.pill.radius !== radii.default.radius,
    `pill radius matches default ${radii.pill.radius}`
  );
  assert(
    radii.minimal.shadow !== radii.default.shadow,
    'minimal shadow matches default'
  );

  const menus = ['default', 'compact', 'spacious'];
  const widths = {};
  for (const slashMenu of menus) {
    await prepare(page, {
      locale: 'en',
      mode: 'light',
      prefix: '',
      partial: { slashMenuVariant: slashMenu },
    });
    const menu = await showSlash(page);
    const box = await menu.evaluate((node) => {
      const style = getComputedStyle(node);
      return {
        width: style.width,
        radius: style.borderRadius,
        variant: node.getAttribute('data-editor-variant-slash-menu'),
      };
    });
    assert(box.variant === slashMenu, `slash variant ${box.variant}`);
    widths[slashMenu] = box;
    await shot(page, `en-1296-light-slash-${slashMenu}`, menu);
    report.screenshots.push(`en-1296-light-slash-${slashMenu}.jpg`);
    await dismissSlash(page);
  }
  assert(
    Number.parseFloat(widths.compact.width) <
      Number.parseFloat(widths.default.width),
    `compact width ${widths.compact.width} vs ${widths.default.width}`
  );
  assert(
    Number.parseFloat(widths.spacious.width) >
      Number.parseFloat(widths.default.width),
    `spacious width ${widths.spacious.width} vs ${widths.default.width}`
  );

  const combined = {
    tableVariant: 'card',
    selectionToolbarVariant: 'pill',
    headingVariant: 'editorial',
    slashMenuVariant: 'spacious',
  };
  const matrix = [
    {
      name: 'en-1296-dark-combined',
      locale: 'en',
      prefix: '',
      mode: 'dark',
      width: 1296,
      height: 900,
    },
    {
      name: 'zh-1296-light-combined',
      locale: 'zh-CN',
      prefix: '/zh-CN',
      mode: 'light',
      width: 1296,
      height: 900,
    },
    {
      name: 'en-390-light-combined',
      locale: 'en',
      prefix: '',
      mode: 'light',
      width: 390,
      height: 844,
    },
    {
      name: 'zh-390-dark-combined',
      locale: 'zh-CN',
      prefix: '/zh-CN',
      mode: 'dark',
      width: 390,
      height: 844,
    },
  ];
  for (const item of matrix) {
    await page.setViewportSize({ width: item.width, height: item.height });
    await prepare(page, { ...item, partial: combined });
    const attrs = await frameVariants(page);
    assert(attrs.table === 'card', `${item.name} table`);
    assert(attrs.heading === 'editorial', `${item.name} heading`);
    assert(attrs.selectionToolbar === 'pill', `${item.name} toolbar`);
    assert(attrs.slashMenu === 'spacious', `${item.name} menu`);
    const lang = await page.evaluate(() => document.documentElement.lang);
    assert(
      lang === (item.locale === 'zh-CN' ? 'zh-CN' : 'en'),
      `${item.name} lang ${lang}`
    );
    await checkOverflow(page, item.name);
    await shot(page, item.name);
    report.screenshots.push(`${item.name}.jpg`);
    report.checks.push(`${item.name} no overflow`);
  }

  assert(errors.length === 0, `console errors: ${errors.join(' | ')}`);
  report.checks.push('no console errors');
  report.baseline = baseline;
  report.tableLooks = tableLooks;
  report.floating = radii;
  report.slash = widths;
  await writeFile(
    `${artifactDir}browser-validation.json`,
    JSON.stringify(report, null, 2)
  );
  process.stdout.write(
    `editor variants verified: ${report.screenshots.length} screenshots\n`
  );
} finally {
  await browser.close();
}
