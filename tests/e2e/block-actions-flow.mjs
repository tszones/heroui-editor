import {
  choose,
  createChecks,
  engine,
  handle,
  launchEngine,
  menuNames,
  openFixture,
  openMenu,
  readDoc,
  readJson,
  same,
  settle,
} from './block-actions-support.mjs';
import { assert } from './support.mjs';

const { check, finish } = createChecks(await launchEngine());

const caret = (page) =>
  page.evaluate(() => {
    const { anchorNode, anchorOffset } = getSelection();
    return [
      document.activeElement?.getAttribute('aria-label'),
      anchorNode?.textContent,
      anchorOffset,
    ].join('|');
  });

const doc =
  'Alpha\nBeta\n- One\n  - Deep\n- Two\n<toggle> Title\n  Inside\nEnd';

await check('each action, and one undo each', { doc }, async (opened) => {
  const { page, content } = opened;
  const before = await readJson(page);
  const beta = content.getByText('Beta');
  const cases = [
    [['Turn into', 'Heading 2'], doc.replace('Beta', '## Beta')],
    [['Turn into', 'Bulleted list'], doc.replace('Beta', '- Beta')],
    [['Duplicate'], doc.replace('Beta', 'Beta\nBeta')],
    [['Move up'], doc.replace('Alpha\nBeta', 'Beta\nAlpha')],
    [
      ['Move down'],
      doc.replace('Beta\n- One\n  - Deep', '- One\n  - Deep\nBeta'),
    ],
    [
      ['Insert below', 'Insert Heading 1 below'],
      doc.replace('Beta', 'Beta\n# '),
    ],
    [['Delete'], doc.replace('Beta\n', '')],
  ];
  for (const [path, expected] of cases) {
    await openMenu(page, beta);
    await choose(page, ...path);
    await settle(page);
    same(await readDoc(page), expected, path.join(' > '));
    assert(
      (await caret(page)).startsWith('Fixture 1|'),
      `${path.join(' > ')}: the text has the focus`
    );
    await page.keyboard.press('Control+z');
    await settle(page);
    same(await readJson(page), before, `${path.join(' > ')}: undo`);
  }
});

await check('color applies to the whole block', { doc }, async (opened) => {
  const { page, content } = opened;
  await openMenu(page, content.getByText('One'));
  await choose(page, 'Color', 'Green');
  await settle(page);
  for (const text of ['One', 'Deep']) {
    const style = await content.getByText(text).getAttribute('style');
    assert(style?.includes('--success'), `${text} is green: ${style}`);
  }
  assert(
    !(await content.getByText('Two').getAttribute('style')),
    'the next item keeps its color'
  );
});

await check('copy to clipboard', { doc }, async (opened) => {
  const { page, content } = opened;
  await openMenu(page, content.getByText('One'));
  await choose(page, 'Copy to clipboard');
  await settle(page);
  same(await readDoc(page), doc, 'copying changes nothing');
  // Only Chromium lets a test look into the clipboard.
  if (engine === 'chromium') {
    const html = await page.evaluate(async () => {
      const [item] = await navigator.clipboard.read();
      return (await item.getType('text/html')).text();
    });
    assert(html.includes('<ul') && html.includes('Deep'), `html: ${html}`);
  }
  await content.getByText('End').click();
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Control+v');
  await settle(page);
  same(
    await readDoc(page),
    // WebKit on Linux keeps nothing but plain text, for any copy.
    `${doc}\n${engine === 'webkit' ? 'One\n_\nDeep' : '- One\n  - Deep'}`,
    'pasted below'
  );
});

await check(
  'the menu opens upwards at the bottom of the page',
  { doc, query: { height: '640' }, viewport: { width: 1000, height: 460 } },
  async (opened) => {
    const { page, content } = opened;
    const menu = await openMenu(page, content.getByText('End'));
    // Long enough to be measured again after it opened.
    await page.waitForTimeout(400);
    const box = await menu.boundingBox();
    const grip = await handle(page).boundingBox();
    assert(
      box.height > 200 && box.y + box.height < grip.y + 4,
      JSON.stringify([box, grip])
    );
  }
);

await check('search', { doc }, async (opened) => {
  const { page, content } = opened;
  await openMenu(page, content.getByText('Beta'));
  await page.keyboard.type('turn quote');
  await page.keyboard.press('Enter');
  await page.getByRole('menu').first().waitFor({ state: 'detached' });
  await settle(page);
  same(await readDoc(page), doc.replace('Beta', '> Beta'), 'quote');
  await openMenu(page, content.getByText('Beta'));
  await page.keyboard.type('zzz');
  await page.getByText('No results').waitFor();
});

await check('keyboard', { doc }, async (opened) => {
  const { page, content } = opened;
  await content.getByText('Beta').click();
  await page.keyboard.press('End');
  await page.keyboard.press('Control+Shift+ArrowUp');
  await settle(page);
  same(await readDoc(page), doc.replace('Alpha\nBeta', 'Beta\nAlpha'), 'up');
  same(await caret(page), 'Fixture 1|Beta|4', 'the caret moves along');
  await page.keyboard.press('Control+Shift+ArrowDown');
  await page.keyboard.press('Control+d');
  await settle(page);
  same(await readDoc(page), doc.replace('Beta', 'Beta\nBeta'), 'duplicate');
  await page.keyboard.press('Control+z');
  await page.keyboard.press('Control+/');
  await page.getByRole('menu').waitFor();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowRight');
  await page.getByRole('menu').nth(1).waitFor();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await page.getByRole('menu').first().waitFor({ state: 'detached' });
  await settle(page);
  same(await readDoc(page), doc.replace('Beta', '# Beta'), 'heading by keys');
  await page.keyboard.press('Control+/');
  await page.getByRole('menu').waitFor();
  await page.keyboard.press('Escape');
  await page.getByRole('menu').waitFor({ state: 'detached' });
  await settle(page);
  same(await caret(page), 'Fixture 1|Beta|4', 'Escape goes back to the text');
});

await check('handles of nested blocks', {}, async (opened) => {
  const { page, content } = opened;
  for (const text of ['Nested item', 'Middle column', 'Quote paragraph']) {
    const block = content.getByText(text, { exact: true });
    await block.scrollIntoViewIfNeeded();
    await block.hover();
    const grip = await handle(page).boundingBox();
    const box = await block.boundingBox();
    const middle = (value) => value.y + value.height / 2;
    assert(
      Math.abs(middle(grip) - middle(box)) < 3,
      `${text}: beside its first line`
    );
    assert(
      box.x - grip.x - grip.width < 24 && grip.x + grip.width <= box.x,
      `${text}: right beside it ${JSON.stringify([grip, box])}`
    );
    // Moving from the text to the handle must not switch to another block.
    await page.mouse.move(box.x + 2, middle(box));
    await page.mouse.move(grip.x + grip.width / 2, middle(grip), { steps: 12 });
    const after = await handle(page).boundingBox();
    assert(Math.abs(after.x - grip.x) < 1, `${text}: the handle stays`);
  }
  const columns = await content.getByText('Left column').boundingBox();
  const root = await content.boundingBox();
  await page.mouse.move(root.x + 14, columns.y + 8);
  await handle(page).click();
  assert(
    !(await menuNames(page)).includes('Turn into'),
    'the margin beside columns is for all of them'
  );
});

await check(
  'the first click shows the handle there',
  { doc },
  async (opened) => {
    const { page, content } = opened;
    const block = content.getByText('End');
    await block.click();
    // Away from the text, so only the caret decides.
    await page.mouse.move(1, 1);
    await settle(page);
    const grip = await handle(page).boundingBox();
    const box = await block.boundingBox();
    assert(Math.abs(grip.y - box.y) < 8, `${JSON.stringify([grip, box])}`);
  }
);

await check('right click', { doc }, async (opened) => {
  const { page, content } = opened;
  await content.getByText('Inside').click({ button: 'right' });
  await page.getByRole('menu').waitFor();
  await choose(page, 'Move down');
  await settle(page);
  same(
    await readDoc(page),
    doc.replace('Inside', '_').replace('End', 'Inside\nEnd'),
    'out of the section'
  );
});

await check(
  'phone',
  {
    doc,
    query: { locale: 'zh-CN' },
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  },
  async (opened) => {
    const { page, content } = opened;
    await openMenu(page, content.getByText('Beta'), { touch: true });
    const sheet = page.getByRole('dialog', { name: '块操作' });
    await page.waitForTimeout(350);
    const box = await sheet.boundingBox();
    assert(
      box.x === 0 &&
        box.width === 390 &&
        Math.round(box.y + box.height) === 844,
      `sheet at the bottom ${JSON.stringify(box)}`
    );
    for (const row of await page.getByRole('menuitem').all()) {
      const { height } = await row.boundingBox();
      assert(height >= 44, `rows are 44px high, not ${height}`);
    }
    await page.getByRole('menuitem', { name: '转换为' }).tap();
    await page.getByRole('button', { name: '返回' }).tap();
    await page.getByRole('menuitem', { name: '转换为' }).tap();
    await page.getByRole('menuitemradio', { name: '标题 3' }).tap();
    await sheet.waitFor({ state: 'detached' });
    same(await readDoc(page), doc.replace('Beta', '### Beta'), 'heading 3');
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth
      ),
      'no sideways scrolling'
    );
  }
);

await check('right to left', { query: { dir: 'rtl' } }, async (opened) => {
  const { page, content } = opened;
  for (const text of ['Last paragraph', 'Nested item', 'Middle column']) {
    const block = content.getByText(text, { exact: true });
    await block.hover();
    const grip = await handle(page).boundingBox();
    const box = await block.boundingBox();
    assert(grip.x >= box.x + box.width, `${text}: handle on the right`);
  }
});

await check(
  'reduced motion',
  { doc, reducedMotion: 'reduce' },
  async (opened) => {
    const { page, content } = opened;
    const menu = await openMenu(page, content.getByText('Beta'));
    const moving = await menu.evaluate((element) => {
      const names = [];
      for (let node = element; node; node = node.parentElement)
        if (node.getAnimations().length) names.push(node.className);
      return names;
    });
    assert(moving.length === 0, `nothing moves: ${moving}`);
  }
);

await check('read-only', { doc, query: { readonly: '' } }, async (opened) => {
  const { page, content } = opened;
  await content.getByText('Beta').hover();
  await settle(page);
  assert((await handle(page).count()) === 0, 'no handle');
  await content.getByText('Beta').click();
  await page.keyboard.press('Control+d');
  await page.keyboard.press('Control+Shift+ArrowUp');
  await settle(page);
  same(await readDoc(page), doc, 'nothing changes');
});

await check('two editors', { doc, query: { two: '' } }, async (opened) => {
  const { page, content } = opened;
  const second = page.locator('[aria-label="Fixture 2"]');
  await openMenu(page, content.getByText('Beta'));
  await choose(page, 'Delete');
  await second.getByText('Beta').hover();
  await second.getByText('Alpha').click();
  await page.keyboard.press('Control+Shift+ArrowDown');
  await settle(page);
  same(await readDoc(page, 0), doc.replace('Beta\n', ''), 'first');
  same(
    await readDoc(page, 1),
    doc.replace('Alpha\nBeta', 'Beta\nAlpha'),
    'second'
  );
});

await finish();
