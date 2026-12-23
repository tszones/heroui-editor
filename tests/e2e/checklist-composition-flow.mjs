import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import {
  assertFallbackVisible,
  assertVisualsAligned,
  checklistState,
  openExamplePage,
} from './checklist-support.mjs';
import { applyStoredTheme, assert, MODES, trackErrors } from './support.mjs';

async function verifyBareComposition(browser, baseUrl) {
  const context = await browser.newContext({
    viewport: { width: 1296, height: 900 },
  });
  const page = await context.newPage();
  const errors = trackErrors(page);
  try {
    const { example, editor } = await openExamplePage(
      page,
      baseUrl,
      'bare-composition'
    );
    const items = editor.locator('li[data-editor-checklist-item]');
    let state = await checklistState(page, editor);
    assertFallbackVisible(state, 'bare composition');
    assert(
      (await example.getByRole('checkbox').count()) === 2,
      'bare composition exposes only the item checkboxes'
    );
    const secondBox = await items.nth(1).boundingBox();
    if (!secondBox) throw new Error('Missing bare checklist box');
    await page.mouse.click(secondBox.x + 8, secondBox.y + 12);
    await page.waitForTimeout(160);
    state = await checklistState(page, editor);
    assert(state.items[1].checked === 'true', 'bare fallback pointer toggles');
    assertFallbackVisible(state, 'bare clicked');
    await page.mouse.click(secondBox.x + 120, secondBox.y + 12);
    await page.mouse.click(secondBox.x + 8, secondBox.y + 12);
    await page.waitForTimeout(160);
    await page.keyboard.press('Space');
    await page.waitForTimeout(160);
    state = await checklistState(page, editor);
    assert(
      state.items[1].checked === 'true',
      'bare fallback Space toggles focused item'
    );
    assert(
      errors.length === 0,
      'bare composition errors: ' + errors.join('; ')
    );
  } finally {
    await context.close();
  }
}

async function verifyCustomComposition(browser, baseUrl) {
  const context = await browser.newContext({
    viewport: { width: 1296, height: 900 },
  });
  const page = await context.newPage();
  const errors = trackErrors(page);
  try {
    const { example, editor } = await openExamplePage(
      page,
      baseUrl,
      'custom-composition'
    );
    const items = editor.locator('li[data-editor-checklist-item]');
    let state = await checklistState(page, editor);
    assertVisualsAligned(state, 'custom composition');
    assert(
      (await example.getByRole('checkbox').count()) === 2,
      'overlay does not add duplicate accessible checkboxes'
    );
    const secondBox = await items.nth(1).boundingBox();
    if (!secondBox) throw new Error('Missing custom checklist box');
    await page.mouse.click(secondBox.x + 8, secondBox.y + 12);
    await page.waitForTimeout(160);
    state = await checklistState(page, editor);
    assert(state.items[1].checked === 'true', 'custom overlay toggles');
    assertVisualsAligned(state, 'custom clicked');
    await page.mouse.click(secondBox.x + 120, secondBox.y + 12);
    await page.mouse.click(secondBox.x + 8, secondBox.y + 12);
    await page.waitForTimeout(160);
    await page.keyboard.press('Space');
    await page.waitForTimeout(160);
    state = await checklistState(page, editor);
    assert(
      state.items[1].checked === 'true',
      'custom overlay Space toggles focused item'
    );
    assertVisualsAligned(state, 'custom keyboard');
    assert(
      errors.length === 0,
      'custom composition errors: ' + errors.join('; ')
    );
  } finally {
    await context.close();
  }
}

export async function verifyChecklistCompositionFlow(browser, baseUrl) {
  await verifyBareComposition(browser, baseUrl);
  await verifyCustomComposition(browser, baseUrl);
}

export async function captureCompositionEvidence(browser, baseUrl, outputDir) {
  mkdirSync(outputDir, { recursive: true });
  const context = await browser.newContext({
    viewport: { width: 1296, height: 900 },
  });
  const page = await context.newPage();
  const errors = trackErrors(page);
  try {
    await page.goto(baseUrl + '/', { waitUntil: 'domcontentloaded' });
    for (const mode of MODES) {
      await applyStoredTheme(page, 'default', mode);
      for (const id of ['custom-composition', 'bare-composition']) {
        const { example } = await openExamplePage(page, baseUrl, id);
        await page.waitForTimeout(200);
        await example.screenshot({
          path: join(outputDir, `${id}-${mode}.jpg`),
          type: 'jpeg',
          quality: 82,
        });
      }
    }
    assert(
      errors.length === 0,
      'composition evidence errors: ' + errors.join('; ')
    );
  } finally {
    await context.close();
  }
}
