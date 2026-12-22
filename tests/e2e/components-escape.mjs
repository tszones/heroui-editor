/**
 * Every panel a component style opens must close with one Escape.
 * BASE_URL=http://localhost:5293 node tests/e2e/components-escape.mjs
 */
import { assert, launchBrowser, trackErrors } from './support.mjs';

const base = process.env.BASE_URL ?? 'http://localhost:5293';
const popups = '[role="menu"], [role="dialog"], [role="listbox"]';

const openPanels = (page) =>
  page.evaluate(
    (selector) =>
      [...document.querySelectorAll(selector)].filter(
        (panel) => !panel.closest('.style-stage') && panel.checkVisibility()
      ).length,
    popups
  );

/** Waits for a busy computer, but presses no key twice. */
async function until(check) {
  for (let tries = 0; tries < 30; tries += 1) {
    if (await check()) return true;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  return false;
}

/** Presses each trigger with the keyboard, then Escape once. */
async function checkTriggers(page, card, id) {
  const triggers = card.locator(
    '[aria-haspopup]:visible, [aria-expanded]:visible'
  );
  const count = await triggers.count();
  const expanded = card.locator('[aria-expanded="true"]');
  const names = [];
  for (let index = 0; index < count; index += 1) {
    const trigger = triggers.nth(index);
    if (await trigger.isDisabled()) continue;
    const name = await trigger.getAttribute('aria-label');
    await trigger.focus();
    await page.keyboard.press('Enter');
    const opened = await until(async () => (await expanded.count()) === 1);
    assert(opened, `${id}: ${name} did not open`);
    await page.waitForTimeout(200);
    await page.keyboard.press('Escape');
    const closed = await until(
      async () => (await expanded.count()) + (await openPanels(page)) === 0
    );
    assert(closed, `${id}: ${name} ignored Escape`);
    // Focus is back on the trigger or in the text before the next one opens.
    await page.waitForTimeout(320);
    names.push(name);
  }
  return names;
}

/** These start open inside the sheet; closed once, the trigger opens a popover. */
async function checkBlockMenu(page, card, id) {
  const panel = card.locator('.style-open-menu');
  await panel
    .locator('button, [role^="menuitem"], [role="option"]')
    .first()
    .focus();
  await page.keyboard.press('Escape');
  await page.waitForTimeout(100);
  assert((await panel.count()) === 0, `${id}: open panel ignored Escape`);
  return checkTriggers(page, card, id);
}

async function checkSlashMenu(page, card, id) {
  const menu = card.locator('[data-editor-slash-popover]');
  await menu.waitFor();
  await card.locator('[data-lexical-editor]').focus();
  await page.keyboard.press('Escape');
  await page.waitForTimeout(100);
  assert((await menu.count()) === 0, `${id}: slash menu ignored Escape`);
  return ['slash'];
}

/** One Escape leaves a panel and goes back to the text. */
async function checkPanel(page, card, id) {
  const panel = card.locator(
    '[data-editor-panel]:visible, [data-editor-overlay]:visible, [data-editor-image-toolbar]:visible'
  );
  await panel.first().waitFor();
  const control = panel.first().locator('button:visible, input:visible');
  await ((await control.count()) ? control : panel).first().focus();
  await page.keyboard.press('Escape');
  const isBack = await until(() =>
    card
      .locator('[data-lexical-editor]')
      .evaluate((text) => text.contains(document.activeElement))
  );
  assert(isBack, `${id}: Escape did not return to the text`);
  return ['panel'];
}

const checkColors = async (page, card, id) =>
  (await card.locator('.style-open-menu').count())
    ? checkBlockMenu(page, card, id)
    : checkTriggers(page, card, id);

const checks = {
  mentions: checkSlashMenu,
  emojis: checkSlashMenu,
  colors: checkColors,
  imagePanels: checkPanel,
  uploads: checkPanel,
  statuses: checkPanel,
  emptyPanels: checkPanel,
  links: checkPanel,
  findPanels: checkPanel,
  outlines: checkPanel,
  commentPanels: checkPanel,
  selectionToolbars: checkTriggers,
  blockMenus: checkBlockMenu,
  slashMenus: checkSlashMenu,
  toolbars: checkTriggers,
};

/** Checks every second style of a group, so two pages share the work. */
async function checkGroup(browser, group, start) {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  const errors = trackErrors(page);
  await page.goto(`${base}/components`);
  const cards = page.locator(`[data-group="${group}"] .style-card`);
  await cards.first().waitFor();
  const count = await cards.count();
  for (let index = start; index < count; index += 2) {
    const card = cards.nth(index);
    const id = await card.getAttribute('data-style');
    await card.scrollIntoViewIfNeeded();
    await card.locator('[data-lexical-editor]').waitFor();
    await page.waitForTimeout(500);
    const check = checks[group];
    const names = await check(page, card, id);
    console.log(id, names.length, names.join(' | '));
  }
  assert(errors.length === 0, errors.join('\n'));
  await page.close();
  return Math.ceil((count - start) / 2);
}

const browser = await launchBrowser();
try {
  const queue = Object.keys(checks).flatMap((group) =>
    [0, 1].map((start) => [group, start])
  );
  const counts = [];
  const worker = async () => {
    for (let next = queue.shift(); next; next = queue.shift())
      counts.push(await checkGroup(browser, ...next));
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  const total = counts.reduce((sum, count) => sum + count, 0);
  assert(total >= 58, `expected 58 styles, found ${total}`);
  console.log(`components-escape: ${total} styles passed`);
} finally {
  await browser.close();
}
