import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import {
  assertFallbackVisible,
  assertVisualsAligned,
  checklistState,
  openExamplePage,
} from './checklist-support.mjs';
import { applyStoredTheme, assert, MODES, trackErrors } from './support.mjs';

async function verifyFirstSpace(page, editor, item, before, { gallery = false } = {}) {
  const box = item.getByRole('checkbox');
  const scroll = await page.evaluate(() => window.scrollY);
  assert(await box.evaluate((el) => el.matches(':focus')), 'click focuses box');
  if (gallery) await page.mouse.move(1, 1);
  const verify = async (checked) => {
    assert(
      (await box.getAttribute('aria-checked')) === checked &&
        (await box.evaluate((el) => el.matches(':focus'))),
      `Space sets the focused checkbox to ${checked}`
    );
    assert((await editor.textContent()) === before, 'Space preserves all text');
    assert(
      (await page.evaluate(() => window.scrollY)) === scroll,
      'Space does not scroll the page'
    );
  };
  // A locator press would refocus the box, hiding a lost first keystroke.
  await page.keyboard.press('Space');
  await verify('false');
  if (gallery) {
    // Playwright sends repeat=true on subsequent downs until the single up.
    for (let i = 0; i < 4; i++) {
      await page.keyboard.down('Space');
      await verify('true');
    }
    await page.keyboard.up('Space');
    await galleryPosition(page);
    await verify('true');
  }
  await page.keyboard.press('Space');
  await verify(gallery ? 'false' : 'true');
}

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
    const before = await editor.textContent();
    await page.mouse.click(secondBox.x + 8, secondBox.y + 12);
    await page.waitForTimeout(160);
    state = await checklistState(page, editor);
    assert(state.items[1].checked === 'true', 'bare fallback pointer toggles');
    assertFallbackVisible(state, 'bare clicked');
    await verifyFirstSpace(page, editor, items.nth(1), before);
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
    const before = await editor.textContent();
    await page.mouse.click(secondBox.x + 8, secondBox.y + 12);
    await page.waitForTimeout(160);
    state = await checklistState(page, editor);
    assert(state.items[1].checked === 'true', 'custom overlay toggles');
    assertVisualsAligned(state, 'custom clicked');
    await page.mouse.move(secondBox.x + 120, secondBox.y + 12);
    await verifyFirstSpace(page, editor, items.nth(1), before);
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

async function galleryPosition(page) {
  return page.locator('#checklists').evaluate(async (title) => {
    let last, stable = 0;
    for (let frame = 0; frame < 120; frame++) {
      await new Promise(requestAnimationFrame);
      const { x, y, width, height } = title.getBoundingClientRect();
      stable = last?.y === y && last.scroll === scrollY ? stable + 1 : 0;
      last = { y, scroll: scrollY };
      if (stable < 4) continue;
      const header = document.querySelector('.site-header').getBoundingClientRect();
      const hit = document.elementFromPoint(x + width / 2, y + height / 2);
      if (y < header.bottom || y + height > innerHeight || !title.contains(hit))
        throw Error('Checklist heading is obscured');
      return last;
    }
    throw Error('Checklist gallery did not settle');
  });
}

async function clickInvitation(page, item) {
  const box = item.getByRole('checkbox');
  assert((await box.getAttribute('aria-checked')) === 'false', 'invitation starts unchecked');
  const click = await item.evaluateHandle((li) => {
    const text = li.querySelector('[data-lexical-text]').getBoundingClientRect();
    const markers = li.closest('article').querySelectorAll('[data-editor-checklist-visual]');
    for (const marker of markers) {
      const r = marker.getBoundingClientRect();
      const x = r.x + r.width / 2, y = r.y + r.height / 2;
      if (r.width && r.height && marker.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) &&
          y >= text.top && y <= text.bottom && r.right <= text.left &&
          text.left - r.right < text.height && document.elementFromPoint(x, y) === li) {
        const point = { x, y };
        li.addEventListener('click', (e) => {
          const now = marker.getBoundingClientRect();
          point.hit = e.isTrusted && e.target === li &&
            now.left <= e.clientX && e.clientX < now.right &&
            now.top <= e.clientY && e.clientY < now.bottom;
        }, { once: true });
        return point;
      }
    }
    throw Error('No visible marker beside the invitation');
  });
  const { x, y } = await click.jsonValue();
  await page.mouse.click(x, y);
  assert((await click.jsonValue()).hit, 'mouse hit the invitation marker');
  assert((await box.getAttribute('aria-checked')) === 'true', 'invitation is checked');
}

async function switchGallery(page, library, key) {
  const group = page.locator('.site-header .library-switch:visible');
  const button = group.getByRole('button', {
    name: library === 'hero' ? 'HeroUI' : 'shadcn/ui', exact: true,
  });
  const before = await galleryPosition(page);
  const url = page.url();
  await page.keyboard.press(library === 'hero' ? 'Shift+Tab' : 'Tab');
  const tab = await galleryPosition(page);
  assert(page.url() === url && Math.abs(tab.y - before.y) <= 2 && Math.abs(tab.scroll - before.scroll) <= 2,
    'Tab keeps the current library in place');
  // Observe only this activation, after Tab. The button may be replaced.
  const press = await button.evaluateHandle((el) => {
    const result = {};
    el.addEventListener('keydown', (e) => {
      const r = el.getBoundingClientRect();
      const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      if (e.isTrusted && e.target === el && el.matches(':focus[aria-pressed="false"]') &&
          el.contains(hit)) result.code = e.code;
    }, { once: true });
    return result;
  });
  await page.keyboard.press(key);
  assert((await press.jsonValue()).code === key, key + ' reached the intended button');
  await page.waitForFunction((id) => document.documentElement.dataset.library === id &&
    document.activeElement.matches('.library-switch button[aria-pressed=true]'), library);
  assert(await button.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return el.matches(':focus[aria-pressed="true"]') && el.contains(hit);
  }), 'active library retains visible focus');
}

async function verifyGalleryChecklist(browser, baseUrl) {
  const page = await browser.newPage({ viewport: { width: 1366, height: 850 } });
  const errors = trackErrors(page);
  try {
    const path = '/zh-CN/components';
    await page.goto(baseUrl + path + '?ui=shadcn#checklists');
    const group = page.locator('#root[data-ready] [data-group=checklists]');
    const plain = group.locator('[data-style=check-plain]');
    const editor = plain.locator('[data-lexical-editor]');
    const invitation = (card) => card.locator('li[data-editor-checklist-item]')
      .filter({ hasText: '发邀请' });
    const item = invitation(plain);
    const progress = group.locator('[data-style=check-progress]');
    const bar = progress.getByRole('progressbar');
    await plain.locator('[data-editor-checklist-visual]').first().waitFor();
    await progress.locator('[role=progressbar][aria-valuenow="2"]').waitFor();
    await progress.locator('[data-editor-checklist-visual]').first().waitFor();
    await page.evaluate(async () => { await document.fonts.ready; });
    const start = await galleryPosition(page);
    const before = await editor.textContent();
    await clickInvitation(page, item);
    assert((await editor.textContent()) === before, 'first click preserves text');
    await verifyFirstSpace(page, editor, item, before, { gallery: true });
    await clickInvitation(page, item);
    assert((await editor.textContent()) === before, 'repeat click preserves text');
    // The progress card owns a separate editor. Change both before leaving.
    await clickInvitation(page, invitation(progress));
    await progress.locator('[role=progressbar][aria-valuenow="3"]').waitFor();
    await page.locator('.site-header .library-switch').getByRole('button', {
      name: 'shadcn/ui', exact: true, pressed: true,
    }).click();
    for (const [library, key] of [['hero', 'Enter'], ['shadcn', 'Space']]) {
      await switchGallery(page, library, key);
      const after = await galleryPosition(page);
      const url = new URL(page.url());
      assert(url.pathname === path && url.hash === '#checklists' &&
        (url.searchParams.get('ui') ?? 'hero') === library, 'library and fragment match');
      assert(Math.abs(after.y - start.y) <= 2, 'switch preserves the heading');
      assert((await bar.getAttribute('aria-valuenow')) === '3', 'progress survives');
      assert((await item.getByRole('checkbox').getAttribute('aria-checked')) === 'true' &&
        (await editor.textContent()) === before, 'checked invitation and text survive');
    }
    assert(!errors.length, 'gallery errors: ' + errors.join('; '));
  } finally {
    await page.close();
  }
}

export async function verifyChecklistCompositionFlow(browser, baseUrl) {
  await verifyGalleryChecklist(browser, baseUrl);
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
