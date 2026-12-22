/**
 * Colors, saving and counts, and empty documents.
 * BASE_URL=http://localhost:5293 node tests/e2e/panels-page.mjs
 */
import {
  inText,
  open,
  runChecks,
  selectWords,
  until,
} from './panels-support.mjs';
import { assert } from './support.mjs';

const clean = (errors) => assert(errors.length === 0, errors.join('\n'));
const styleOf = (page) =>
  page.evaluate(() => {
    const span = [
      ...document.querySelectorAll('[aria-label="Fixture"] span'),
    ].find((node) => node.textContent === 'second');
    return span?.getAttribute('style') ?? '';
  });

const color = (id, pick) => async (browser) => {
  const { page, errors } = await open(browser, id, 'height=600');
  await selectWords(page, 'second');
  await pick(page);
  await until(async () => /background/.test(await styleOf(page)), 'marked');
  clean(errors);
};

async function markers(browser) {
  const { page, errors } = await open(browser, 'color-markers', 'height=600');
  await selectWords(page, 'second');
  const pen = page.getByRole('button', { name: 'Amber' });
  await pen.click();
  await until(async () => /background/.test(await styleOf(page)), 'marked');
  assert((await pen.getAttribute('aria-pressed')) === 'true', 'pressed');
  await pen.click();
  await until(async () => !/background/.test(await styleOf(page)), 'clean');
  clean(errors);
}

const status = (id) => async (browser) => {
  const { page, editor, errors } = await open(browser, id, 'height=600&empty');
  const area = page.getByRole('region', { name: 'Document status' });
  await editor.click();
  await page.keyboard.type('One two three');
  await area.getByText('3 words').waitFor();
  await area.getByText('Saved', { exact: true }).waitFor({ state: 'attached' });
  await until(
    () =>
      page.evaluate(() =>
        localStorage.getItem('document')?.includes('One two three')
      ),
    'stored'
  );
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new Error('full');
    };
  });
  await page.keyboard.type(' four');
  await area.getByText('Could not save').waitFor({ state: 'attached' });
  await page.evaluate(() => {
    delete Storage.prototype.setItem;
    Storage.prototype.setItem = () => {};
  });
  await page.keyboard.press('F6');
  await page.keyboard.press('Enter');
  await area.getByText('Saved', { exact: true }).waitFor({ state: 'attached' });
  await page.keyboard.press('Escape');
  await until(() => inText(page), 'back in the text');
  clean(errors);
};

async function goal(browser) {
  const { page, editor, errors } = await open(
    browser,
    'status-goal',
    'height=600&empty'
  );
  await editor.click();
  await page.keyboard.type('word '.repeat(50));
  await page.getByRole('button', { name: 'Lower the goal' }).click();
  await page.getByLabel('Goal reached').waitFor();
  clean(errors);
}

const start = async (browser, id) => {
  const opened = await open(browser, id, 'height=700&empty');
  // A drop area may cover the middle.
  await opened.editor.click({ position: { x: 60, y: 25 } });
  return {
    ...opened,
    area: opened.page.getByRole('region', { name: 'Start a document' }),
  };
};

async function blocks(browser) {
  const { page, editor, area, errors } = await start(browser, 'empty-blocks');
  await page.keyboard.press('F6');
  await page.keyboard.press('Enter');
  await until(() => inText(page), 'ready to write');
  await page.keyboard.type('Title');
  await editor.locator('h1', { hasText: 'Title' }).waitFor();
  assert((await area.count()) === 0, 'leaves with the first word');
  await page.keyboard.press('Control+a');
  await page.keyboard.press('Backspace');
  await page.keyboard.press('Backspace');
  await area.waitFor();
  clean(errors);
}

async function templates(browser) {
  const { page, editor, area, errors } = await start(
    browser,
    'empty-templates'
  );
  await area.getByRole('button', { name: 'Weekly plan' }).click();
  await editor.locator('h1', { hasText: 'This week' }).waitFor();
  assert((await editor.locator('li').count()) >= 3, 'checklist');
  await page.keyboard.press('Control+z');
  await area.waitFor();
  clean(errors);
}

async function file(browser) {
  const { page, editor, area, errors } = await start(browser, 'empty-file');
  const input = area.locator('input[type=file]');
  const wrong = { name: 'a.pdf', mimeType: 'application/pdf' };
  await input.setInputFiles({ ...wrong, buffer: Buffer.from('x') });
  await area.getByRole('alert').waitFor();
  await input.setInputFiles({
    name: 'a.md',
    mimeType: 'text/markdown',
    buffer: Buffer.from('# From a file\n\nHello **there**'),
  });
  await editor.locator('h1', { hasText: 'From a file' }).waitFor();
  await editor.locator('strong', { hasText: 'there' }).waitFor();
  await until(() => inText(page), 'back in the text');
  clean(errors);
}

const inPopover = (role) => async (page) => {
  await page.getByRole('button', { name: 'Color', exact: true }).click();
  await page.getByRole(role, { name: 'Amber' }).last().click();
};

await runChecks({
  'color-palette': color('color-palette', inPopover('button')),
  'color-names': color('color-names', inPopover('menuitemradio')),
  'color-markers': markers,
  'status-line': status('status-line'),
  'status-pill': status('status-pill'),
  'status-goal': goal,
  'empty-blocks': blocks,
  'empty-templates': templates,
  'empty-file': file,
});
