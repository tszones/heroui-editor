import {
  assertNoOverflow,
  baseUrl,
  readConfig,
  setSwitch,
  shot,
  waitForPlayground,
} from './playground-support.mjs';
import { assert, trackErrors } from './support.mjs';

async function verifyEditAndChrome(page) {
  const editor = page.locator('.playground-editor [contenteditable="true"]');
  await editor.locator('p').first().click();
  await page.keyboard.press('End');
  await page.keyboard.type(' EDITMARK');
  await page.waitForTimeout(120);
  assert(
    (await editor.innerText()).includes('EDITMARK'),
    'editor accepts typing'
  );
  assert(
    !(await page
      .getByRole('button', { name: 'Undo', exact: true })
      .isDisabled()),
    'undo enabled after edit'
  );
  const widthOpen = await page
    .locator('.playground-editor')
    .evaluate((node) => node.getBoundingClientRect().width);
  await setSwitch(page, 'Toolbar', false);
  assert(
    (await page.getByRole('toolbar', { name: 'Formatting' }).count()) === 0,
    'toolbar prop hides toolbar'
  );
  let config = await readConfig(page);
  assert(config.toolbar === false, 'config reflects toolbar off');
  assert((await editor.innerText()).includes('EDITMARK'), 'content kept');
  assert(
    new URL(page.url()).searchParams.get('config') !== null,
    'URL carries config parameter'
  );
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  assert(
    !(await page.locator('.playground-panel').isVisible()),
    'panel collapses'
  );
  const widthClosed = await page
    .locator('.playground-editor')
    .evaluate((node) => node.getBoundingClientRect().width);
  assert(widthClosed > widthOpen, 'collapsing panel widens editor');
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  assert(await page.locator('.playground-panel').isVisible(), 'panel reopens');
  await setSwitch(page, 'Columns, cards and more', false);
  await page.waitForTimeout(250);
  assert(
    (await editor.innerText()).includes('EDITMARK'),
    'extended schema switch keeps text'
  );
  assert(
    (await page.getByRole('button', { name: /Equation:/ }).count()) === 0,
    'extended schema removes equation nodes'
  );
  config = await readConfig(page);
  assert(config.extendedNodes === false, 'config reflects schema off');
  assert(
    config.comments === false && config.embeds === false,
    'gated fields off'
  );
  await setSwitch(page, 'Columns, cards and more', true);
  await page.waitForTimeout(250);
  assert(
    (await editor.innerText()).includes('EDITMARK'),
    'schema re-enable keeps text'
  );
}

async function verifyUndoAndKeyboard(page) {
  const editor = page.locator('.playground-editor [contenteditable="true"]');
  await setSwitch(page, 'Toolbar', true);
  await editor.locator('p').first().click();
  await page.keyboard.press('End');
  await page.keyboard.type(' ZEDIT');
  await page.waitForTimeout(120);
  assert((await editor.innerText()).includes('ZEDIT'), 'second edit applied');
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await page.waitForTimeout(160);
  assert(!(await editor.innerText()).includes('ZEDIT'), 'undo removes edit');
  await page.getByRole('button', { name: 'Redo', exact: true }).click();
  await page.waitForTimeout(160);
  assert((await editor.innerText()).includes('ZEDIT'), 'redo restores edit');
  const emoji = page.getByRole('switch', { name: 'Emoji picker', exact: true });
  await emoji.focus();
  await page.keyboard.press('Space');
  assert(!(await emoji.isChecked()), 'keyboard toggles setting switch');
  await page.waitForTimeout(100);
  assert((await readConfig(page)).emoji === false, 'emoji config off');
}

async function verifyCopiesAndShare(page, context) {
  const configBlock = page.locator('.playground-export-block').last();
  await configBlock.getByRole('button', { name: 'Copy JSON' }).click();
  await page.waitForTimeout(120);
  const clipboardConfig = JSON.parse(
    await page.evaluate(() => navigator.clipboard.readText())
  );
  assert(clipboardConfig.emoji === false, 'Copy JSON matches state');
  assert(
    (await configBlock.locator('button').innerText()).includes('Copied'),
    'Copy JSON feedback'
  );
  const codeBlock = page.locator('.playground-export-block').first();
  await codeBlock.getByRole('button', { name: 'Copy code' }).click();
  await page.waitForTimeout(120);
  const code = await page.evaluate(() => navigator.clipboard.readText());
  assert(code.includes("import { Editor } from 'heroui-editor'"), 'JSX import');
  assert(code.includes('emoji={false}'), 'JSX mirrors config');
  assert(
    !/(?:bun|npm|pnpm|yarn) (?:add|install)/.test(code),
    'no install command'
  );
  const npmNote = await page.locator('.playground-npm-note').innerText();
  assert(npmNote.includes('Install the package'), 'install notice present');
  assert(!/heroui-editor@\d/.test(npmNote), 'npm notice is not version-pinned');
  assert(
    !npmNote.toLowerCase().includes('not published'),
    'npm notice is published'
  );
  await page.getByRole('button', { name: 'Copy link' }).click();
  await page.waitForTimeout(120);
  const shareUrl = await page.evaluate(() => navigator.clipboard.readText());
  assert(shareUrl.includes('config='), 'share URL carries config');
  const second = await context.newPage();
  await second.goto(shareUrl, { waitUntil: 'domcontentloaded' });
  await waitForPlayground(second);
  assert(
    (await readConfig(second)).emoji === false,
    'share URL restores config'
  );
  await second.close();
}

async function verifyPresets(page) {
  await page.getByRole('button', { name: 'Full', exact: true }).click();
  await page.waitForTimeout(200);
  assert(
    (await page.locator('[data-suggestion-panel]').count()) === 1,
    'Full preset renders suggestions panel'
  );
  assert(
    (await page.getByRole('complementary', { name: 'Comments' }).count()) === 1,
    'Full preset renders comments panel'
  );
  let config = await readConfig(page);
  assert(config.comments && config.suggestionsPanel, 'Full preset config');
  await page.getByRole('button', { name: 'Suggest edits (mock)' }).click();
  await page.waitForTimeout(200);
  assert(
    Number(
      await page
        .locator('[data-suggestion-panel]')
        .getAttribute('data-pending-count')
    ) > 0,
    'mock suggestions create pending items'
  );
  await shot(page, 'full-preset-suggestions');
  await page.getByRole('button', { name: 'Read only', exact: true }).click();
  await page.waitForTimeout(150);
  assert(
    (await page
      .locator('.playground-editor [role="textbox"]')
      .getAttribute('contenteditable')) === 'false',
    'Read only disables editing'
  );
  assert(
    (await page.getByRole('toolbar', { name: 'Formatting' }).count()) === 0,
    'Read only hides toolbar'
  );
  await page.getByRole('button', { name: 'Minimal', exact: true }).click();
  await page.waitForTimeout(250);
  config = await readConfig(page);
  assert(
    config.extendedNodes === false && config.toolbar === false,
    'Minimal preset'
  );
  const resetButton = page.getByRole('button', { name: 'Reset settings' });
  assert(
    (await resetButton.getAttribute('data-slot')) === 'button',
    'Reset settings uses HeroUI Button'
  );
  await resetButton.click();
  await page.waitForTimeout(150);
  config = await readConfig(page);
  assert(
    config.toolbar === true &&
      config.extendedNodes === true &&
      config.comments === false,
    'Reset settings restores writing defaults'
  );
  assert(
    (await page
      .getByRole('button', { name: 'Writing', exact: true })
      .getAttribute('aria-pressed')) === 'true',
    'Writing preset active'
  );
}

async function verifyBuilder(page) {
  const editor = page.locator('.playground-main [role="textbox"]').first();
  const code = page.locator('.playground-code').first();
  await editor.getByText('Edit anything here').click();
  await page.keyboard.press('Home');
  await page.keyboard.type('KEEP');
  // Only the keyboard from here on.
  const press = async (role, name) => {
    const control = page.getByRole(role, { name, exact: true }).first();
    await control.focus();
    await page.keyboard.press('Space');
    await page.waitForTimeout(250);
    assert(
      await control.evaluate((node) => node === document.activeElement),
      `${name} keeps the keyboard`
    );
    assert((await editor.innerText()).includes('KEEP'), `${name} keeps text`);
  };
  await press('radio', 'Document');
  await press('button', 'Tables');
  assert(
    (await code.innerText()).includes('[headings, lists, links, tables]'),
    'the code lists the chosen blocks'
  );
  await editor.focus();
  await page.keyboard.type('+');
  assert((await editor.innerText()).includes('KEEP+'), 'the caret stays');
  await press('radio', 'Chat');
  assert((await code.innerText()).includes('useComposer'), 'chat code');
  await press('radio', 'All features');
}

/** Keeps the form here instead of sending it to StackBlitz. */
async function verifyProject(page) {
  await page.evaluate(() => {
    HTMLFormElement.prototype.submit = function () {
      window.sentProject = [this.action, ...new FormData(this).entries()];
    };
  });
  const box = page.locator('.playground-main [role="textbox"]').first();
  assert((await box.innerText()).includes('KEEP'), 'something was typed');
  const [tab] = await Promise.all([
    page.waitForEvent('popup'),
    page.getByRole('button', { name: 'Open in StackBlitz' }).last().click(),
  ]);
  const sent = await page.waitForFunction(() => window.sentProject);
  const [address, ...fields] = await sent.jsonValue();
  assert(address.startsWith('https://stackblitz.com/run'), address);
  const project = JSON.stringify(fields);
  assert(project.includes('project[files][src/app.tsx]'), 'sends the code');
  assert(!project.includes('KEEP'), 'sends nothing that was typed');
  await tab.close();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download project' }).click(),
  ]);
  assert(download.suggestedFilename() === 'my-editor.zip', 'saves a .zip');
}

export async function verifyEditorAndSettings(browser, report) {
  const context = await browser.newContext({
    viewport: { width: 1296, height: 900 },
    permissions: ['clipboard-read', 'clipboard-write'],
  });
  const page = await context.newPage();
  const errors = trackErrors(page);
  await page.goto(`${baseUrl}/playground`, {
    waitUntil: 'domcontentloaded',
  });
  await waitForPlayground(page);
  await verifyEditAndChrome(page);
  await verifyUndoAndKeyboard(page);
  await verifyCopiesAndShare(page, context);
  await verifyPresets(page);
  await verifyBuilder(page);
  await verifyProject(page);
  await assertNoOverflow(page, 'desktop interactions');
  assert(
    errors.length === 0,
    'interaction console errors: ' + errors.join(' ; ')
  );
  report.checks.push(
    'live props, content preservation, undo/redo, keyboard settings, copy/clipboard, share URL, presets and panel collapse verified'
  );
  await context.close();
}
