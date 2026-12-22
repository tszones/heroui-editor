import {
  createChecks,
  handle,
  launchEngine,
  readDoc,
  readJson,
  same,
  settle,
} from './block-actions-support.mjs';
import {
  drag,
  drop,
  ghost,
  grab,
  line,
  lineBox,
  over,
} from './block-drag-support.mjs';
import {
  expectSelected,
  mod,
  press,
  spoken,
} from './block-selection-support.mjs';
import { assert } from './support.mjs';

const { check, finish } = createChecks(await launchEngine());

const plain = { doc: 'Alpha\nBeta\nGamma\nDelta' };
const inOrder = (names) => names.split(' ').join('\n');

await check('up and down', plain, async ({ page, content }) => {
  const before = await readJson(page);
  const start = await grab(page, content.getByText('Alpha'));
  await over(page, start, content.getByText('Gamma'), { y: 0.8 });
  const below = await lineBox(page);
  await over(page, start, content.getByText('Delta'), { y: 0.2 });
  same((await lineBox(page)).y, below.y, 'one line for one gap');
  await over(page, start, content.getByText('Beta'), { y: 0.2 });
  assert((await line(page).count()) === 0, 'no line where it is already');
  await over(page, start, content.getByText('Gamma'), { y: 0.8 });
  await drop(page);
  same(await readDoc(page), inOrder('Beta Gamma Alpha Delta'), 'moved');
  same(await spoken(page), 'Moved to 3 of 4', 'announced');
  await expectSelected(page, 'Alpha', 'still marked');
  await press(page, `${mod}+z`);
  same(await readJson(page), before, 'undo');
  await press(page, `${mod}+Shift+z`);
  same(await readDoc(page), inOrder('Beta Gamma Alpha Delta'), 'redo');
});

const typeThenDrag = async (page, content) => {
  await content.getByText('Delta').click();
  await page.keyboard.press('End');
  await page.keyboard.type('!');
  // Long enough for a step of its own in the history.
  await page.waitForTimeout(400);
  const [alpha, gamma] = ['Alpha', 'Gamma'].map((t) => content.getByText(t));
  await drag(page, alpha, gamma, { y: 0.8 });
  await press(page, `${mod}+z`);
  same(await readDoc(page), inOrder('Alpha Beta Gamma Delta!'), 'undo');
};

await check('undo selects the block again', plain, async (opened) => {
  const { page, content } = opened;
  await typeThenDrag(page, content);
  await expectSelected(page, 'Alpha', 'as before the drop');
  await press(page, 'Enter');
  await page.keyboard.type('?');
  await settle(page);
  same(await readDoc(page), inOrder('Alpha? Beta Gamma Delta!'), 'Enter types');
});

const noSelection = { ...plain, query: { noselection: '1' } };
await check('undo without block selection', noSelection, async (opened) => {
  const { page, content } = opened;
  await typeThenDrag(page, content);
  await page.keyboard.type('?');
  await settle(page);
  same(await readDoc(page), inOrder('Alpha Beta Gamma Delta!?'), 'the caret');
});

await check('canceling', plain, async ({ page, content }) => {
  const start = await grab(page, content.getByText('Alpha'));
  await over(page, start, content.getByText('Gamma'), { y: 0.8 });
  await page.keyboard.press('Escape');
  await ghost(page).waitFor({ state: 'detached' });
  assert((await line(page).count()) === 0, 'Escape takes the line away');
  await page.mouse.up();
  await settle(page);
  same(await readDoc(page), plain.doc, 'nothing moved');

  await grab(page, content.getByText('Alpha'));
  await page.mouse.move(640, 700, { steps: 6 });
  await settle(page);
  assert((await line(page).count()) === 0, 'no line far below the document');
  await drop(page);
  same(await readDoc(page), plain.doc, 'nothing moved');

  await grab(page, content.getByText('Alpha'));
  await drop(page);
  assert((await page.getByRole('menu').count()) === 0, 'no menu after a drag');
  await handle(page).focus();
  await press(page, 'Enter');
  await page.getByRole('menu').first().waitFor();
  await press(page, 'Escape');
  await content.getByText('Alpha').hover();
  await handle(page).click();
  await page.getByRole('menu').first().waitFor();
});

await check(
  'in and out of a callout',
  {
    doc: 'Alpha\n<callout>\n  Note\n  More\n``` one\\ntwo\nEnd',
    query: { styles: '' },
  },
  async ({ page, content }) => {
    const before = await readJson(page);
    const text = (name) => content.getByText(name, { exact: true });
    await drag(page, text('Alpha'), text('Note'), { y: 0.8 });
    const joined = '<callout>\n  Note\n  Alpha\n  More';
    assert((await readDoc(page)).startsWith(joined), 'in');
    await drag(page, text('Note'), text('End'), { y: 0.8 });
    assert((await readDoc(page)).endsWith('End\nNote'), 'out again');
    await drag(page, text('End'), text('Alpha'), { y: 0.2 });
    await drag(page, text('More'), text('Note'), { x: 0.96 });
    const beside = '<sideBySide>\n  |\n    Note\n  |\n    More';
    assert((await readDoc(page)).endsWith(beside), 'beside a line');
    for (let step = 0; step < 4; step++) await press(page, `${mod}+z`);
    same(await readJson(page), before, 'four steps back');
  }
);

await check('making columns', plain, async ({ page, content }) => {
  const before = await readJson(page);
  await drag(page, content.getByText('Alpha'), content.getByText('Gamma'), {
    x: 0.96,
  });
  const two = '<sideBySide>\n  |\n    Gamma\n  |\n    Alpha';
  same(await readDoc(page), `Beta\n${two}\nDelta`, 'two columns');
  const [left, right] = await Promise.all(
    ['Gamma', 'Alpha'].map((name) => content.getByText(name).boundingBox())
  );
  assert(right.x > left.x + 300 && right.y === left.y, 'side by side');
  const grip = await handle(page).boundingBox();
  const gap = right.x - grip.x - grip.width;
  assert(gap >= 0 && gap < 12, `the handle is beside the block: ${gap}`);

  const start = await grab(page, content.getByText('Delta'));
  const set = await content.locator('[data-split]').boundingBox();
  await page.mouse.move(set.x + set.width / 2 - 24, set.y + 14, { steps: 8 });
  await settle(page);
  const mark = await lineBox(page);
  assert(mark.height > 20 && mark.width < 5, 'an upright line between them');
  await drop(page);
  assert(start.x < set.x, 'from the margin');
  same(
    await readDoc(page),
    'Beta\n<sideBySide>\n  |\n    Gamma\n  |\n    Delta\n  |\n    Alpha',
    'three columns'
  );

  await drag(page, content.getByText('Delta'), content.getByText('Beta'), {
    x: 0.1,
    y: 0.1,
  });
  same(await readDoc(page), `Delta\nBeta\n${two}`, 'the empty column is gone');
  await drag(page, content.getByText('Alpha'), content.getByText('Beta'), {
    x: 0.1,
    y: 0.1,
  });
  same(await readDoc(page), inOrder('Delta Alpha Beta Gamma'), 'no columns');
  for (let step = 0; step < 4; step++) await press(page, `${mod}+z`);
  same(await readJson(page), before, 'four steps back');
});

await check(
  'in and out of a section, a quote and a list',
  { doc: 'Alpha\n<toggle> Title\n  Inside\n- One\n- Two\n> Quote\nEnd' },
  async ({ page, content }) => {
    const before = await readJson(page);
    const text = (name) => content.getByText(name, { exact: true });
    await drag(page, text('Alpha'), text('Inside'), { y: 0.8 });
    assert(
      (await readDoc(page)).startsWith('<toggle> Title\n  Inside\n  Alpha')
    );
    await drag(page, text('Inside'), text('End'), { y: 0.8 });
    assert((await readDoc(page)).endsWith('End\nInside'), 'out again');
    await drag(page, text('End'), text('Two'), { y: 0.2 });
    assert((await readDoc(page)).includes('- One\n- End\n- Two'), 'an item');
    await drag(page, text('Two'), text('Two'), { by: 34 });
    assert((await readDoc(page)).includes('- End\n  - Two'), 'nested');
    await drag(page, text('Alpha'), text('Quote'), { y: 0.8, by: 40 });
    assert((await readDoc(page)).includes('>\n  Quote\n  Alpha'), 'quoted');
    for (let step = 0; step < 5; step++) await press(page, `${mod}+z`);
    same(await readJson(page), before, 'five steps back');
  }
);

await check('several blocks at once', plain, async ({ page, content }) => {
  const before = await readJson(page);
  await content.getByText('Alpha').click();
  await press(page, 'Escape', 'Shift+ArrowDown');
  const start = await grab(page, content.getByText('Beta'));
  const shown = (await ghost(page).innerText()).split(/\s+/).join(' ');
  same(shown, 'Alpha Beta 2', 'both, and a count');
  await over(page, start, content.getByText('Delta'), { y: 0.8 });
  await drop(page);
  same(await readDoc(page), inOrder('Gamma Delta Alpha Beta'), 'moved');
  await expectSelected(page, 'Alpha | Beta', 'still selected');
  await press(page, `${mod}+z`);
  same(await readJson(page), before, 'one step back');
  await expectSelected(page, 'Alpha | Beta', 'and still selected');
});

await check('from a table', {}, async ({ page, content }) => {
  const cell = content.locator('td, th').first();
  await cell.click();
  await page.keyboard.type('Cell');
  await settle(page);
  await drag(page, cell, content.getByText('A paragraph'), { y: 0.2 });
  const doc = await readDoc(page);
  assert(doc.startsWith('# Release notes\n<table>\nA paragraph'), doc);
  assert((await cell.innerText()).includes('Cell'), 'with its text');
});

await check(
  'right to left',
  { doc: '- One\n- Two\nEnd', query: { dir: 'rtl' } },
  async ({ page, content }) => {
    await drag(page, content.getByText('Two'), content.getByText('Two'), {
      by: -34,
    });
    same(await readDoc(page), '- One\n  - Two\nEnd', 'left nests');
    await drag(page, content.getByText('End'), content.getByText('One'), {
      x: 0.03,
    });
    same(
      await readDoc(page),
      '<sideBySide>\n  |\n    - One\n      - Two\n  |\n    End',
      'the left end is the second column'
    );
    const [first, second] = await Promise.all(
      ['One', 'End'].map((name) => content.getByText(name).boundingBox())
    );
    assert(first.x > second.x, 'the first column is on the right');
  }
);

await check(
  'two editors',
  { ...plain, query: { two: '1' } },
  async ({ page, content }) => {
    const start = await grab(page, content.getByText('Alpha'));
    const second = page.locator('[aria-label="Fixture 2"]');
    await over(page, start, second.getByText('Delta'), { y: 0.8 });
    assert((await line(page).count()) === 0, 'not into the other document');
    await drop(page);
    same(await readDoc(page, 0), plain.doc, 'the first is as before');
    same(await readDoc(page, 1), plain.doc, 'and the second');
  }
);

await check(
  'read-only',
  { ...plain, query: { readonly: '1' } },
  async ({ page, content }) => {
    await content.getByText('Alpha').hover();
    await settle(page);
    assert((await handle(page).count()) === 0, 'no handle to drag');
  }
);

await finish();
