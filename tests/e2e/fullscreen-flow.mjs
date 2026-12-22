/**
 * Full window writing on a page with a sticky header and a transformed card.
 * BASE_URL=http://localhost:5433 node tests/e2e/fullscreen-flow.mjs
 */
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { assert, launchBrowser, trackErrors } from './support.mjs';

const base = process.env.BASE_URL ?? 'http://127.0.0.1:5273';
const shots = process.env.SHOTS;
if (shots) mkdirSync(shots, { recursive: true });
const fixture =
  '/@fs' + fileURLToPath(new URL('./fullscreen-fixture.html', import.meta.url));

async function open(browser, query, options = {}) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    ...options,
  });
  const page = await context.newPage();
  page.setDefaultTimeout(8_000);
  const errors = trackErrors(page);
  await page.goto(`${base}${fixture}?${query}`);
  const editor = page.locator('[contenteditable]').first();
  await editor.waitFor({ timeout: 45_000 });
  await page.waitForTimeout(500);
  const shot = async (name) =>
    shots && page.screenshot({ path: `${shots}/${name}.png` });
  return { context, page, editor, errors, shot };
}

const enter = (page) =>
  page.getByRole('button', { name: 'Full screen', exact: true });
const exit = (page) => page.getByRole('button', { name: 'Exit full screen' });
const isFull = (page) =>
  page.evaluate(() => !!document.querySelector('[data-fullscreen]'));
const box = (page) =>
  page.evaluate(() => {
    const { left, top, width, height } = document
      .querySelector('[data-editor-frame]')
      .getBoundingClientRect();
    return [left, top, width, height].map(Math.round).join();
  });
const onTop = (locator) =>
  locator.evaluate((element) => {
    const { left, top, width, height } = element.getBoundingClientRect();
    const hit = document.elementFromPoint(left + width / 2, top + height / 2);
    return element.contains(hit) || !!hit?.contains(element);
  });
const topOf = (locator) =>
  locator.evaluate((element) =>
    Math.round(element.getBoundingClientRect().top)
  );

async function mouse({ page, editor, shot }, escape = false) {
  const scroller = page.locator('[data-editor-scroll]').last();
  await editor.scrollIntoViewIfNeeded();
  await scroller.evaluate((element) => {
    element.scrollTop = 300;
  });
  await page.mouse.wheel(0, 0);
  await page.getByText('Line 12', { exact: true }).click();
  await page.keyboard.press('End');
  await enter(page).scrollIntoViewIfNeeded();
  const pageTop = await page.evaluate(() => scrollY);
  const innerTop = await scroller.evaluate((element) => element.scrollTop);
  await shot('before');
  await enter(page).click();
  await exit(page).waitFor();
  assert((await box(page)) === '0,0,1440,900', `fills: ${await box(page)}`);
  assert(await onTop(exit(page)), 'nothing of the page covers the toolbar');
  assert(
    (await page.evaluate(
      () => getComputedStyle(document.getElementById('site-header')).opacity
    )) === '0',
    'the page header is hidden'
  );
  await shot('desktop');
  await page.keyboard.type('!');
  assert((await page.getByText('Line 12!').count()) === 1, 'the caret stays');
  await page.keyboard.press('Alt+Shift+B');
  await page.keyboard.press('Enter');
  await page.getByRole('menuitem', { name: 'Insert below' }).click();
  const item = page.getByRole('menuitem', { name: 'Insert Heading 3 below' });
  await item.waitFor();
  assert(await onTop(item), 'block menu is above the editor');
  await shot('menu');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  assert(await isFull(page), 'Escape closes the menu first');
  if (escape) {
    // The tooltip of the button is open and must not take the Escape.
    await page.mouse.move(700, 400);
    await exit(page).hover();
    await page.getByRole('tooltip', { name: /^Exit full/ }).waitFor();
    await page.keyboard.press('Escape');
  } else await exit(page).click();
  await enter(page).waitFor();
  assert(
    // Firefox rounds half a pixel away.
    Math.abs((await page.evaluate(() => scrollY)) - pageTop) < 1 &&
      (await scroller.evaluate((element) => element.scrollTop)) === innerTop,
    'the page is where it was'
  );
  assert(
    (await page
      .locator('[inert]:not([data-editor-checklist-layer])')
      .count()) === 0 &&
      !(await page.evaluate(() => document.documentElement.style.overflow)),
    'the page works again'
  );
}

async function keyboard({ page, editor, shot }) {
  await editor.focus();
  await page.keyboard.press('Control+End');
  const caret = page.getByText('Line 40', { exact: true });
  await page.keyboard.press('Alt+Shift+F');
  await exit(page).waitFor();
  const top = await topOf(caret);
  assert(top > 0 && top < 900, `the caret is in view: ${top}`);
  await page.keyboard.press('Enter');
  await page.keyboard.type('/tab');
  const option = page.getByRole('option', { name: 'Table' });
  await option.waitFor();
  assert(await onTop(option), 'slash menu is above the editor');
  await shot('slash');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(150);
  assert(await isFull(page), 'Escape closes the slash menu first');
  for (let i = 0; i < 4; i++) await page.keyboard.press('Backspace');
  await page.keyboard.press('Control+a');
  const selection = page.getByRole('toolbar', { name: 'Selection formatting' });
  await selection.waitFor();
  assert(await onTop(selection), 'selection toolbar is above the editor');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(150);
  assert(await isFull(page), 'Escape closes the selection toolbar first');
  await page.keyboard.press('Control+f');
  await page.waitForTimeout(150);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(150);
  assert(await isFull(page), 'Escape closes the find bar first');
  await page.keyboard.press('ArrowRight');
  await selection.waitFor({ state: 'hidden' });
  await page.waitForTimeout(250);
  await page.keyboard.press('Escape');
  await enter(page).waitFor();
  assert(
    await editor.evaluate((root) => root === document.activeElement),
    'focus stays in the text'
  );
  await page.keyboard.press('Alt+Shift+F');
  await exit(page).waitFor();
  for (let i = 0; i < 40; i++) await page.keyboard.press('Shift+Tab');
  assert(
    (await isFull(page)) &&
      (await page.evaluate(
        () => !document.activeElement?.closest('#site-header')
      )),
    'Tab does not reach the page behind'
  );
  // A dialog of the app opens above the editor and works.
  await page.evaluate(() => {
    const dialog = document.createElement('div');
    dialog.id = 'app-dialog';
    dialog.style.cssText = 'position:fixed;inset:200px;z-index:50';
    dialog.append(document.createElement('input'));
    document.body.append(dialog);
    dialog.firstChild.focus();
  });
  await page.waitForTimeout(150);
  assert(await isFull(page), 'a dialog of the app leaves the editor alone');
  assert(await onTop(page.locator('#app-dialog input')), 'dialog is on top');
  await page.evaluate(() => document.getElementById('app-dialog').remove());
  // Focus goes to something behind the editor: the editor makes way.
  await page.evaluate(() => {
    const field = document.createElement('input');
    field.id = 'dialog-field';
    document.body.append(field);
    field.focus();
  });
  await enter(page).waitFor();
}

async function onPhone({ page, shot }) {
  await page.getByText('Line 3', { exact: true }).tap();
  await enter(page).tap();
  await exit(page).waitFor();
  assert((await box(page)) === '0,0,390,844', `fills: ${await box(page)}`);
  await shot('phone');
  // The keyboard takes the lower half of the visible window.
  await page.evaluate(() => {
    const view = window.visualViewport;
    Object.defineProperty(view, 'height', { value: 480, configurable: true });
    Object.defineProperty(view, 'offsetTop', { value: 40, configurable: true });
    view.dispatchEvent(new Event('resize'));
  });
  assert((await box(page)) === '0,40,390,480', `keyboard: ${await box(page)}`);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - innerWidth
  );
  assert(overflow <= 0, `no sideways scroll: ${overflow}`);
  await exit(page).tap();
  await enter(page).waitFor();
}

async function withoutFullscreen({ page, editor }) {
  await editor.focus();
  await page.keyboard.press('Alt+Shift+F');
  await page.waitForTimeout(150);
  assert(!(await isFull(page)), 'no shortcut');
  assert((await enter(page).count()) === 0, 'no button');
  const loaded = await page.evaluate(() =>
    performance
      .getEntriesByType('resource')
      .some(({ name }) => /fullscreen-(layer|window|button)/.test(name))
  );
  assert(!loaded, 'nothing extra is downloaded');
}

const phone = {
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
};
const runs = [
  ['mouse', '', mouse],
  ['mouse, then Escape', '', (t) => mouse(t, true)],
  ['keyboard', '', keyboard],
  ['compact toolbar at the bottom', 'compact&position=bottom', mouse],
  ['phone', '', onPhone, phone],
  ['without fullscreen', 'plain', withoutFullscreen],
];

const browser = await launchBrowser();
await (await open(browser, '')).context.close();
let failed = 0;
await Promise.all(
  runs.map(async ([name, query, run, options]) => {
    const t = await open(browser, query, options);
    try {
      await run(t);
      assert(t.errors.length === 0, `console: ${t.errors.join('\n')}`);
      console.log('ok', name);
    } catch (error) {
      failed++;
      console.log('FAIL', name, String(error.stack).slice(0, 900));
      await t.shot(`fail-${name.replaceAll(' ', '-')}`);
    }
    await t.context.close();
  })
);
await browser.close();
process.exit(failed ? 1 : 0);
