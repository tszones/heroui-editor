import { mkdirSync } from 'node:fs';
import { launchBrowser } from './support.mjs';

/**
 * Real-browser check for list numbers: the block menu, the right-click menu,
 * typing, the keyboard, a phone, and HTML there and back.
 *   BASE_URL=http://localhost:5433 node tests/e2e/list-numbering-flow.mjs
 */
const base = process.env.BASE_URL ?? 'http://localhost:5173';
const shots = process.env.SHOTS;
if (shots) mkdirSync(shots, { recursive: true });
const failures = [];
const browser = await launchBrowser();

async function open(name, { path = '', touch = false, scheme = 'light' } = {}) {
  const context = await browser.newContext({
    viewport: touch
      ? { width: 390, height: 844 }
      : { width: 1280, height: 900 },
    hasTouch: touch,
    colorScheme: scheme,
  });
  const page = await context.newPage();
  page.on('pageerror', (error) => failures.push(`${name}: ${error.message}`));
  await page.addInitScript(
    (mode) => localStorage.setItem('heroui-editor-mode', mode),
    scheme
  );
  await page.goto(`${base}${path}/examples/list-numbering`);
  const editor = page.locator('[data-lexical-editor]').first();
  await editor.locator('ol').first().waitFor({ timeout: 60_000 });
  await editor.scrollIntoViewIfNeeded();
  const lists = () =>
    editor
      .locator(':scope > ol')
      .evaluateAll((all) =>
        all.map((list) => [
          list.getAttribute('type') ?? '1',
          list.start,
          getComputedStyle(list).listStyleType,
          list.children.length,
        ])
      );
  const check = async (what, read, expected) => {
    const wanted = JSON.stringify(expected);
    let actual = '';
    for (let tries = 0; tries < 40 && actual !== wanted; tries++) {
      if (tries) await page.waitForTimeout(100);
      actual = JSON.stringify(await read());
    }
    if (actual !== wanted)
      failures.push(`${name}: ${what}: ${actual}, expected ${wanted}`);
  };
  const shot = async (label) => {
    if (!shots) return;
    await page.waitForTimeout(400); // The panel has finished opening.
    await page.screenshot({ path: `${shots}/${name}-${label}.png` });
  };
  return { context, page, editor, lists, check, shot };
}

const settings = (page) =>
  page.getByRole('dialog', { name: /List numbering|编号设置/ });
const menuItem = (page) =>
  page.getByRole('menuitem', { name: /List numbering|编号设置/ });

async function mouse() {
  const t = await open('mouse');
  const { page, editor, lists, check } = t;
  await check('seed', lists, [
    ['a', 1, 'lower-alpha', 2],
    ['a', 3, 'lower-alpha', 2],
  ]);
  await editor
    .locator('ol')
    .nth(1)
    .locator('li')
    .first()
    .click({ button: 'right' });
  await menuItem(page).click();
  const panel = settings(page);
  await panel.waitFor();
  await t.shot('settings');
  await check('continued', () => panel.getByRole('switch').isChecked(), true);
  await panel.getByRole('radio', { name: 'Uppercase Roman numerals' }).click();
  await check('style', lists, [
    ['a', 1, 'lower-alpha', 2],
    ['I', 3, 'upper-roman', 2],
  ]);
  await panel.getByText(/Continue previous list/).click();
  await check('no longer continued', async () => (await lists())[1][1], 1);
  const start = panel.getByRole('textbox');
  await start.fill('7');
  await start.press('Enter');
  await check('start', async () => (await lists())[1][1], 7);
  await page.keyboard.press('Escape');
  await panel.waitFor({ state: 'detached' });
  await check(
    'focus returns',
    () => editor.evaluate((root) => root === document.activeElement),
    true
  );
  await editor.locator('p').first().click({ button: 'right' });
  await page.getByRole('menuitem').first().waitFor();
  await check('paragraphs have no entry', () => menuItem(page).count(), 0);
  await t.context.close();
}

async function keyboard() {
  const t = await open('keyboard', { scheme: 'dark' });
  const { page, editor, lists, check } = t;
  await editor.locator('ol').first().locator('li').last().click();
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  await page.keyboard.type('Tighten the screws');
  await check('the next list follows', lists, [
    ['a', 1, 'lower-alpha', 3],
    ['a', 4, 'lower-alpha', 2],
  ]);
  // Slow typing takes more than one step.
  for (let step = 0; step < 8 && (await lists())[0][3] > 2; step++)
    await page.keyboard.press('Control+z');
  await check('undo', async () => (await lists())[1][1], 3);
  await editor.locator('ol').first().locator('li').first().click();
  await page.keyboard.press('Control+Slash');
  await menuItem(page).waitFor();
  await page.keyboard.type('numbering');
  await page.keyboard.press('Enter');
  await settings(page).waitFor();
  await t.shot('settings');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Escape');
  await settings(page).waitFor({ state: 'detached' });

  await editor.locator('ol').nth(1).locator('li').last().click();
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await page.keyboard.type('End of the steps');
  await page.keyboard.press('Enter');
  await page.keyboard.type('i. Roman');
  await check('typing i.', async () => (await lists()).at(-1), [
    'i',
    1,
    'lower-roman',
    1,
  ]);
  await t.context.close();
}

async function phone() {
  const t = await open('phone', {
    path: '/zh-CN',
    touch: true,
    scheme: 'dark',
  });
  const { page, editor, lists, check } = t;
  await editor.locator('ol').first().locator('li').first().tap();
  await page.getByRole('button', { name: /^(Block actions|块操作)$/ }).tap();
  await menuItem(page).tap();
  const panel = settings(page);
  await panel.waitFor();
  await panel.getByRole('radio', { name: '小写罗马数字' }).tap();
  await check('style', async () => (await lists())[0][0], 'i');
  await t.shot('settings');
  const box = await panel.boundingBox();
  if (!box || box.x < 0 || box.x + box.width > 390)
    failures.push(
      `phone: the settings leave the screen: ${JSON.stringify(box)}`
    );
  await t.context.close();
}

/** Block styles that draw the numbers themselves draw the letters too. */
async function drawnNumbers() {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  page.on('pageerror', (error) => failures.push(`styles: ${error.message}`));
  await page.goto(`${base}/components`);
  for (const style of ['number-steps', 'number-cards']) {
    // A card loads its editor when it scrolls into view.
    const card = page.locator(`.style-card[data-style="${style}"]`);
    await card.scrollIntoViewIfNeeded({ timeout: 45_000 });
    const list = card.locator('ol').first();
    await list.waitFor();
    const drawn = await list.evaluate((element) => {
      const content = () =>
        getComputedStyle(element.querySelector('li:not([role])'), '::before')
          .content;
      const before = content();
      element.dataset.numbering = 'lower-alpha';
      return [before, content()];
    });
    if (/alpha/.test(drawn[0]) || !/lower-alpha/.test(drawn[1]))
      failures.push(`${style}: ${drawn}`);
    if (shots) await list.screenshot({ path: `${shots}/${style}.png` });
  }
  await page.close();
}

for (const flow of [mouse, keyboard, phone, drawnNumbers]) {
  await flow().catch((error) =>
    failures.push(`${flow.name}: ${error.message}`)
  );
  console.log(flow.name, 'done');
}
await browser.close();
if (failures.length) {
  console.error(failures.join('\n'));
  process.exit(1);
}
console.log('ok');
