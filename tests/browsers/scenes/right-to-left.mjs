import { ok, same } from '../editor-page.mjs';

const arabic = 'هذه ملاحظات المسودة الأولى';
const props = { locale: 'ar' };

export const rightToLeft = {
  id: 'right-to-left',
  title: '右到左',
  tests: [
    {
      id: 'typing',
      title: '打阿拉伯文，靠右，换行仍靠右',
      async run(t) {
        await t.open({ props });
        await t.clickStart();
        await t.type('مرحبا');
        await t.press('Enter');
        await t.type('Hello');
        same(await t.markdown(), 'مرحبا\n\nHello', 'document');
        const sides = await t.editor.evaluate((root) =>
          [...root.children].map((block) => getComputedStyle(block).direction)
        );
        same(sides, ['rtl', 'rtl'], 'direction');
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
  ],
};
