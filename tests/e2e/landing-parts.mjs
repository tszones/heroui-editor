import { assert } from './support.mjs';

/** The headline is static until a visitor clicks it, then an editor. */
export async function verifyHeadline(page, t) {
  const editor = page.getByRole('textbox', { name: t.hero.editorLabel });
  const line = page.locator('.hero-title-line');
  await line.waitFor();
  const first = await line.boundingBox();
  await page.mouse.click(
    first.x + first.width * 0.2,
    first.y + first.height / 2
  );
  await editor.waitFor();
  await page.waitForFunction(() =>
    document.activeElement?.matches('.hero-title [contenteditable="true"]')
  );
  const box = await editor.locator('h1 > :first-child').boundingBox();
  await page.mouse.dblclick(box.x + box.width * 0.2, box.y + box.height / 2);
  const toolbar = page.locator('[data-editor-floating-toolbar]');
  await toolbar.waitFor();
  assert(
    (await page.locator('.hero-title-toolbar').count()) === 0,
    'the demo toolbar leaves when a visitor takes over'
  );
  await toolbar.getByRole('button', { name: /^(Bold|加粗)$/ }).click();
  await page.locator('.hero-title-bold').first().waitFor();
  await editor.focus();
  await page.keyboard.press('Control+End');
  await page.keyboard.type('!!');
  assert(
    (await editor.innerText()).endsWith('!!'),
    'the headline takes typing'
  );
  await page.keyboard.press('Escape');
}

async function center(page, selector) {
  await page
    .locator(selector)
    .first()
    .evaluate((element) => element.scrollIntoView({ block: 'center' }));
}

export async function verifyScenes(page) {
  await center(page, '.scene-slash');
  await page.waitForSelector('.slash-table[data-open]', { timeout: 6000 });
  await center(page, '.scene-edits');
  const pending = page.locator('.edits-list [data-row]');
  await pending.first().getByRole('button').first().click();
  await page.waitForFunction(
    () => document.querySelectorAll('.edits-list [data-row]').length < 3
  );
  assert(
    (await page.locator('.scene-edits .stage-toggle').count()) === 0,
    'accepting a change ends the autoplay'
  );

  await center(page, '.source-panel');
  const lines = page.locator('.source-line-toggle');
  const tools = page.locator('.source-toolbar button');
  await lines.first().click();
  await page.waitForTimeout(500);
  const before = await tools.count();
  await lines.first().click();
  await page.waitForTimeout(500);
  assert(
    Math.abs((await tools.count()) - before) === 1,
    'a line adds or removes its button'
  );
}

/** A strip switches the whole page and the choice survives a reload. */
export async function verifyStrip(page) {
  await center(page, '.poster');
  await page.mouse.move(2, 2);
  await page.locator('.poster-strip[data-strip^="mint"]').focus();
  await page.keyboard.press('Enter');
  const applied = () => document.documentElement.dataset.themePreset === 'mint';
  await page.waitForFunction(applied);
  await page.waitForFunction(
    () => !document.documentElement.dataset.themeReveal
  );
  assert(
    (await page
      .locator('.poster-strip[data-active]')
      .getAttribute('data-strip')) === 'mint-dark',
    'the chosen strip stays open through the reveal'
  );
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(applied);
}
