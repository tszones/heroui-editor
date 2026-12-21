import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { assert, launchBrowser, trackErrors } from './support.mjs';

const base = process.env.BASE_URL ?? 'http://127.0.0.1:5273';
const fixture =
  '/@fs' +
  fileURLToPath(new URL('./trigger-menu-fixture.html', import.meta.url));
const output = fileURLToPath(
  new URL('../../artifacts/slash-scroll-dismiss/', import.meta.url)
);
mkdirSync(output, { recursive: true });

const SIZES = [
  { name: 'mobile', width: 390, height: 640 },
  { name: 'desktop', width: 1296, height: 640 },
];

const browser = await launchBrowser();
const report = [];

async function pageWithMenu(size) {
  const context = await browser.newContext({
    viewport: { width: size.width, height: size.height },
    hasTouch: size.width < 500,
  });
  const page = await context.newPage();
  const errors = trackErrors(page);
  await page.goto(base + fixture, { waitUntil: 'networkidle' });
  const editor = page.locator('[contenteditable="true"]');
  await editor.waitFor();
  await editor.click();
  await page.mouse.move(2, 2);
  await page.keyboard.type('/');
  const menu = page.locator('[data-editor-slash-menu]');
  await menu.waitFor();
  return { context, page, editor, menu, errors };
}

function focusedInEditor(editor) {
  return editor.evaluate(
    (element) =>
      element === document.activeElement ||
      element.contains(document.activeElement)
  );
}

async function menuGeometry(menu) {
  return menu.evaluate((element) => ({
    scrollTop: element.scrollTop,
    scrollHeight: element.scrollHeight,
    clientHeight: element.clientHeight,
  }));
}

async function verifyInternalWheel(size, label) {
  const { context, page, editor, menu, errors } = await pageWithMenu(size);
  const initial = await menuGeometry(menu);
  assert(
    initial.scrollHeight > initial.clientHeight,
    `${label}: slash menu needs a scrollable list`
  );
  await menu.hover();
  const scrollTops = [initial.scrollTop];
  for (let step = 0; step < 7; step += 1) {
    await page.mouse.wheel(0, 55);
    await page.waitForTimeout(60);
    assert(
      (await menu.count()) === 1,
      `${label}: internal wheel scroll step ${step} keeps menu open`
    );
    scrollTops.push((await menuGeometry(menu)).scrollTop);
  }
  assert(
    scrollTops.at(-1) > scrollTops[0],
    `${label}: internal wheel scroll advanced ${JSON.stringify(scrollTops)}`
  );
  assert(await focusedInEditor(editor), `${label}: wheel keeps editor focus`);
  await page.screenshot({ path: `${output}internal-scroll-${label}.png` });
  assert(errors.length === 0, `${label}: wheel errors ${errors.join('; ')}`);
  report.push({
    scenario: 'internal-wheel-scroll',
    size,
    scrollTops,
    errors,
  });
  await context.close();
}

async function verifyInternalKeyboard(size, label) {
  const { context, page, editor, menu, errors } = await pageWithMenu(size);
  const optionCount = await menu.locator('[role="option"]').count();
  for (let index = 0; index < optionCount - 1; index += 1)
    await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(120);
  assert((await menu.count()) === 1, `${label}: arrow scroll keeps menu open`);
  const state = await menu.evaluate((element) => {
    const selected = element.querySelector('[aria-selected="true"]');
    if (!(selected instanceof HTMLElement))
      return { scrollTop: 0, visible: false };
    const box = element.getBoundingClientRect();
    const optionBox = selected.getBoundingClientRect();
    return {
      scrollTop: element.scrollTop,
      visible:
        optionBox.top >= box.top - 1 && optionBox.bottom <= box.bottom + 1,
    };
  });
  assert(
    state.scrollTop > 0 && state.visible,
    `${label}: arrow scroll moves active option into view ${JSON.stringify(state)}`
  );
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  assert((await menu.count()) === 1, `${label}: arrow up keeps menu open`);
  await page.keyboard.press('Escape');
  await menu.waitFor({ state: 'detached' });
  assert(await focusedInEditor(editor), `${label}: Escape restores focus`);
  assert(errors.length === 0, `${label}: keyboard errors ${errors.join('; ')}`);
  report.push({ scenario: 'internal-keyboard-scroll', size, state, errors });
  await context.close();
}

async function verifyKeyboardInsert(size, label) {
  const { context, page, editor, menu, errors } = await pageWithMenu(size);
  const beforeH2 = await editor.locator('h2').count();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await menu.waitFor({ state: 'detached' });
  assert(
    (await editor.locator('h2').count()) === beforeH2 + 1,
    `${label}: Enter inserts active heading`
  );
  assert(await focusedInEditor(editor), `${label}: Enter keeps editor focus`);
  assert(errors.length === 0, `${label}: insert errors ${errors.join('; ')}`);
  report.push({ scenario: 'keyboard-insert', size, errors });
  await context.close();
}

async function verifyExternalScroll(size, label) {
  const { context, page, editor, menu, errors } = await pageWithMenu(size);
  const scrolled = await page.evaluate(() => {
    const before = window.scrollY;
    window.scrollBy(0, 120);
    return window.scrollY > before;
  });
  assert(scrolled, `${label}: page can scroll outside the menu`);
  await menu.waitFor({ state: 'detached' });
  assert(
    await focusedInEditor(editor),
    `${label}: external scroll keeps focus`
  );
  assert(
    errors.length === 0,
    `${label}: external scroll errors ${errors.join('; ')}`
  );
  report.push({ scenario: 'external-scroll-dismiss', size, errors });
  await context.close();
}

async function verifyOutsideClick(size, label) {
  const { context, page, editor, menu, errors } = await pageWithMenu(size);
  await page.mouse.click(5, Math.floor(size.height / 2));
  await menu.waitFor({ state: 'detached' });
  assert(
    await focusedInEditor(editor),
    `${label}: outside click restores editor focus`
  );
  assert(
    errors.length === 0,
    `${label}: outside click errors ${errors.join('; ')}`
  );
  report.push({ scenario: 'outside-click-dismiss', size, errors });
  await context.close();
}

async function runWidth(size) {
  const label = `${size.name}-${size.width}`;
  await verifyInternalWheel(size, label);
  await verifyInternalKeyboard(size, label);
  await verifyKeyboardInsert(size, label);
  await verifyExternalScroll(size, label);
  await verifyOutsideClick(size, label);
}

try {
  for (const size of SIZES) await runWidth(size);
  writeFileSync(
    `${output}results.json`,
    JSON.stringify({ base, cases: report }, null, 2)
  );
  process.stdout.write(
    `Passed ${report.length} slash scroll/dismiss E2E cases; artifacts in ${output}\n`
  );
} finally {
  await browser.close();
}
