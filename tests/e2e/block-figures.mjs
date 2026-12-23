/**
 * Pictures, charts and numbers from the registry: inserted, filled, undone and
 * left with the keyboard, then exported and read.
 *
 *   BASE_URL=http://127.0.0.1:5273 node tests/e2e/block-figures.mjs
 */
import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { expectShape, open, press, reader } from './block-items-support.mjs';
import {
  editor,
  insert,
  page,
  read,
  run,
  until,
} from './defined-block-support.mjs';

const picture = '/samples/hills.webp';
const exported = () =>
  page.evaluate(() => ({
    html: window.tools.exportHtml(window.editor),
    markdown: window.tools.exportMarkdown(window.editor),
    reader: window.tools.renderDocumentHtml(
      window.editor.getEditorState().toJSON()
    ),
  }));
const files = (...names) =>
  names.map((name) => ({
    name,
    mimeType: 'image/png',
    buffer: Buffer.from('png'),
  }));

async function checkPictures() {
  await open();
  await insert('gallery', 'gallery');
  // The caret waits in the field for the address.
  await page.keyboard.type('javascript:alert(1)');
  await press('Enter');
  await editor.getByRole('alert').waitFor();
  await press('Control+a');
  await page.keyboard.type(`${picture}?1`);
  await press('Enter');
  await page.keyboard.type('One');
  await press('Enter');
  await page.waitForTimeout(100);
  await page.keyboard.type(`${picture}?2`);
  await press('Enter');
  await page.waitForTimeout(100);
  // A picture without a caption stays when Enter goes on.
  await press('Enter');
  await expectShape(
    'gallery[gallery-picture[One] | gallery-picture[] | gallery-picture[]] | -'
  );
  await page.waitForTimeout(100);
  await press('Enter', 'Enter');
  await page.keyboard.type('After');
  await expectShape(
    'gallery[gallery-picture[One] | gallery-picture[]] | After | -'
  );
  const { html, markdown, reader: read } = await exported();
  assert.match(markdown, /!\[One\]\(\/samples\/hills\.webp\?1\)/);
  for (const text of [html, read]) assert.match(text, /hills\.webp\?2/);
}

async function checkUploads() {
  await open('?upload=1');
  await insert('gallery', 'gallery');
  const choose = async (button, list) => {
    const [chooser] = await Promise.all([
      page.waitForEvent('filechooser'),
      button.click(),
    ]);
    await chooser.setFiles(list);
  };
  await choose(
    editor.getByRole('button', { name: 'From device' }),
    files('a', 'b')
  );
  await until(async () => (await read())[0].children.length === 2, 'two');
  const toolbar = editor.getByRole('toolbar', { name: 'Pictures' });
  await page.keyboard.type('Second');
  await choose(
    toolbar.getByRole('button', { name: 'Add pictures' }),
    files('c', 'bad')
  );
  await toolbar.getByRole('button', { name: 'Upload failed' }).waitFor();
  const [{ children }] = await read();
  assert.deepEqual(
    children.map(({ src }) => src),
    ['a', 'b', 'c'].map((name) => `${picture}?${name}`)
  );
  // Three files are one step back, not three.
  await editor.getByText('Second').click();
  await press('Control+z');
  await until(async () => (await read())[0].children.length === 2, 'undo');
}

async function checkLooks() {
  await open('?upload=1');
  await insert('gallery', 'gallery');
  for (const name of ['1', '2']) {
    await page.keyboard.type(`${picture}?${name}`);
    await press('Enter');
    await page.keyboard.type(`Number ${name}`);
    if (name === '1') await press('Enter');
    await page.waitForTimeout(100);
  }
  const toolbar = editor.getByRole('toolbar', { name: 'Pictures' });
  await toolbar.getByRole('radio', { name: 'One by one' }).click();
  await reader.getByText('1 / 2').waitFor();
  await reader.getByRole('button', { name: 'Next picture' }).click();
  await reader.getByText('2 / 2').waitFor();
  await editor.getByText('Number 1').click();
  await toolbar.getByRole('radio', { name: 'Before and after' }).click();
  const slider = reader.getByRole('slider', { name: 'Before and after' });
  await slider.press('End');
  const clip = await reader
    .locator('img')
    .nth(1)
    .evaluate((image) => getComputedStyle(image).clipPath);
  assert.match(clip, /100%/);
}

async function checkChart() {
  await open();
  await insert('chart', 'chart');
  await page.keyboard.type('Visitors');
  await expectShape('chart[Visitors] | -');
  const cell = (row, column) =>
    editor.getByRole('textbox', {
      name: `Row ${row}, Column ${column}`,
      exact: true,
    });
  await cell(2, 1).fill('Jan');
  await cell(2, 2).fill('1,200');
  await reader.getByText('Jan', { exact: true }).first().waitFor();
  await reader.locator('svg text').getByText('1,200').waitFor();
  // Enter goes down, and past the end it adds a row.
  await cell(4, 2).press('Enter');
  await page.waitForTimeout(100);
  await page.keyboard.type('Dec');
  await until(async () => (await read())[0].cells[4]?.[0] === 'Dec', 'row');
  // Rows from a spreadsheet fill the table from the field with the caret.
  await page.evaluate(() =>
    navigator.clipboard.writeText('\tThis\tLast\nQ1\t10\t20\nQ2\t30\t-5\n')
  );
  await cell(1, 1).focus();
  await press('Control+v');
  await until(async () => (await read())[0].cells[0].length === 3, 'paste');
  assert.deepEqual((await read())[0].cells.slice(0, 3), [
    ['', 'This', 'Last'],
    ['Q1', '10', '20'],
    ['Q2', '30', '-5'],
  ]);
  for (const kind of ['Lines', 'Shares']) {
    await editor.getByText('Visitors').click();
    await editor.getByRole('radio', { name: kind }).click();
  }
  await reader.getByText('%').first().waitFor();
  const { html, markdown, reader: static_ } = await exported();
  assert.match(markdown, /Visitors\n\n\| {2}\| This \| Last \|\n\| --- \|/);
  for (const text of [html, static_]) assert.match(text, /<svg[\s\S]*Q1/);
  await editor.getByText('Visitors').click();
  await press('End', 'Enter');
  await page.keyboard.type('After');
  await expectShape('chart[Visitors] | After | -');
}

async function checkNumbers() {
  await open();
  await insert('numbers', 'stats');
  await page.keyboard.type('1,284');
  await press('Enter');
  await page.keyboard.type('People');
  await press('Enter', 'Enter');
  await page.keyboard.type('40');
  await expectShape('stats[stat[# 1,284 | People] | stat[# 40]] | -');
  await editor.getByRole('radio', { name: 'Up' }).last().click();
  await reader.getByRole('img', { name: '↑' }).waitFor();
  await press('Enter', 'Enter', 'Enter');
  await page.keyboard.type('After');
  await expectShape('stats[stat[# 1,284 | People] | stat[# 40]] | After | -');
}

await run({
  pictures: checkPictures,
  uploads: checkUploads,
  looks: checkLooks,
  chart: checkChart,
  numbers: checkNumbers,
});
