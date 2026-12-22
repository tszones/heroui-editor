/**
 * What a visitor does on the components page: each check failed on the first
 * release of that page.
 * BASE_URL=http://localhost:5463 node tests/e2e/components-use.mjs
 */
import { assert, launchBrowser } from './support.mjs';

const base = process.env.BASE_URL ?? 'http://127.0.0.1:5273';
const phone = {
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
};
const desktop = { viewport: { width: 1440, height: 900 } };

const blocks = (card) =>
  card.evaluate((element) =>
    [...element.querySelector('.style-document').children]
      .map((block) => `${block.tagName} ${block.textContent}`)
      .join('\n')
  );
const inText = (page) =>
  page.evaluate(() => document.activeElement?.isContentEditable ?? false);

/** Scrolls to a style and waits until its editor is ready. */
async function show(page, id, top = 90) {
  const card = page.locator(`.style-grid [data-style="${id}"]`);
  await card.waitFor();
  await card.evaluate((element, offset) => {
    window.scrollTo(
      0,
      element.getBoundingClientRect().top + window.scrollY - offset
    );
  }, top);
  await card.locator('[data-lexical-editor]').waitFor();
  await page.waitForTimeout(900);
  return card;
}

const checks = {
  async 'typing after a press on the palette search filters it'(page) {
    const card = await show(page, 'slash-menu-palette');
    await card.getByText('Search blocks').click();
    assert(await inText(page), 'the text has focus');
    await page.keyboard.type('tab', { delay: 40 });
    await page.waitForTimeout(250);
    const [first] = await card.getByRole('option').allTextContents();
    assert(first?.startsWith('Table'), `first option is ${first}`);
  },
  async 'closing an open menu keeps the words selected'(page) {
    const card = await show(page, 'block-menu-list');
    const trigger = card.locator('.style-open-bar button').first();
    await trigger.click();
    await page.waitForTimeout(400);
    assert(await trigger.isVisible(), 'the toolbar is still there');
    const words = await page.evaluate(() => String(getSelection()));
    assert(words === 'design team', `selected “${words}”`);
  },
  async 'open slash menus leave the rest of the page selectable'(page) {
    await show(page, 'slash-menu-list', 200);
    const heading = page.locator('.style-grid[data-group="slashMenus"] h3');
    const { x, y, width, height } = await heading.first().boundingBox();
    await page.mouse.dblclick(x + width / 4, y + height / 2);
    const words = await page.evaluate(() => String(getSelection()).trim());
    assert(words === 'Plain', `selected “${words}”`);
  },
  async 'toolbars work before anyone clicked into the text'(page) {
    const card = await show(page, 'toolbar-labeled');
    await card.getByRole('button', { name: 'Heading 2', exact: true }).click();
    await page.waitForTimeout(250);
    const [first] = (await blocks(card)).split('\n');
    assert(first.startsWith('H2'), `first block is ${first}`);
    assert(await inText(page), 'typing goes on in the text');
  },
  async 'the minimal toolbar keeps keyboard focus when it expands'(page) {
    const card = await show(page, 'selection-toolbar-minimal');
    await card.locator('[role="toolbar"] button').focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(250);
    const label = await page.evaluate(() =>
      document.activeElement.getAttribute('aria-label')
    );
    assert(label === 'Bold', `focus is on ${label}`);
  },
  async 'an open menu stays while its words scroll away'(page) {
    const card = await show(page, 'block-menu-search');
    await page.mouse.move(20, 450);
    await page.mouse.wheel(0, 240);
    await page.waitForTimeout(500);
    assert(await card.locator('.style-open-menu').isVisible(), 'menu shows');
  },
  async 'toolbars at the top keep the round corners of the sheet'(page) {
    const card = await show(page, 'toolbar-full');
    const covered = await card.evaluate((element) => {
      const { left, top } = element.getBoundingClientRect();
      const hit = document.elementFromPoint(left + 3, top + 3);
      return Boolean(hit?.closest('.style-card'));
    });
    assert(!covered, 'the corner is empty');
  },
  async 'code, command and usage are visible before copying'(page) {
    const card = await show(page, 'slash-menu-grid');
    await card.getByRole('button', { name: /code/i }).click();
    const dialog = page.getByRole('dialog', { name: /Icon tiles/ });
    await dialog.waitFor({ timeout: 15_000 });
    const text = await dialog.innerText();
    for (const part of [
      '/r/slash-menu-grid.json',
      'slashMenu={<GridSlashMenu />}',
      'export function GridSlashMenu',
    ])
      assert(text.includes(part), part);
  },
  async 'block styles and panels come with their usage'(page) {
    const examples = {
      'table-lines': 'blockStyles={{ table: [linesTable] }}',
      'find-dock': 'findPanel={<FindDock />}',
      'comment-margin': '<CommentMargin />',
    };
    for (const [id, usage] of Object.entries(examples)) {
      const card = await show(page, id);
      await card.locator('.style-actions button').first().click();
      const dialog = page.getByRole('dialog');
      // The dialog loads on the first press, while every check has a page open.
      await dialog.waitFor({ timeout: 15_000 }).catch(() => {
        throw new Error(`${id}: no dialog after 15 s`);
      });
      assert((await dialog.innerText()).includes(usage), id);
      await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'detached' });
    }
  },
  async 'the caret leaves a table that shows its totals'(page) {
    const card = await show(page, 'table-grid');
    await card.locator('td').last().click();
    await page.keyboard.press('ArrowDown');
    await page.waitForTimeout(150);
    await page.keyboard.type('below');
    await page.waitForTimeout(250);
    assert(!(await card.locator('table').innerText()).includes('below'));
    assert((await blocks(card)).includes('below'), 'typed below the table');
  },
  async 'a table that is the whole document survives cut and paste'(page) {
    const card = await show(page, 'table-zebra');
    await card.locator('td').first().click();
    const before = await card.locator('table').innerText();
    for (let press = 0; press < 3; press += 1)
      await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.press('ControlOrMeta+x');
    await page.waitForTimeout(250);
    assert((await card.locator('table').count()) === 0, 'the table was cut');
    await page.keyboard.press('ControlOrMeta+v');
    await page.waitForTimeout(400);
    assert((await card.locator('table').innerText()) === before, 'same table');
  },
  async 'styles open from a title field and follow the arrow keys'(page) {
    const card = await show(page, 'code-filename');
    await card.locator('input').last().focus();
    await page.keyboard.press('Alt+F10');
    const panel = page.locator('[data-block-style-panel]');
    await panel.waitFor({ timeout: 3000 });
    await page.waitForTimeout(400);
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Space');
    await page.waitForTimeout(400);
    assert(await panel.isVisible(), 'the panel stays open');
    const chosen = await panel
      .getByRole('radio', { checked: true })
      .innerText();
    assert(chosen === 'Tabs', `chose ${chosen}`);
  },
  async 'the link shortcut moves to the address field'(page) {
    const card = await show(page, 'link-picker');
    await card.locator('.style-document p').first().dblclick();
    await page.keyboard.press('ControlOrMeta+k');
    await page.waitForTimeout(400);
    assert(!(await inText(page)), 'typing would replace the selected word');
  },
  async 'undo leaves the sample comments alone'(page) {
    const card = await show(page, 'comment-margin');
    await card.locator('.style-document p').first().click();
    for (let press = 0; press < 3; press += 1)
      await page.keyboard.press('ControlOrMeta+z');
    await page.waitForTimeout(250);
    const marks = await card.locator('[data-heroui-comment-id]').count();
    assert(marks === 3, `${marks} marked words`);
  },
  async 'every group is one press away'(page) {
    await page
      .locator('.style-jump a[href="#toolbars"]')
      .click({ timeout: 45_000 });
    await page.waitForTimeout(700);
    const heading = page.getByRole('heading', {
      name: 'Toolbars',
      exact: true,
    });
    const { y } = await heading.boundingBox();
    assert(y > 70 && y < 300, `heading at ${y}`);
  },
};

const phoneChecks = {
  async 'cards are ready before a reader scrolls to them'(page) {
    await page.locator('.style-card-hero [contenteditable="true"]').waitFor();
    await page.waitForTimeout(1500);
    let empty = 0;
    for (let swipe = 0; swipe < 8; swipe += 1) {
      await page.evaluate(() => window.scrollBy(0, window.innerHeight * 0.6));
      await page.waitForTimeout(150);
      empty += await page.locator('.style-grid .style-card').evaluateAll(
        (cards) =>
          cards.filter((card) => {
            const { top, bottom } = card.getBoundingClientRect();
            const isSeen = top < window.innerHeight - 80 && bottom > 80;
            return isSeen && !card.querySelector('[contenteditable]');
          }).length
      );
      await page.waitForTimeout(900);
    }
    assert(empty === 0, `${empty} empty cards`);
  },
  async 'the side rail stays inside its sheet on a phone'(page) {
    const card = await show(page, 'selection-toolbar-side-rail');
    const over = await card.evaluate((element) => {
      const stage = element.querySelector('.style-stage');
      const rail = element.querySelector('[role="toolbar"]');
      return (
        rail.getBoundingClientRect().bottom -
        stage.getBoundingClientRect().bottom
      );
    });
    assert(over <= 0, `${over}px below the sheet`);
  },
};

const browser = await launchBrowser();
let failed = 0;
async function run([name, check], options) {
  const context = await browser.newContext(options);
  const page = await context.newPage();
  try {
    await page.goto(`${base}/components`);
    await check(page);
    console.log('PASS', name);
  } catch (error) {
    failed += 1;
    console.log('FAIL', name, '-', error.message.split('\n')[0]);
  }
  await context.close();
}
await Promise.all([
  ...Object.entries(checks).map((entry) => run(entry, desktop)),
  ...Object.entries(phoneChecks).map((entry) => run(entry, phone)),
]);
await browser.close();
process.exitCode = failed ? 1 : 0;
