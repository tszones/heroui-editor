/**
 * Blocks with items from the registry: buttons, steps, timeline, questions.
 * Inserted, filled, undone and left with the keyboard, then copied, dragged,
 * exported, and read.
 *
 *   BASE_URL=http://127.0.0.1:5273 node tests/e2e/block-items.mjs
 */
import assert from 'node:assert/strict';
import { grab, over } from './block-drag-support.mjs';
import {
  editor,
  insert,
  open as openPage,
  page,
  read,
  run,
  until,
} from './defined-block-support.mjs';

const open = (query = '') => openPage(query, 'block-items');
const press = async (...keys) => {
  for (const key of keys) await page.keyboard.press(key);
};
const reader = page.getByRole('region', { name: 'Reader' });

/** `steps[step[# One | text]]`: short enough to compare. */
const outline = (nodes) =>
  nodes
    .map(({ type, text, children = [] }) => {
      if (type === 'text') return text;
      if (type === 'paragraph') return outline(children) || '-';
      if (type === 'heading') return `# ${outline(children)}`.trim();
      return `${type}[${outline(children)}]`;
    })
    .join(' | ');
const shape = async () => outline(await read());
const expectShape = async (wanted) => {
  try {
    await until(async () => (await shape()) === wanted, 'shape');
  } catch {
    assert.equal(await shape(), wanted);
  }
};

async function checkSteps() {
  await open();
  await insert('steps', 'steps');
  await page.keyboard.type('One');
  await press('Enter');
  await page.keyboard.type('Text');
  await press('Enter', 'Enter');
  await page.keyboard.type('Two');
  await expectShape('steps[step[# One | Text] | step[# Two]] | -');
  await press('Enter', 'Enter', 'Enter');
  await page.keyboard.type('After');
  await expectShape('steps[step[# One | Text] | step[# Two]] | After | -');
  // Each step back is something the writer did.
  await press('Control+z');
  await expectShape('steps[step[# One | Text] | step[# Two]] | - | -');
  for (let tries = 0; tries < 12; tries++) await press('Control+z');
  assert.ok(!(await shape()).includes('steps'), await shape());
  for (let tries = 0; tries < 14; tries++) await press('Control+Shift+z');
  await expectShape('steps[step[# One | Text] | step[# Two]] | After | -');
}

async function checkToolbar() {
  await open();
  await insert('steps', 'steps');
  await page.keyboard.type('One');
  const toolbar = editor.getByRole('toolbar', { name: 'Steps' });
  await toolbar.waitFor();
  await toolbar.getByRole('radio', { name: 'To tick off' }).click();
  await until(async () => (await read())[0].look === 'check', 'look');
  // The caret is still where it was.
  await page.keyboard.type('!');
  await expectShape('steps[step[# One!]] | -');
  await press('Backspace');
  await toolbar.getByRole('button', { name: 'Add step' }).click();
  await page.keyboard.type('Two');
  await expectShape('steps[step[# One] | step[# Two]] | -');
  await reader.getByRole('checkbox').first().press('Space');
  await reader.getByText('1 / 2').waitFor();
  // From the text to the toolbar and back without a mouse.
  await editor.getByText('Two').click();
  await press('End');
  await page.waitForTimeout(100);
  await press('Alt+F10', 'ArrowRight', 'Escape');
  await page.keyboard.type('!');
  await expectShape('steps[step[# One] | step[# Two!]] | -');
}

async function checkTimeline() {
  await open();
  await insert('timeline', 'timeline');
  await page.keyboard.type('2026');
  await press('Enter');
  await page.keyboard.type('Start');
  await press('Enter');
  await page.keyboard.type('Details');
  await press('Enter', 'Enter');
  await page.keyboard.type('2027');
  await press('Enter');
  await page.keyboard.type('Next');
  await expectShape('timeline[moment[# Start | Details] | moment[# Next]] | -');
  const [{ children }] = await read();
  assert.deepEqual(
    children.map(({ date }) => date),
    ['2026', '2027']
  );
}

async function checkQuestions() {
  await open();
  await insert('questions', 'faq');
  await page.keyboard.type('Why?');
  await press('Enter');
  await page.keyboard.type('Because');
  await press('Enter', 'Enter');
  await page.keyboard.type('When?');
  await press('Enter');
  await page.keyboard.type('Soon');
  await expectShape(
    'faq[question[# Why? | Because] | question[# When? | Soon]] | -'
  );
  assert.equal(await reader.getByText('Soon').isVisible(), false);
  await reader.getByText('When?').click();
  await reader.getByText('Soon').waitFor();
}

async function checkButtons() {
  await open();
  await insert('buttons', 'link-buttons');
  await page.keyboard.type('Start');
  await press('Enter');
  await page.keyboard.type('Docs');
  await expectShape('link-buttons[link-button[Start] | link-button[Docs]] | -');
  const link = editor.getByRole('textbox', { name: 'Link' });
  await link.fill('javascript:alert(1)');
  await editor.getByRole('alert').waitFor();
  assert.equal(await reader.getByRole('link').count(), 0);
  await link.fill('example.com/docs');
  await reader.locator('a[href="https://example.com/docs"]').waitFor();
  await press('Enter');
  await page.keyboard.type('!');
  await expectShape(
    'link-buttons[link-button[Start] | link-button[Docs!]] | -'
  );
  await press('Enter', 'Enter');
  await page.keyboard.type('After');
  await expectShape(
    'link-buttons[link-button[Start] | link-button[Docs!]] | After | -'
  );
  const markdown = await page.evaluate(() =>
    window.tools.exportMarkdown(window.editor)
  );
  assert.match(markdown, /Start \[Docs!\]\(https:\/\/example\.com\/docs\)/);
}

const filled = (name, item, extra) => ({
  type: name,
  version: 1,
  ...extra,
  children: ['One', 'Two', 'Three'].map((title) => ({
    type: item,
    version: 1,
    children: [
      {
        type: 'heading',
        tag: 'h3',
        version: 1,
        children: [{ type: 'text', version: 1, text: title }],
      },
      {
        type: 'paragraph',
        version: 1,
        children: [{ type: 'text', version: 1, text: `${title} text` }],
      },
    ],
  })),
});
const set = (...children) =>
  page.evaluate(
    (state) =>
      window.editor.setEditorState(window.editor.parseEditorState(state)),
    JSON.stringify({
      root: {
        type: 'root',
        version: 1,
        children: [
          ...children,
          { type: 'paragraph', version: 1, children: [] },
        ],
      },
    })
  );
const all =
  'steps[step[# One | One text] | step[# Two | Two text] | step[# Three | Three text]]';

async function checkCutAndPaste() {
  await open();
  await set(filled('steps', 'step', { look: 'divided' }));
  await expectShape(`${all} | -`);
  await editor.getByText('One text').click();
  await press('Control+a', 'Control+a', 'Control+a', 'Control+x');
  await until(async () => !(await shape()).includes('One'), 'not cut');
  await press('Control+v');
  await until(async () => (await shape()).includes(all), 'not pasted');
  const pasted = (await read()).find(({ type }) => type === 'steps');
  assert.equal(pasted.look, 'divided');
}

/** An item moves with its title, and a loose paragraph becomes an item. */
async function checkMove() {
  await open();
  await set(filled('steps', 'step', { look: 'line' }));
  await editor.getByText('Three', { exact: true }).click();
  await press('Control+Shift+ArrowUp');
  const moved =
    'steps[step[# One | One text] | step[# Three | Three text] | step[# Two | Two text]]';
  await expectShape(`${moved} | -`);
  await press('Control+z');
  await expectShape(`${all} | -`);
  const start = await grab(page, editor.getByText('Three', { exact: true }));
  await over(page, start, editor.getByText('Two', { exact: true }), { y: 0.1 });
  await page.mouse.up();
  await expectShape(`${moved} | -`);
}

/** From the middle of one item to the middle of another. */
async function checkRange() {
  await open();
  await set(filled('steps', 'step', { look: 'line' }));
  await editor.getByText('One text').click();
  await press('Home');
  await page.keyboard.down('Shift');
  await press('ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'End');
  await page.keyboard.up('Shift');
  await press('Delete');
  await page.keyboard.type('x');
  const left = await shape();
  assert.match(left, /^steps\[step\[# One \| x/);
  assert.ok(!left.includes('Two'), left);
  await press('Control+z', 'Control+z');
  await expectShape(`${all} | -`);
}

async function checkPhone() {
  await page.setViewportSize({ width: 390, height: 800 });
  for (const [name, type] of [
    ['步骤', 'steps'],
    ['时间线', 'timeline'],
    ['常见问题', 'faq'],
    ['按钮', 'link-buttons'],
  ]) {
    await open('?locale=zh-CN');
    await insert(name, type);
    await page.keyboard.type('内容');
    await until(
      () => editor.locator('[data-block-toolbar]:visible').count(),
      'no toolbar'
    );
    const sticksOut = await page.evaluate(
      () =>
        document.documentElement.scrollWidth > innerWidth ||
        [...document.querySelectorAll('[data-block-toolbar]')].some((el) => {
          const { left, right } = el.getBoundingClientRect();
          return left < 0 || right > innerWidth;
        })
    );
    assert.equal(sticksOut, false, `${type} sticks out`);
  }
  await page.setViewportSize({ width: 1000, height: 1100 });
}

await run({
  steps: checkSteps,
  toolbar: checkToolbar,
  timeline: checkTimeline,
  questions: checkQuestions,
  buttons: checkButtons,
  cut: checkCutAndPaste,
  move: checkMove,
  range: checkRange,
  phone: checkPhone,
});
