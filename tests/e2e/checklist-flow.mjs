import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { verifyChecklistReorder, verifyChecklistScroll } from './checklist-scroll.mjs';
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
  await page.locator('[data-example] [data-editor-checklist-visual]').nth(1).waitFor();
  await page.evaluate(() => document.fonts.ready.then(() => true));
  const items = editor.locator('li[data-editor-checklist-item]');
  await items.first().scrollIntoViewIfNeeded();
  return { page, editor, items, errors, ...options };
}

const visual = (page, index) => page.locator('[data-example] [data-editor-checklist-visual]').nth(index);
const visualState = (page, index, state) =>
  visual(page, index).and(page.locator('[data-editor-checklist-visual="' + state + '"]')).waitFor();

async function verifyPointerAndUndo(page, editor, items) {
  let state = await checklistState(page, editor);
  assertVisualsAligned(state, 'example');
  assert(state.items[0].checked === 'true', 'first item starts checked');
  assert(state.items[1].checked === 'false', 'second item starts unchecked');

  const secondBox = await items.nth(1).boundingBox();
  if (!secondBox) throw new Error('Missing second checklist box');
  await page.mouse.move(secondBox.x + 8, secondBox.y + 12);
  await visual(page, 1).and(page.locator('[data-hovered=true]')).waitFor();
  state = await checklistState(page, editor);
  assert(state.visuals[1].hovered === 'true', 'hover state reaches HeroUI');
  await page.mouse.click(secondBox.x + 8, secondBox.y + 12);
  await visualState(page, 1, 'checked');
  state = await checklistState(page, editor);
  assert(
    state.items[1].checked === 'true',
    'pointer click toggles Lexical state'
  );
  assertVisualsAligned(state, 'clicked');

  await page.keyboard.press('Control+z');
  await visualState(page, 1, 'unchecked');
  state = await checklistState(page, editor);
  assert(state.items[1].checked === 'false', 'undo restores checked state');
  assertVisualsAligned(state, 'undo');
  await page.keyboard.press('Control+Shift+z');
  await visualState(page, 1, 'checked');
  state = await checklistState(page, editor);
  assert(state.items[1].checked === 'true', 'redo restores checked state');
  assertVisualsAligned(state, 'redo');
}

async function verifyKeyboardAndText(page, editor, items) {
  const firstBox = await items.nth(0).boundingBox();
  if (!firstBox) throw new Error('Missing first checklist box');
  await page.mouse.click(firstBox.x + 120, firstBox.y + 12);
  await page.mouse.click(firstBox.x + 8, firstBox.y + 12);
  await visualState(page, 0, 'unchecked');
  let state = await checklistState(page, editor);
  assert(state.items[0].checked === 'false', 'marker click toggles first item');
  assert(
    (await page.evaluate(() =>
      document.activeElement?.getAttribute('role')
    )) === 'checkbox',
    'marker press focuses the list item checkbox'
  );
  await visual(page, 0).and(page.locator('[data-focus-visible=true]')).waitFor();
  state = await checklistState(page, editor);
  assert(state.visuals[0].focused === 'true', 'focus-visible reaches HeroUI');
  await page.keyboard.press('Space');
  await visualState(page, 0, 'checked');
  state = await checklistState(page, editor);
  assert(state.items[0].checked === 'true', 'Space toggles focused item');
  await page.keyboard.press('ArrowDown');
  await items.nth(1).locator('[role=checkbox]:focus').waitFor();
  assert(
    (await page.evaluate(() => document.activeElement?.innerText)) ===
      'Add a screenshot',
    'ArrowDown moves focus to the sibling checkbox'
  );
  await page.keyboard.press('Space');
  await visualState(page, 1, 'unchecked');
  state = await checklistState(page, editor);
  assert(state.items[1].checked === 'false', 'Space toggles sibling item');
  await page.keyboard.press('Escape');
  await editor.and(page.locator(':focus')).waitFor();
  assert(
    (await page.evaluate(() =>
      document.activeElement?.getAttribute('contenteditable')
    )) === 'true',
    'Escape returns focus to the editing surface'
  );

  await page.mouse.click(firstBox.x + 120, firstBox.y + 12);
  await page.keyboard.press('End');
  await page.keyboard.type(' note');
  await items.nth(0).filter({ hasText: 'Check the shortcuts note' }).waitFor();
  assert(
    (await items.nth(0).innerText()).trim() === 'Check the shortcuts note',
    'text inside a checklist item stays editable'
  );
  await page.keyboard.press('Control+z');
  await items.nth(0).filter({ hasText: /^Check the shortcuts$/ }).waitFor();
  assert(
    (await items.nth(0).innerText()).trim() === 'Check the shortcuts',
    'text undo works after inline edit'
  );
  await page.keyboard.press('Home');
  await page.keyboard.press('Shift+ArrowRight');
  await page.keyboard.press('Space');
  assert(
    (await items.nth(0).textContent()) === ' heck the shortcuts',
    'Space replaces the selected text in the editing surface'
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
    const before = await editor.textContent();
    await items.nth(1).tap({ position: { x: 8, y: 12 } });
    await visualState(page, 1, 'checked');
    const state = await checklistState(page, editor);
    assert(state.items[1].checked === 'true', 'touch tap toggles once');
    assertVisualsAligned(state, 'touch');
    await page.keyboard.press('Space');
    assert(
      (await items.nth(1).getByRole('checkbox').getAttribute('aria-checked')) ===
        'false' && (await editor.textContent()) === before,
      'Space after touch toggles once without editing the text'
    );
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('Space');
    const first = items.first().getByRole('checkbox');
    assert(
      (await first.evaluate((box) => box.matches(':focus') && box.ariaChecked === 'false')) &&
        (await editor.textContent()) === before,
      'the first arrow and Space after a tap reach the previous box'
    );
    await page.keyboard.press('Escape');
    assert(await editor.evaluate((el) => el.matches(':focus')), 'Escape returns to the text');
    await checkOverflow(page, 'checklist touch mobile');
    const scroll = await verifyChecklistScroll(page, baseUrl);
    const reorder = await verifyChecklistReorder(page, baseUrl);
    assert(errors.length === 0, 'touch console errors: ' + errors.join('; '));
    return { scroll, reorder };
  } finally {
    await touchContext.close();
  }
}

async function verifyReadonlyFlow(page, baseUrl) {
  await page.goto(baseUrl + '/playground', { waitUntil: 'networkidle' });
  await page.getByText('Read only', { exact: true }).first().click();
  await page.locator('[data-lexical-editor][contenteditable=false]').first().waitFor();
  await page.locator('[data-editor-checklist-visual] [data-slot=checkbox][data-disabled=true]').first().waitFor();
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
  const probe = await item.evaluateHandle(li => {
    const frame = li.closest('[data-editor-scroll]');
    if (frame.tabIndex !== 0 || frame.scrollHeight <= frame.clientHeight)
      throw Error('Missing focusable read-only scroll area');
    frame.focus({ preventScroll: true });
    if (document.activeElement !== frame) throw Error('Reader focus missing');
    const keys = [];
    const abort = new AbortController();
    frame.addEventListener('keydown', event => keys.push(event), { signal: abort.signal });
    let ends = 0;
    frame.addEventListener('scrollend', e => { if (e.isTrusted) ends++; }, { signal: abort.signal });
    return {
      read: () => ({
        focused: document.activeElement === frame, y: frame.scrollTop, ends,
        below: frame.scrollHeight - frame.clientHeight - frame.scrollTop,
        keys: keys.map(e => [e.key, e.isTrusted, e.defaultPrevented, e.target === frame]),
      }),
      close: () => abort.abort(),
    };
  });
  try {
    const start = await probe.evaluate(p => p.read());
    await page.mouse.click(box.x + 8, box.y + 12);
    let prior = await probe.evaluate(p => p.read());
    assert(prior.focused && prior.y === start.y, 'read-only marker preserves the reader');
    assert(await item.getByRole('checkbox').getAttribute('aria-checked') === before,
      'the read-only marker is unchanged immediately after the click');
    const arrows = prior.below > prior.y ? ['ArrowDown', 'ArrowUp'] : ['ArrowUp', 'ArrowDown'];
    for (const key of arrows) {
      await page.keyboard.press(key);
      await page.waitForFunction(({ p, ends }) => p.read().ends > ends, { p: probe, ends: prior.ends });
      const next = await probe.evaluate(p => p.read());
      assert(next.focused && (key === 'ArrowDown' ? next.y > prior.y : next.y < prior.y),
        'read-only ' + key + ' scrolls the reader');
      prior = next;
    }
    await page.keyboard.press('Escape');
    const final = await probe.evaluate(p => p.read());
    const order = [...arrows, 'Escape'];
    assert(final.focused && final.keys.length === 3 && final.keys.every(
      ([key, trusted, prevented, local], i) => key === order[i] && trusted && !prevented && local
    ), 'read-only keys stay with the reader');
  } finally {
    await probe.evaluate(p => p.close());
    await probe.dispose();
  }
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
  return verifyTouchFlow(browser, baseUrl);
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
        await visual(page, 1).waitFor();
        await page.evaluate(() => document.fonts.ready.then(() => true));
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
