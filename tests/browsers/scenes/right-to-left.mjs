import { ok, same } from '../editor-page.mjs';

const arabic = 'هذه ملاحظات المسودة الأولى';
const props = { locale: 'ar' };
const grid =
  '| الاسم | العدد | ملاحظات |\n| --- | --- | --- |\n| تفاح | 12 |  |';

const cellIndex = (t) =>
  t.page.evaluate(() => {
    const node = getSelection().anchorNode;
    const element = node instanceof Element ? node : node.parentElement;
    return element.closest('td, th')?.cellIndex;
  });

export const rightToLeft = {
  id: 'right-to-left',
  title: '右到左',
  tests: [
    {
      id: 'typing',
      title: '每段按文字决定靠哪边',
      async run(t) {
        await t.open({ props });
        await t.clickStart();
        await t.type('مرحبا');
        await t.press('Enter');
        await t.type('HeroUI محرر');
        await t.press('Enter');
        await t.type('Hello');
        same(await t.markdown(), 'مرحبا\n\nHeroUI محرر\n\nHello', 'document');
        const sides = await t.editor.evaluate((root) =>
          [...root.children].map((block) => getComputedStyle(block).direction)
        );
        // One Arabic letter is enough; an English paragraph starts on the left.
        same(sides, ['rtl', 'rtl', 'ltr'], 'direction');
      },
    },
    {
      id: 'arrows',
      title: '左右键按看到的方向移动',
      async run(t) {
        await t.open({ markdown: arabic, props });
        await t.click(arabic, 3);
        await t.press('ArrowLeft', 'ArrowLeft');
        await t.type('X');
        same(
          (await t.markdown()).indexOf('X'),
          5,
          'caret after two steps left'
        );
      },
    },
    {
      id: 'toolbar',
      title: '选中后工具条在窗口内',
      async run(t) {
        await t.open({ markdown: arabic, props });
        await t.click(arabic, 5);
        await t.press('Home', 'Shift+End');
        await t.toolbar.waitFor();
        await t.page.waitForTimeout(250);
        const box = await t.toolbar.boundingBox();
        const width = await t.page.evaluate(() => innerWidth);
        ok(
          box.x >= 0 && box.x + box.width <= width,
          `toolbar ${JSON.stringify(box)} in ${width}`
        );
        await t.toolbar.getByRole('button', { name: 'Bold' }).click();
        await t.settle();
        same(await t.markdown(), `**${arabic}**`, 'document');
      },
    },
    {
      id: 'slash',
      title: '斜杠菜单贴着光标',
      async run(t) {
        await t.open({ props });
        await t.clickStart();
        await t.type('/');
        const menu = t.page.getByRole('listbox');
        await menu.waitFor();
        await t.page.waitForTimeout(200);
        const box = await menu.boundingBox();
        const frame = await t.editor.boundingBox();
        const right = frame.x + frame.width;
        ok(
          right - (box.x + box.width) < 80,
          `menu ends ${Math.round(right - box.x - box.width)}px from the right edge`
        );
      },
    },
    {
      id: 'table-keys',
      title: '表格里左右键去看到的那一格',
      async run(t) {
        await t.open({ markdown: grid, props });
        await t.click('12', 1);
        // A number reads from the left, so its right edge is not its end.
        // Safari has no key for the end, only for the left and the right side.
        await t.press(
          t.browser.macKeys ? 'Meta+ArrowLeft' : 'End',
          'ArrowLeft'
        );
        same(await cellIndex(t), 2, 'column after left');
        await t.press('ArrowRight');
        same(await cellIndex(t), 1, 'column after right');
        await t.press('ArrowRight', 'ArrowRight', 'ArrowRight');
        same(await cellIndex(t), 0, 'column after passing the text');
      },
    },
    {
      id: 'table-column',
      title: '左侧插入列，新列在左边',
      async run(t) {
        await t.open({ markdown: grid, props });
        await t.click('12', 1);
        await t.choose(
          t.page.getByRole('button', { name: 'Table actions' }).first(),
          'Column',
          'Insert column left'
        );
        const row = await t.editor
          .locator('tr')
          .first()
          .evaluate((line) =>
            [...line.cells]
              .sort(
                (a, b) =>
                  a.getBoundingClientRect().x - b.getBoundingClientRect().x
              )
              .map((cell) => cell.innerText.trim())
          );
        same(row, ['ملاحظات', '', 'العدد', 'الاسم'], 'columns on screen');
      },
    },
  ],
};
