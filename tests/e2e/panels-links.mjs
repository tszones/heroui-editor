/**
 * Link panels: pointer, keyboard, unsafe addresses, undo.
 * BASE_URL=http://localhost:5293 node tests/e2e/panels-links.mjs
 */
import {
  inText,
  open,
  runChecks,
  selectWords,
  until,
} from './panels-support.mjs';
import { assert } from './support.mjs';

const panel = (page) => page.getByRole('region', { name: 'Link', exact: true });
const url = (page) => page.getByRole('textbox', { name: 'Link URL' });
const links = (editor) =>
  editor
    .locator('a')
    .evaluateAll((all) =>
      all.map((a) => `${a.textContent}=${a.getAttribute('href')}`)
    );
const gone = (page, when = '') =>
  until(async () => (await panel(page).count()) === 0, `closed ${when}`);
const focused = (locator) =>
  until(() => locator.evaluate((e) => e === document.activeElement), 'focused');

async function hoverCard(browser) {
  const { page, editor, errors } = await open(
    browser,
    'link-card',
    'height=600'
  );
  await editor.locator('a').hover();
  await panel(page).waitFor();
  await page.getByRole('button', { name: 'Copy link' }).click();
  await until(
    () =>
      page.evaluate(
        async () =>
          (await navigator.clipboard.readText()) === 'https://example.com/visit'
      ),
    'copied'
  );
  // The tooltip of the button is open and must not take the Escape.
  await page.getByRole('button', { name: 'Edit link' }).focus();
  await page.keyboard.press('Shift');
  await page.waitForTimeout(800);
  await page.mouse.move(600, 700);
  // Pressing a button moved focus into the card, so it waits for Escape.
  await page.keyboard.press('Escape');
  await gone(page, 'by Escape');
  await until(() => inText(page), 'back in the text');
  await editor.locator('a').hover();
  await panel(page).waitFor();
  await page.mouse.move(600, 700);
  await gone(page, 'after leaving');
  await editor.locator('a').hover();
  await page.getByRole('button', { name: 'Edit link' }).click();
  await focused(url(page));
  await url(page).fill('javascript:alert(1)');
  await page.keyboard.press('Enter');
  await page.getByRole('alert').waitFor();
  await url(page).fill('example.org');
  await page.keyboard.press('Enter');
  await gone(page, 'after saving');
  assert(
    (await links(editor)).join() === 'the guide=https://example.org',
    'saved'
  );
  await page.keyboard.press('Control+z');
  assert(
    (await links(editor)).join() === 'the guide=https://example.com/visit',
    'one undo'
  );
  assert(errors.length === 0, errors.join('\n'));
}

/** Escape goes back one layer at a time. */
async function layers(browser) {
  const { page, editor } = await open(browser, 'link-card', 'height=600');
  await editor.locator('a').click();
  await page.keyboard.press('Control+k');
  await focused(url(page));
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Edit link' }).waitFor();
  await page.keyboard.press('Escape');
  await gone(page);
  await until(() => inText(page), 'back in the text');
}

async function addWith(browser, id) {
  const { page, editor, errors } = await open(browser, id, 'height=600');
  await selectWords(page, 'second paragraph');
  await page.keyboard.press('Control+k');
  const field =
    id === 'link-picker'
      ? page.getByRole('combobox', { name: /Search pages/ })
      : url(page);
  await focused(field);
  await page.keyboard.type('javascript:alert(1)');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(150);
  assert((await links(editor)).length === 1, 'unsafe address refused');
  await field.fill('heroui.com/docs');
  await page.keyboard.press('Enter');
  await gone(page);
  assert(
    (await links(editor))[1] === 'second paragraph=https://heroui.com/docs',
    'added'
  );
  await until(() => inText(page), 'back in the text');
  await page.keyboard.press('Control+z');
  assert((await links(editor)).length === 1, 'one undo');
  assert(errors.length === 0, errors.join('\n'));
}

async function pickPage(browser) {
  const { page, editor } = await open(browser, 'link-picker', 'height=600');
  await editor.locator('p').nth(1).click();
  await page.keyboard.press('End');
  await page.keyboard.press('Control+k');
  await focused(page.getByRole('combobox'));
  await page.keyboard.type('the');
  await until(
    async () => (await page.getByRole('option').count()) === 1,
    'filtered'
  );
  await page.keyboard.press('Enter');
  await gone(page);
  assert(
    (await links(editor))[1] === 'Themes=/docs/themes',
    'page title inserted'
  );
  await page.keyboard.press('Control+k');
  await panel(page).waitFor();
  await page.keyboard.press('Escape');
  await gone(page);
  await until(() => inText(page), 'back in the text');
}

/** Both toolbars open the panel instead of their own field. */
async function toolbarButton(browser) {
  const { page } = await open(browser, 'link-inline', 'height=600');
  await selectWords(page, 'second paragraph');
  const toolbar = page.locator(
    '[data-editor-floating-toolbar][data-state=open]'
  );
  await toolbar.getByRole('button', { name: 'Link' }).click();
  await focused(url(page));
  assert(
    (await page.getByPlaceholder('Paste or type a link').count()) === 1,
    'one field'
  );
}

async function pasteUrl(browser) {
  const { page, editor } = await open(browser, 'link-card', 'height=600');
  const paste = async (value) => {
    await selectWords(page, 'second paragraph');
    await page.evaluate((text) => navigator.clipboard.writeText(text), value);
    await page.keyboard.press('Control+v');
    await page.waitForTimeout(200);
  };
  await paste('https://heroui.com');
  assert(
    (await links(editor))[1] === 'second paragraph=https://heroui.com',
    'linked'
  );
  await page.keyboard.press('Control+z');
  await paste('javascript:alert(1)');
  assert((await links(editor)).length === 1, 'stays plain text');
}

async function readOnly(browser) {
  const { page } = await open(browser, 'link-card', 'height=600&readonly');
  await page.locator('[aria-label="Fixture"] a').hover();
  await page.getByRole('button', { name: 'Copy link' }).waitFor();
  assert(
    (await page.getByRole('button', { name: 'Edit link' }).count()) === 0,
    'no edit'
  );
}

await runChecks({
  hoverCard,
  layers,
  addInPlace: (b) => addWith(b, 'link-inline'),
  addWithPicker: (b) => addWith(b, 'link-picker'),
  pickPage,
  toolbarButton,
  pasteUrl,
  readOnly,
});
