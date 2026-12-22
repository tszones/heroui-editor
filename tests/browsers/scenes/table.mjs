import { ok, same } from '../editor-page.mjs';

const markdown = 'Before\n\n| A | B |\n| --- | --- |\n| c | d |\n\nAfter';
const cells = (t) =>
  t.editor.evaluate((root) =>
    [...root.querySelectorAll('tr')].map((row) =>
      [...row.cells].map((cell) => cell.innerText.trim())
    )
  );

/** Resolves once `target` has stayed in one place for a moment. */
async function scrollEnd(target) {
  let last;
  for (let still = 0; still < 3; ) {
    const { y } = await target.boundingBox();
    still = y === last ? still + 1 : 0;
    last = y;
    await target.page().waitForTimeout(50);
  }
}

export const table = {
  id: 'table',
  title: '表格',
  tests: [
    {
      id: 'typing',
      title: '点进格子打字，Tab 换格',
      async run(t) {
        await t.open({ markdown });
        await t.click('c', 1);
        await t.type('at');
        await t.press('Tab');
        await t.type('og');
        const rows = await cells(t);
        same(rows[1][0], 'cat', 'first cell');
        ok(/^(dog|ogd)$/.test(rows[1][1]), `second cell is ${rows[1][1]}`);
        await t.press('Shift+Tab', 'Shift+Tab');
        await t.press('End');
        await t.type('!');
        same(
          (await cells(t))[0][1].includes('!'),
          true,
          'Shift+Tab goes back a row'
        );
      },
    },
    {
      id: 'insert',
      title: '从斜杠菜单插入表格，直接打字',
      async run(t) {
        await t.open();
        await t.clickStart();
        await t.type('/table');
        await t.page.getByRole('option', { name: /^Table/ }).waitFor();
        await t.press('Enter');
        await t.type('Name');
        same((await cells(t))[0], ['Name', '', ''], 'first row');
      },
    },
    {
      id: 'cell-enter',
      title: '格子里换行、删除，不破坏表格',
      async run(t) {
        await t.open({ markdown });
        await t.click('d', 1);
        await t.press('Enter');
        await t.type('2');
        await t.press(
          'Backspace',
          'Backspace',
          'Backspace',
          'Backspace',
          'Backspace'
        );
        const rows = await cells(t);
        same(rows.length, 2, 'rows');
        same(rows[1], ['c', ''], 'second row');
      },
    },
    {
      id: 'drag-cells',
      title: '拖选多个格子，清空内容',
      alone: true,
      only: (browser) => !browser.touch,
      async run(t) {
        await t.open({ markdown });
        await t.drag(['A', 0], ['c', 1]);
        await t.press('Delete');
        same(
          await cells(t),
          [
            ['', 'B'],
            ['', 'd'],
          ],
          'cells'
        );
        same((await t.blocks())[0], 'Before', 'text before');
        same((await t.blocks()).at(-1), 'After', 'text after');
      },
    },
    {
      id: 'hover-buttons',
      title: '鼠标移到格子上，加一行、加一列',
      only: (browser) => !browser.touch,
      async run(t) {
        await t.open({ markdown });
        const point = await t.point('c', 1);
        await t.page.mouse.move(point.x, point.y);
        await t.page.getByRole('button', { name: 'Insert row below' }).click();
        await t.settle();
        same((await cells(t)).length, 3, 'rows');
        const again = await t.point('c', 1);
        await t.page.mouse.move(again.x, again.y);
        await t.page
          .getByRole('button', { name: 'Insert column right' })
          .click();
        await t.settle();
        same((await cells(t))[0].length, 3, 'columns');
      },
    },
    {
      id: 'swipe',
      title: '手指划过表格只滚动页面，点一下格子才出现手柄',
      // The other phone has no way to send a swipe.
      only: (browser) => browser.touch && !browser.apple,
      async run(t) {
        await t.open({ markdown: `${markdown}\n\n${'Line\n\n'.repeat(60)}` });
        const handles = t.page.getByRole('button', {
          name: /^Actions for row/,
        });
        const cell = t.editor.locator('td').first();
        const box = await cell.boundingBox();
        const x = box.x + box.width / 2;
        // Right below a border, so the finger is over another cell before the
        // browser starts to scroll.
        const y = box.y + 3;
        const client = await t.page.context().newCDPSession(t.page);
        const touch = (type, ...touchPoints) =>
          client.send('Input.dispatchTouchEvent', { type, touchPoints });
        await touch('touchStart', { x, y });
        for (let step = 1; step <= 10; step++)
          await touch('touchMove', { x, y: y - step * 18 });
        await touch('touchEnd');
        await t.settle();
        const now = await cell.boundingBox();
        ok(now.y < box.y - 40, `the text moves by ${box.y - now.y}px`);
        const marked = await t.editor.evaluate(
          (root) => root.querySelectorAll('td[class*="inset_0"]').length
        );
        same(marked, 0, 'selected cells');
        same(await handles.count(), 0, 'handles after a swipe');
        // The page keeps gliding, and a tap then only stops it.
        await scrollEnd(cell);
        await cell.scrollIntoViewIfNeeded();
        await scrollEnd(cell);
        await t.tap('c', 1);
        await handles.waitFor();
      },
    },
    {
      id: 'arrows',
      title: '用方向键进出表格',
      async run(t) {
        await t.open({ markdown });
        await t.click('Before', 3);
        await t.press('ArrowDown');
        await t.type('x');
        ok(
          (await cells(t))[0].join('').includes('x'),
          'down does not enter the table'
        );
        await t.press('ArrowDown', 'ArrowDown');
        await t.type('y');
        ok(
          (await t.blocks()).at(-1).includes('y'),
          'down does not leave the table'
        );
      },
    },
  ],
};
