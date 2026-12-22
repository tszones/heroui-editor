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
  await card.locator('[contenteditable="true"]').waitFor();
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
    await dialog.waitFor({ timeout: 4000 });
    const text = await dialog.innerText();
    for (const part of [
      '/r/slash-menu-grid.json',
      'slashMenu={<GridSlashMenu />}',
      'export function GridSlashMenu',
    ])
      assert(text.includes(part), part);
  },
  async 'every group is one press away'(page) {
    await page
      .locator('.style-jump a[href="#toolbars"]')
      .click({ timeout: 15000 });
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
