import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { assert } from './support.mjs';

export const baseUrl =
  process.env.PLAYGROUND_BASE_URL ?? 'http://127.0.0.1:5273';
export const output =
  process.env.TABLE_HOVER_ARTIFACTS ??
  fileURLToPath(
    new URL('../../../../artifacts/table-hover-actions/', import.meta.url)
  );

export async function open(page, path) {
  await page.goto(baseUrl + path, { waitUntil: 'domcontentloaded' });
  await page
    .locator('.playground-editor [role="textbox"]')
    .waitFor({ timeout: 20000 });
  await page.evaluate(() => document.fonts?.ready);
  await page.waitForTimeout(260);
}

export async function snapshot(page) {
  return page.evaluate(() => {
    const container = document.querySelector(
      '.playground-editor [data-editor-scroll]:not([role="toolbar"])'
    );
    const table = document.querySelector('.playground-editor table');
    const wrapper = table.parentElement;
    const cell = document.querySelector('.playground-editor td');
    const box = (el) => {
      const r = el.getBoundingClientRect();
      return {
        x: r.x,
        y: r.y,
        right: r.right,
        bottom: r.bottom,
        width: r.width,
        height: r.height,
      };
    };
    const textRects = [];
    for (const node of table.querySelectorAll('td, th')) {
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const rect of range.getClientRects()) {
        if (rect.width > 0 && rect.height > 0)
          textRects.push(box({ getBoundingClientRect: () => rect }));
      }
    }
    return {
      container: box(container),
      table: box(table),
      wrapper: box(wrapper),
      wrapperMarginTop: Number.parseFloat(getComputedStyle(wrapper).marginTop),
      cell: box(cell),
      coarse: window.matchMedia('(pointer: coarse)').matches,
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
      scrollWidth: container.scrollWidth,
      clientWidth: container.clientWidth,
      rows: table.rows.length,
      columns: table.rows[0].cells.length,
      textRects,
      overlays: [
        ...document.querySelectorAll('[data-table-hover-actions]'),
      ].map((el) => {
        const r = el.getBoundingClientRect();
        return {
          role: el.dataset.tableHoverActions,
          x: r.x,
          y: r.y,
          right: r.right,
          bottom: r.bottom,
          width: r.width,
          height: r.height,
        };
      }),
      buttons: [
        ...document.querySelectorAll('[data-table-hover-actions] button'),
      ].map((button) => {
        const visual = button.querySelector('[data-table-hover-visual]');
        return {
          label: button.getAttribute('aria-label'),
          hit: box(button),
          visual: box(visual),
          radius: getComputedStyle(button).borderRadius,
          visualRadius: getComputedStyle(visual).borderRadius,
        };
      }),
    };
  });
}

export function overlaps(a, b, tolerance = 0.5) {
  return (
    a.x < b.right - tolerance &&
    a.right > b.x + tolerance &&
    a.y < b.bottom - tolerance &&
    a.bottom > b.y + tolerance
  );
}

export function overlay(state, role) {
  return state.overlays.find((item) => item.role === role);
}

function assertButtonMetrics(state, button, label) {
  if (state.coarse) {
    assert(
      button.hit.width >= 44 && button.hit.height >= 44,
      `${label}: ${button.label} has a 44px touch target`
    );
  } else {
    assert(
      Math.abs(button.hit.width - 20) < 0.6 &&
        Math.abs(button.hit.height - 20) < 0.6,
      `${label}: ${button.label} stays compact on desktop`
    );
  }
  assert(
    button.visual.width >= 20 &&
      button.visual.width <= 24 &&
      button.visual.height >= 20 &&
      button.visual.height <= 24,
    `${label}: ${button.label} visual stays compact`
  );
  assert(
    button.radius === button.visualRadius && button.visualRadius.length > 0,
    `${label}: ${button.label} keeps a consistent rounded-md shape`
  );
  assert(
    !state.textRects.some((text) => overlaps(button.hit, text)),
    `${label}: ${button.label} hit area never covers cell text`
  );
  assert(
    !overlaps(button.visual, state.table),
    `${label}: ${button.label} visual sits outside the table border`
  );
  assert(
    button.hit.x >= -0.5 && button.hit.right <= state.viewportWidth + 0.5,
    `${label}: ${button.label} hit area fits viewport width`
  );
}

export function assertControlsFit(state, label) {
  const row = overlay(state, 'row');
  const column = overlay(state, 'column');
  assert(row && column, `${label}: both rails render`);
  assert(state.overlays.length === 2, `${label}: only row and column rails`);
  assert(state.buttons.length === 4, `${label}: four hover buttons render`);
  assert(
    state.wrapperMarginTop >= (state.coarse ? 56 : 28),
    `${label}: table reserves space above for the column rail`
  );
  assert(
    row.right <= state.viewportWidth + 1 && row.x >= -1,
    `${label}: row rail fits viewport`
  );
  assert(
    column.x >= -1 && column.right <= state.viewportWidth + 1,
    `${label}: column rail fits viewport`
  );
  assert(
    row.y >= -1 && row.bottom <= state.viewportHeight + 1,
    `${label}: row rail vertically inside viewport`
  );
  assert(
    column.y >= -1 && column.bottom <= state.viewportHeight + 1,
    `${label}: column rail vertically inside viewport`
  );
  for (const button of state.buttons) assertButtonMetrics(state, button, label);
  assert(
    column.y >= state.wrapper.y - state.wrapperMarginTop + 2 &&
      column.bottom <= state.table.y - 1,
    `${label}: column rail sits in the reserved margin above the table`
  );
  for (const button of state.buttons.slice(0, 2)) {
    assert(
      button.visual.x >= state.table.right + 4 - 0.5,
      `${label}: ${button.label} visual clears the table border by 4px`
    );
  }
  for (const button of state.buttons.slice(2)) {
    assert(
      button.visual.bottom <= state.table.y - 4 + 0.5,
      `${label}: ${button.label} visual clears the table border by 4px`
    );
  }
}

export async function hoverFirstCell(page) {
  const bodyCell = page.locator('.playground-editor td').first();
  const cell = (await bodyCell.count())
    ? bodyCell
    : page.locator('.playground-editor th').first();
  await cell.scrollIntoViewIfNeeded();
  const box = await cell.boundingBox();
  await page.mouse.move(box.x + box.width / 2 - 3, box.y + box.height / 2 - 2);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(180);
}

export async function shot(page, name) {
  await page.screenshot({
    path: `${output}${name}.jpg`,
    type: 'jpeg',
    quality: 76,
  });
}

export async function saveReport(report) {
  await mkdir(output, { recursive: true });
  await writeFile(
    `${output}verification.json`,
    JSON.stringify(report, null, 2)
  );
}
