import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { assert } from './support.mjs';

export const baseUrl =
  process.env.PLAYGROUND_BASE_URL ?? 'http://127.0.0.1:5273';
export const output =
  process.env.CODE_TABLE_CONFIG_ARTIFACTS ??
  fileURLToPath(
    new URL('../../../../artifacts/code-table-config/', import.meta.url)
  );

export async function open(page, path) {
  await page.goto(path.startsWith('http') ? path : baseUrl + path, {
    waitUntil: 'domcontentloaded',
  });
  await page
    .locator('.playground-editor [role="textbox"]')
    .waitFor({ timeout: 20000 });
  await page.evaluate(() => document.fonts?.ready);
  await page.waitForTimeout(320);
}

export async function shot(page, name) {
  await page.screenshot({
    path: `${output}${name}.jpg`,
    type: 'jpeg',
    quality: 78,
  });
}

export async function toggleSwitch(page, name, checked) {
  const control = page.getByRole('switch', { name, exact: true });
  if ((await control.isChecked()) === checked) return;
  await control.focus();
  await page.keyboard.press('Space');
  await page.waitForTimeout(180);
}

export async function codeState(page) {
  return page.evaluate(() => {
    const el = document.querySelector(
      '.playground-editor code.heroui-code-block'
    );
    if (!el) return null;
    const style = getComputedStyle(el);
    el.scrollLeft = 120;
    return {
      whiteSpace: style.whiteSpace,
      overflowX: style.overflowX,
      overflowWrap: style.overflowWrap,
      scrollWidth: el.scrollWidth,
      clientWidth: el.clientWidth,
      scrollLeft: el.scrollLeft,
      spans: el.querySelectorAll('span').length,
      copyButtons: document.querySelectorAll(
        '.playground-editor [data-code-header] button[aria-label="Copy code"]'
      ).length,
      pageOverflow:
        document.documentElement.scrollWidth > window.innerWidth + 1,
    };
  });
}

export async function readExport(page) {
  const blocks = page.locator('.playground-export-block');
  const json = JSON.parse(await blocks.nth(0).locator('code').innerText());
  const code = await blocks.nth(1).locator('code').innerText();
  return { json, code };
}

export async function hoverFirstCell(page) {
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(80);
  const cell = page.locator('.playground-editor td').first();
  await cell.scrollIntoViewIfNeeded();
  const box = await cell.boundingBox();
  await page.mouse.move(box.x + box.width / 2 - 3, box.y + box.height / 2 - 2);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(220);
}

export async function tableInfo(page) {
  return page.evaluate(() => {
    const table = document.querySelector('.playground-editor table');
    return {
      exists: Boolean(table),
      columns: table?.rows[0]?.cells.length ?? 0,
      rows: table?.rows.length ?? 0,
      overlays: document.querySelectorAll('[data-table-grip]').length,
      // The search field of a menu has the focus, and drives the menu below it.
      activeInMenu: Boolean(
        document.activeElement
          ?.closest('[role="dialog"]')
          ?.querySelector('[role="menu"]')
      ),
      activeInEditor: Boolean(
        document.activeElement?.closest('[contenteditable="true"]')
      ),
      dialogs: document.querySelectorAll('[role="alertdialog"]').length,
      menus: document.querySelectorAll('[role="menu"]').length,
    };
  });
}

/** Opens the menu of the first column by its handle. */
export async function openColumnMenu(page, name = 'Actions for column 1') {
  await hoverFirstCell(page);
  const handle = page.getByRole('button', { name, exact: true });
  assert((await handle.count()) === 1, `the column has a handle: ${name}`);
  await handle.click();
  await page.getByRole('menu').first().waitFor({ timeout: 4000 });
  await page.waitForTimeout(180);
}

export async function expectColumns(page, columns, message) {
  await page.waitForTimeout(300);
  const table = await tableInfo(page);
  assert(
    table.dialogs === 0 && table.menus === 0 && table.columns === columns,
    `${message} (${JSON.stringify(table)})`
  );
}

export async function saveReport(report) {
  await mkdir(output, { recursive: true });
  await writeFile(
    `${output}verification.json`,
    JSON.stringify(report, null, 2)
  );
}
