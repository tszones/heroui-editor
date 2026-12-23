import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { assertVisualsAligned, checklistState } from './checklist-support.mjs';
import {
  applyStoredTheme,
  assert,
  checkOverflow,
  MODES,
  PRESETS,
  SIZES,
  trackErrors,
} from './support.mjs';

const path = '/examples/custom-composition';
const editorOf = (page) =>
  page.locator('[data-example] [contenteditable="true"]').first();

async function openChecklistPage(context, baseUrl, options) {
  const page = await context.newPage();
  const errors = trackErrors(page);
  await page.goto(baseUrl + path, { waitUntil: 'networkidle' });
  const editor = editorOf(page);
  await editor.waitFor();
  await page.waitForTimeout(250);
  const items = editor.locator('li[data-editor-checklist-item]');
  await items.first().scrollIntoViewIfNeeded();
  await page.waitForTimeout(150);
  return { page, editor, items, errors, ...options };
}

async function verifyPointerAndUndo(page, editor, items) {
  let state = await checklistState(page, editor);
  assertVisualsAligned(state, 'example');
  assert(state.items[0].checked === 'true', 'first item starts checked');
  assert(state.items[1].checked === 'false', 'second item starts unchecked');

  const secondBox = await items.nth(1).boundingBox();
  if (!secondBox) throw new Error('Missing second checklist box');
  await page.mouse.move(secondBox.x + 8, secondBox.y + 12);
  await page.waitForTimeout(120);
  state = await checklistState(page, editor);
  assert(state.visuals[1].hovered === 'true', 'hover state reaches HeroUI');
  await page.mouse.click(secondBox.x + 8, secondBox.y + 12);
  await page.waitForTimeout(160);
  state = await checklistState(page, editor);
  assert(
    state.items[1].checked === 'true',
    'pointer click toggles Lexical state'
  );
  assertVisualsAligned(state, 'clicked');

  await page.keyboard.press('Control+z');
  await page.waitForTimeout(160);
  state = await checklistState(page, editor);
  assert(state.items[1].checked === 'false', 'undo restores checked state');
  assertVisualsAligned(state, 'undo');
  await page.keyboard.press('Control+Shift+z');
  await page.waitForTimeout(160);
  state = await checklistState(page, editor);
  assert(state.items[1].checked === 'true', 'redo restores checked state');
  assertVisualsAligned(state, 'redo');
}

async function verifyKeyboardAndText(page, editor, items) {
  const firstBox = await items.nth(0).boundingBox();
  if (!firstBox) throw new Error('Missing first checklist box');
  await page.mouse.click(firstBox.x + 120, firstBox.y + 12);
  await page.mouse.click(firstBox.x + 8, firstBox.y + 12);
  await page.waitForTimeout(160);
  let state = await checklistState(page, editor);
  assert(state.items[0].checked === 'false', 'marker click toggles first item');
  assert(
    (await page.evaluate(() =>
      document.activeElement?.getAttribute('role')
    )) === 'checkbox',
    'marker press focuses the list item checkbox'
  );
  await page.waitForTimeout(80);
  state = await checklistState(page, editor);
  assert(state.visuals[0].focused === 'true', 'focus-visible reaches HeroUI');
  await page.keyboard.press('Space');
  await page.waitForTimeout(160);
  state = await checklistState(page, editor);
  assert(state.items[0].checked === 'true', 'Space toggles focused item');
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(160);
  assert(
    (await page.evaluate(() => document.activeElement?.innerText)) ===
      'Add a screenshot',
    'ArrowDown moves focus to the sibling checkbox'
  );
  await page.keyboard.press('Space');
  await page.waitForTimeout(160);
  state = await checklistState(page, editor);
  assert(state.items[1].checked === 'false', 'Space toggles sibling item');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(120);
  assert(
    (await page.evaluate(() =>
      document.activeElement?.getAttribute('contenteditable')
    )) === 'true',
    'Escape returns focus to the editing surface'
  );

  await page.mouse.click(firstBox.x + 120, firstBox.y + 12);
  await page.keyboard.press('End');
  await page.keyboard.type(' note');
  await page.waitForTimeout(120);
  assert(
    (await items.nth(0).innerText()).trim() === 'Check the shortcuts note',
    'text inside a checklist item stays editable'
  );
  await page.keyboard.press('Control+z');
  await page.waitForTimeout(120);
  assert(
    (await items.nth(0).innerText()).trim() === 'Check the shortcuts',
    'text undo works after inline edit'
  );
}

async function verifyTouchFlow(browser, baseUrl) {
  const touchContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  try {
    const { page, editor, items, errors } = await openChecklistPage(
      touchContext,
      baseUrl
    );
    await items.nth(1).tap({ position: { x: 8, y: 12 } });
    await page.waitForTimeout(200);
    const state = await checklistState(page, editor);
    assert(state.items[1].checked === 'true', 'touch tap toggles once');
    assertVisualsAligned(state, 'touch');
    await checkOverflow(page, 'checklist touch mobile');
    assert(errors.length === 0, 'touch console errors: ' + errors.join('; '));
  } finally {
    await touchContext.close();
  }
}

async function verifyReadonlyFlow(page, baseUrl) {
  await page.goto(baseUrl + '/playground', { waitUntil: 'networkidle' });
  await page.waitForTimeout(450);
  await page.getByText('Read only', { exact: true }).first().click();
  await page.waitForTimeout(450);
  const playgroundRoot = page.locator('[data-lexical-editor]');
  const item = playgroundRoot.locator('li[data-editor-checklist-item]').first();
  await item.scrollIntoViewIfNeeded();
  assert(
    (await page
      .locator('[data-lexical-editor][contenteditable]')
      .getAttribute('contenteditable')) === 'false',
    'read-only surface is not editable'
  );
  const state = await checklistState(page, playgroundRoot);
  assert(
    state.visuals[0].disabled === 'true' && state.items[0].role === 'checkbox',
    'read-only HeroUI marker is disabled'
  );
  const before = state.items[0].checked;
  const box = await item.boundingBox();
  if (!box) throw new Error('Missing read-only checklist box');
  await page.mouse.click(box.x + 8, box.y + 12);
  await page.waitForTimeout(180);
  assert(
    (await item
      .locator(':scope > [data-editor-listitem-checkbox]')
      .getAttribute('aria-checked')) === before,
    'read-only click does not toggle'
  );
}

export async function verifyChecklistFlow(browser, baseUrl) {
  const context = await browser.newContext({
    viewport: { width: 1296, height: 900 },
  });
  try {
    const { page, editor, items, errors } = await openChecklistPage(
      context,
      baseUrl
    );
    await verifyPointerAndUndo(page, editor, items);
    await verifyKeyboardAndText(page, editor, items);
    await verifyReadonlyFlow(page, baseUrl);
    assert(
      errors.length === 0,
      'checklist console errors: ' + errors.join('; ')
    );
  } finally {
    await context.close();
  }
  await verifyTouchFlow(browser, baseUrl);
}

export async function captureChecklistMatrix(browser, baseUrl, outputDir) {
  mkdirSync(outputDir, { recursive: true });
  const context = await browser.newContext({
    viewport: { width: 1296, height: 900 },
  });
  const page = await context.newPage();
  const errors = trackErrors(page);
  await page.goto(baseUrl + path, { waitUntil: 'domcontentloaded' });
  for (const preset of PRESETS) {
    for (const mode of MODES) {
      for (const size of SIZES) {
        await page.setViewportSize({ width: size.width, height: size.height });
        await applyStoredTheme(page, preset, mode);
        const editor = editorOf(page);
        await editor.waitFor();
        const list = editor
          .locator('ul:has(> li[data-editor-checklist-item])')
          .first();
        await list.scrollIntoViewIfNeeded();
        await page.waitForTimeout(220);
        await checkOverflow(page, `checklist ${preset} ${mode} ${size.name}`);
        const state = await checklistState(page, editor);
        assertVisualsAligned(state, `${preset}/${mode}/${size.name}`);
        await list.screenshot({
          path: join(outputDir, `checklist-${preset}-${mode}-${size.name}.jpg`),
          type: 'jpeg',
          quality: 80,
        });
      }
    }
  }
  assert(errors.length === 0, 'matrix console errors: ' + errors.join('; '));
  await context.close();
}
