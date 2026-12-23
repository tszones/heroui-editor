import {
  createChecks,
  engine,
  focused,
  launchEngine,
  openMenu,
  readDoc,
  readJson,
  same,
  selectedBlocks,
  settle,
} from './block-actions-support.mjs';
import {
  doc,
  expectSelected,
  highlights,
  mod,
  press,
  spoken,
} from './block-selection-support.mjs';
import { assert } from './support.mjs';

const { check, finish } = createChecks(await launchEngine());
const isChromium = engine === 'chromium';

await check('keyboard only', { doc }, async ({ page, content }) => {
  const before = await readJson(page);
  await content.getByText('Beta').click();
  await press(page, 'Escape');
  await expectSelected(page, 'Beta', 'Escape selects the block');
  assert((await highlights(page).count()) === 1, 'one highlight');
  same(await spoken(page), 'Text selected: Beta', 'announced');
  await press(page, 'Shift+ArrowDown', 'Shift+ArrowDown');
  await expectSelected(page, 'Beta | One | Two', 'Shift adds blocks');
  assert((await highlights(page).count()) === 1, 'neighbors share a highlight');
  same(await spoken(page), '3 blocks selected', 'count announced');
  await press(page, `${mod}+Shift+ArrowUp`);
  same(
    (await readDoc(page)).split('\n').slice(0, 5).join('\n'),
    'Beta\n- One\n  - Deep\n- Two\nAlpha',
    'moved up'
  );
  same(await spoken(page), 'Moved to 1 of 7', 'place announced');
  await press(page, `${mod}+z`);
  same(await readJson(page), before, 'undo');
  await expectSelected(page, 'Beta | One | Two', 'undo keeps the selection');

  await press(page, `${mod}+/`);
  await page.getByRole('menu').first().waitFor();
  await page.keyboard.type('heading 2');
  await press(page, 'Enter');
  await focused(page);
  same(
    (await readDoc(page)).split('\n').slice(0, 4).join('\n'),
    'Alpha\n## Beta\n## One\n- Deep',
    'converted from the menu'
  );
  await expectSelected(page, 'Beta | One | Two', 'still selected');
  await press(page, `${mod}+z`);
  same(await readJson(page), before, 'undo the conversion');

  await press(page, 'ArrowUp', 'Enter');
  await page.keyboard.type('!');
  await settle(page);
  assert((await readDoc(page)).startsWith('Alpha!\n'), 'Enter goes to the end');
  assert((await highlights(page).count()) === 0, 'no highlight in the text');
});

const plain = { doc: 'Alpha\nBeta\nEnd' };
await check('Escape twice leaves', plain, async ({ page, content }) => {
  await content.getByText('Beta').click();
  await press(page, 'Escape');
  assert(
    await content.evaluate((root) => document.activeElement === root),
    'the document keeps the focus'
  );
  await press(page, 'x', 'Space');
  same(await readDoc(page), plain.doc, 'letters do nothing');
  await press(page, 'Escape');
  await expectSelected(page, '', 'nothing selected');
  assert(
    await page.evaluate(() => document.activeElement === document.body),
    'the focus is out of the document'
  );
  await press(page, 'Tab');
  assert(
    await content.evaluate(
      (root) =>
        document.activeElement !== document.body &&
        document.activeElement !== root
    ),
    'Tab goes on from there'
  );
});

await check('after the text toolbar', plain, async ({ page, content }) => {
  await content.getByText('Beta').dblclick();
  const bold = page.getByRole('button', { name: /^Bold/ });
  await bold.waitFor();
  await press(page, 'Escape');
  await expectSelected(page, '', 'the first Escape closes the toolbar');
  await bold.waitFor({ state: 'detached' });
  await press(page, 'Escape');
  await expectSelected(page, 'Beta', 'the next one selects the block');
  await press(page, `${mod}+b`);
  const bolds = content.locator('strong');
  assert((await bolds.count()) === 1, 'formats apply to the whole block');
  await press(page, `${mod}+b`);
  assert((await bolds.count()) === 0, 'and go away again');
});

await check('copy, cut and paste', { doc }, async ({ page, content }) => {
  const before = await readJson(page);
  await content.getByText('One').click();
  await press(page, 'Escape', 'Shift+ArrowDown', `${mod}+c`);
  if (isChromium) {
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    assert(/- One\s+- Deep\s+- Two/.test(copied), `plain text: ${copied}`);
  }
  await content.getByText('End').click();
  await press(page, 'Escape', `${mod}+v`);
  same(
    await readDoc(page),
    // WebKit on Linux keeps nothing but plain text, for any copy.
    `${doc}\n${engine === 'webkit' ? 'One\n_\nDeep\n_\nTwo' : '- One\n  - Deep\n- Two'}`,
    'pasted below the block'
  );
  await press(page, `${mod}+z`);
  same(await readJson(page), before, 'one undo for the paste');
  await content.getByText('Beta').click();
  await press(page, 'Escape', `${mod}+x`);
  same(await readDoc(page), doc.replace('Beta\n', ''), 'cut');
  await press(page, `${mod}+v`);
  same(await readDoc(page), doc, 'pasted back');
});

await check('delete and undo', { doc }, async ({ page, content }) => {
  const before = await readJson(page);
  await content.getByText('Middle').click();
  await press(page, 'Escape', 'ArrowRight');
  await expectSelected(page, 'Right', 'the next column');
  await press(page, 'ArrowLeft', 'ArrowLeft');
  await expectSelected(page, 'Left', 'and back');
  await press(page, 'Shift+ArrowDown');
  await expectSelected(page, 'Left', 'the whole set of columns');
  await press(page, 'Backspace');
  assert(!(await readDoc(page)).includes('columns'), 'deleted');
  await page.keyboard.type('+');
  await settle(page);
  assert((await readDoc(page)).includes('- Two+'), 'the caret is above');
  await press(page, `${mod}+z`, `${mod}+z`);
  same(await readJson(page), before, 'undo');
});

await check('Tab nests list items', { doc }, async ({ page, content }) => {
  await content.getByText('Two').click();
  await press(page, 'Escape', 'Tab');
  assert((await readDoc(page)).includes('- One\n  - Deep\n  - Two'), 'nested');
  await press(page, 'Shift+Tab');
  same(await readDoc(page), doc, 'and out again');
});

const composing = { doc, engines: ['chromium'] };
await check('composition', composing, async ({ page, content, context }) => {
  await content.getByText('Beta').click();
  const cdp = await context.newCDPSession(page);
  await cdp.send('Input.imeSetComposition', {
    text: 'ni',
    selectionStart: 2,
    selectionEnd: 2,
  });
  for (const type of ['rawKeyDown', 'keyUp'])
    await cdp.send('Input.dispatchKeyEvent', {
      type,
      key: 'Escape',
      code: 'Escape',
      windowsVirtualKeyCode: 229,
    });
  await settle(page);
  await expectSelected(page, '', 'Escape belongs to the composition');
  await cdp.send('Input.insertText', { text: '你' });
  await settle(page);
  assert((await readDoc(page)).includes('你'), 'the text arrives');
  await press(page, 'Escape');
  assert((await selectedBlocks(page)).includes('你'), 'then it selects');
  // With blocks selected there is no caret to compose at.
  const before = await readDoc(page);
  await cdp.send('Input.imeSetComposition', {
    text: 'hao',
    selectionStart: 3,
    selectionEnd: 3,
  });
  await cdp.send('Input.insertText', { text: '好' });
  await settle(page);
  same(await readDoc(page), before, 'nothing is written while selecting');
  await press(page, 'Enter');
  await cdp.send('Input.insertText', { text: '好' });
  await settle(page);
  assert((await readDoc(page)).includes('好'), 'and Enter goes on writing');
});

await check(
  'typing in a menu that opens under the pointer',
  { doc: 'Alpha\nBeta\nGamma\nDelta\nEnd' },
  async ({ page, content }) => {
    const box = await content.getByText('Alpha').boundingBox();
    // Rests where the first row of the menu is going to be.
    await page.mouse.click(box.x + 60, box.y + 92);
    await content
      .getByText('Alpha')
      .evaluate((element) =>
        getSelection().collapse(element.firstChild ?? element, 1)
      );
    await press(page, 'Escape');
    await expectSelected(page, 'Alpha', 'selected');
    await page.keyboard.press(`${mod}+/`);
    await page.waitForTimeout(500);
    assert((await page.getByRole('menu').count()) === 1, 'no submenu');
    await page.keyboard.type('quote', { delay: 30 });
    await press(page, 'Enter');
    assert((await readDoc(page)).startsWith('> Alpha'), 'the search ran');
  }
);

await check('the handle and its menu', { doc }, async ({ page, content }) => {
  await content.getByText('Beta').click();
  await press(page, 'Escape', 'Shift+ArrowDown');
  await openMenu(page, content.getByText('One'));
  assert((await highlights(page).count()) === 1, 'both stay marked');
  await page.getByRole('menuitem', { name: 'Duplicate' }).click();
  await settle(page);
  assert(
    (await readDoc(page)).startsWith(
      'Alpha\nBeta\n- One\n  - Deep\nBeta\n- One\n  - Deep\n- Two'
    ),
    `both copied: ${await readDoc(page)}`
  );
  await openMenu(page, content.getByText('End'));
  await expectSelected(page, 'End', 'another block takes over');
  await press(page, 'Escape');
  await expectSelected(page, 'End', 'it stays selected');
  await press(page, 'ArrowUp');
  await expectSelected(page, 'Inside', 'and the arrows work');
});

await check(
  'an image keeps its own selection',
  {},
  async ({ page, content }) => {
    const image = content.getByRole('img').first();
    await image.click();
    await expectSelected(page, '', 'a clicked image is not a block selection');
    await press(page, 'Escape');
    await expectSelected(page, 'image', 'Escape selects it as a block');
    await press(page, 'Enter');
    await page.keyboard.type('Below');
    await settle(page);
    assert(
      (await readDoc(page)).includes('<image>\nBelow'),
      'Enter writes below it'
    );
  }
);

await check('a table cell', {}, async ({ page, content }) => {
  const cell = content.locator('td, th').first();
  await cell.click();
  await press(page, 'Escape');
  assert((await highlights(page).count()) === 1, 'the table is selected');
  const down = ['ArrowDown', 'ArrowUp'];
  await press(page, ...down, ...down);
  const [mark, frame] = await Promise.all(
    [highlights(page), content.locator('table')].map((it) => it.boundingBox())
  );
  assert(Math.abs(mark.width - frame.width) < 12, 'all of it, not a cell');
  await press(page, 'Enter');
  await page.keyboard.type('Cell');
  await settle(page);
  assert(
    (await content.locator('table').textContent()).includes('Cell'),
    'back in a cell'
  );
});

await check(
  'right to left',
  { doc, query: { dir: 'rtl' } },
  async ({ page, content }) => {
    await content.getByText('Middle').click();
    await press(page, 'Escape', 'ArrowLeft');
    await expectSelected(page, 'Right', 'left is the next column');
    await press(page, 'ArrowRight');
    await expectSelected(page, 'Middle', 'right goes back');
  }
);

await check(
  'read-only',
  { doc, query: { readonly: '1' } },
  async ({ page, content }) => {
    await content.getByText('Beta').click();
    await press(page, 'Escape');
    await expectSelected(page, '', 'nothing to select');
    assert((await highlights(page).count()) === 0, 'no highlight');
  }
);

await check(
  'two editors',
  { doc, query: { two: '1' } },
  async ({ page, content }) => {
    const second = page.locator('[aria-label="Fixture 2"]');
    await content.getByText('Beta').click();
    await press(page, 'Escape', 'Shift+ArrowDown');
    await second.getByText('Alpha').click();
    await settle(page);
    await expectSelected(page, '', 'the first one lets go');
    await press(page, 'Escape', 'Delete');
    assert(!(await readDoc(page, 1)).includes('Alpha'), 'only the second');
    same(await readDoc(page, 0), doc, 'the first is untouched');
  }
);

await check(
  'a phone',
  {
    doc,
    engines: ['chromium', 'webkit'],
    viewport: { width: 390, height: 780 },
    hasTouch: true,
    isMobile: true,
  },
  async ({ page, content }) => {
    await openMenu(page, content.getByText('Beta'), { touch: true });
    assert((await highlights(page).count()) === 1, 'the block is marked');
    await page.getByRole('menuitem', { name: 'Move down' }).tap();
    await page.getByRole('menu').first().waitFor({ state: 'detached' });
    await settle(page);
    await expectSelected(page, 'Beta', 'it stays marked');
    assert(
      await content.evaluate((root) => document.activeElement !== root),
      'no keyboard comes up'
    );
    await content.getByText('End').tap();
    await settle(page);
    await expectSelected(page, '', 'a tap goes back to the text');
  }
);

await check(
  '1000 blocks',
  { query: { count: '1000', height: '700' } },
  async ({ page, content }) => {
    await content.getByText('Block 1 has').click();
    await press(page, 'Escape');
    const time = (key, times) =>
      page.evaluate(
        async ([name, count]) => {
          const root = document.activeElement;
          const [shift, code] =
            name.split('+').length > 1
              ? [true, name.split('+')[1]]
              : [false, name];
          const spent = [];
          for (let i = 0; i < count; i += 1) {
            const from = performance.now();
            root.dispatchEvent(
              new KeyboardEvent('keydown', {
                key: code,
                code,
                shiftKey: shift,
                bubbles: true,
                cancelable: true,
              })
            );
            await new Promise(requestAnimationFrame);
            document.body.getBoundingClientRect();
            spent.push(performance.now() - from);
          }
          spent.sort((a, b) => a - b);
          return [spent[count >> 1], spent[count - 1]].map(Math.round);
        },
        [key, times]
      );
    const step = await time('ArrowDown', 40);
    const inView = await page.evaluate(() => {
      const mark = document.querySelector('[data-block-selected]');
      const frame = mark
        .closest('[data-editor-scroll]')
        .getBoundingClientRect();
      const box = mark.getBoundingClientRect();
      return frame.top - 4 <= box.top && box.bottom <= frame.bottom + 4;
    });
    assert(inView, 'the page follows the selection');
    const grow = await time('Shift+ArrowDown', 40);
    console.log(JSON.stringify({ step, grow }));
    // The other engines draw in software here, so their times say nothing.
    if (isChromium)
      assert(step[0] < 34 && grow[0] < 34, `slow: ${step} ${grow}`);
  }
);

await finish();
