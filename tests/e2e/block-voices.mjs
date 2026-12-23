/**
 * Pros and cons, people and audio from the registry: inserted, filled, undone
 * and left with the keyboard, then exported and read.
 *
 *   BASE_URL=http://127.0.0.1:5273 node tests/e2e/block-voices.mjs
 */
import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import {
  expectShape,
  open,
  press,
  reader,
  undoTo,
} from './block-items-support.mjs';
import {
  editor,
  insert,
  page,
  read,
  run,
  until,
} from './defined-block-support.mjs';

const tune = '/samples/garden-tune.mp3';
const exported = () =>
  page.evaluate(() => ({
    html: window.tools.exportHtml(window.editor),
    markdown: window.tools.exportMarkdown(window.editor),
  }));
const side = (...lines) => `pros-cons-side[${lines.join(' | ')}]`;

async function checkSides() {
  await open();
  await insert('pros', 'pros-cons');
  await expectShape(
    `pros-cons[${side('# Pros', '-')} | ${side('# Cons', '-')}] | -`
  );
  // Writing starts below the title that is there already.
  await page.keyboard.type('Cheap');
  await press('Enter');
  await page.keyboard.type('Quick');
  await press('Enter', 'Enter');
  await page.keyboard.type('Loud');
  const both = `pros-cons[${side('# Pros', 'Cheap', 'Quick')} | ${side('# Cons', 'Loud')}]`;
  await expectShape(`${both} | -`);
  const toolbar = editor.getByRole('toolbar', { name: 'Pros and cons' });
  await toolbar.getByRole('radio', { name: 'Colored cards' }).click();
  assert.equal(await toolbar.getByText('Add side').count(), 0);
  // There is no third side, so an empty line leads out.
  await press('Enter', 'Enter');
  await page.keyboard.type('After');
  await expectShape(`${both} | After | -`);
  const { html, markdown } = await exported();
  assert.match(markdown, /### Pros\n\nCheap\n\nQuick/);
  assert.match(html, /Cons[\s\S]*Loud/);
  await reader.getByText('Quick').waitFor();
  await undoTo('-', 40);
}

async function checkPeople() {
  await open('?upload=1');
  await insert('people', 'people');
  await page.keyboard.type('Ida');
  await press('Enter');
  await page.keyboard.type('Greenhouse');
  const tools = editor.getByRole('toolbar', { name: 'Person', exact: true });
  await press('Alt+F10');
  await page.keyboard.type('javascript:alert(1)');
  await press('Enter');
  await tools.getByRole('alert').waitFor();
  await press('Control+a');
  await page.keyboard.type('/samples/person-1.webp');
  // Half an address is not loaded.
  assert.equal(await reader.locator('img').count(), 0);
  await press('Escape');
  await reader.locator('img[src$="person-1.webp"]').waitFor();
  await press('Enter', 'Enter');
  await page.keyboard.type('Ben');
  await expectShape('people[person[# Ida | Greenhouse] | person[# Ben]] | -');
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    tools.last().getByRole('button', { name: 'From device' }).click(),
  ]);
  assert.equal(chooser.isMultiple(), false);
  await chooser.setFiles({
    name: 'ben',
    mimeType: 'image/png',
    buffer: Buffer.from('png'),
  });
  await until(
    async () => (await read())[0].children[1].src === '/samples/hills.webp?ben',
    'upload'
  );
  await editor.getByText('Ben').click();
  await press('End', 'Enter', 'Enter', 'Enter');
  await page.keyboard.type('After');
  await expectShape(
    'people[person[# Ida | Greenhouse] | person[# Ben]] | After | -'
  );
}

async function checkAudio() {
  await open();
  await insert('audio', 'audio');
  // The caret waits in the field for the address.
  await page.keyboard.type('http://example.com/a.mp3');
  await press('Enter');
  await editor.getByRole('alert').waitFor();
  await press('Control+a');
  await page.keyboard.type(tune);
  await press('Enter');
  await page.keyboard.type('A tune');
  await expectShape('audio[A tune] | -');
  await reader.getByText('0:00 / 0:30').waitFor();
  await reader.getByRole('button', { name: 'Play' }).click();
  await reader.getByRole('button', { name: 'Pause' }).waitFor();
  await until(
    async () => (await reader.getByText('0:00 / 0:30').count()) === 0,
    'time'
  );
  await reader.getByRole('button', { name: 'Pause' }).click();
  await editor.getByText('A tune').click();
  await editor.getByRole('radio', { name: 'With speed' }).click();
  await reader.getByRole('button', { name: 'Forward 30 seconds' }).click();
  await reader.getByText('0:30 / 0:30').waitFor();
  await reader.getByRole('button', { name: 'Speed 1×' }).click();
  await reader.getByRole('button', { name: 'Speed 1.25×' }).waitFor();
  const { html, markdown } = await exported();
  assert.match(markdown, /\[A tune\]\(\/samples\/garden-tune\.mp3\)/);
  assert.match(html, /<audio[^>]*controls[^>]*garden-tune\.mp3/);
  await editor.getByText('A tune').click();
  await press('End', 'Enter');
  await page.keyboard.type('After');
  await expectShape('audio[A tune] | After | -');
}

async function checkRecording() {
  await open('?upload=1');
  await insert('audio', 'audio');
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    editor.getByRole('button', { name: 'From device' }).first().click(),
  ]);
  await chooser.setFiles({
    name: 'talk',
    mimeType: 'audio/mpeg',
    buffer: Buffer.from('mp3'),
  });
  await until(async () => (await read())[0].src === `${tune}?talk`, 'upload');
  await reader.getByText('0:00 / 0:30').waitFor();
}

await run({
  sides: checkSides,
  people: checkPeople,
  audio: checkAudio,
  recording: checkRecording,
});
