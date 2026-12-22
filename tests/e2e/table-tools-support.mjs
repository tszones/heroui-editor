import { fileURLToPath } from 'node:url';
import { launchBrowser, trackErrors } from './support.mjs';

export const base = process.env.BASE_URL ?? 'http://127.0.0.1:5443';
const fixture = fileURLToPath(new URL('./table-fixture.html', import.meta.url));
/** `chromium`, `firefox` or `webkit`. */
export const engine = process.env.BROWSER ?? 'chromium';

export async function launchEngine() {
  if (engine === 'chromium') return launchBrowser();
  const playwright = await import('playwright');
  return playwright[engine].launch();
}

export function assertEqual(actual, expected, message) {
  const [left, right] = [actual, expected].map((value) =>
    JSON.stringify(value)
  );
  if (left !== right)
    throw new Error(`${message}: got ${left}, expected ${right}`);
}

/** Opens the table fixture. `query` is described in `table-fixture.mjs`. */
export async function openTables(browser, { query = {}, ...options } = {}) {
  const context = await browser.newContext({
    viewport: { width: 1100, height: 760 },
    ...options,
  });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  const errors = trackErrors(page);
  const load = async (more = {}) => {
    const search = new URLSearchParams({ ...query, ...more });
    await page.goto(`${base}/@fs${fixture}?${search}`, { timeout: 60000 });
    await page.waitForFunction(() => window.tables?.editors[0], null, {
      timeout: 60000,
    });
    await page.locator('[role=textbox] table').first().waitFor();
    await page.evaluate(() => document.fonts?.ready);
  };
  await load();
  return { context, page, errors, load };
}

/** Lets the editor draw what the last step changed. */
export const settle = (page) =>
  page.evaluate(
    () =>
      new Promise((done) =>
        requestAnimationFrame(() => requestAnimationFrame(done))
      )
  );

export const read = (page, index = 0) =>
  page.evaluate((at) => window.tables.read(at), index);
export const saved = (page, index = 0) =>
  page.evaluate((at) => window.tables.saved(at), index);
export async function undo(page, times = 1) {
  for (let i = 0; i < times; i++) {
    await page.evaluate(() => window.tables.undo());
    await settle(page);
  }
}

const cellAt = (page, text) =>
  page.locator('[role=textbox] :is(td, th)').filter({ hasText: text }).first();

export const boxOf = (page, text) => cellAt(page, text).boundingBox();

/** Puts the pointer on a cell. `across` and `down` are shares of its size. */
export async function hover(page, text, across = 0.5, down = 0.5) {
  const { x, y, width, height } = await boxOf(page, text);
  await page.mouse.move(x + width * across, y + height * down);
  await settle(page);
}

export async function click(page, text) {
  await cellAt(page, text).click();
  await settle(page);
}

/** Column edges on the screen, from left to right. */
export const edges = (page, index = 0) =>
  page.evaluate((at) => {
    const table = document.querySelectorAll('[role=textbox] table')[at];
    const found = new Set();
    for (const cell of table.querySelectorAll('td, th')) {
      const { left, right } = cell.getBoundingClientRect();
      found.add(Math.round(left * 10) / 10).add(Math.round(right * 10) / 10);
    }
    return [...found].sort((a, b) => a - b);
  }, index);

/** Presses at a point, visits the others, and stays pressed. */
export async function press(page, from, ...through) {
  await page.mouse.move(from.x, from.y);
  await settle(page);
  await page.mouse.down();
  for (const point of through) {
    await page.mouse.move(point.x, point.y, { steps: 4 });
    await settle(page);
  }
}

export const grip = (page, axis) => page.locator(`[data-table-grip=${axis}]`);

export async function gripCenter(page, axis) {
  const { x, y, width, height } = await grip(page, axis).boundingBox();
  return { x: x + width / 2, y: y + height / 2 };
}

/** Opens the menu of the row or column under a cell. */
export async function openGrip(page, text, axis) {
  await hover(page, text);
  await grip(page, axis).getByRole('button').click();
  await page.getByRole('menu').first().waitFor();
}

export async function choose(page, ...names) {
  for (const name of names) {
    await page
      .getByRole(/^menuitem/, { name })
      .first()
      .waitFor()
      .catch(() => {});
    await page
      .locator('[role^=menuitem]')
      .filter({ hasText: name })
      .last()
      .click();
    await settle(page);
  }
}
