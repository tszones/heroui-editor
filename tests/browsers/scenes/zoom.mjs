import { ok, same } from '../editor-page.mjs';

/** A 1440 by 900 window at 200%: half the CSS pixels, twice the density. */
const context = { viewport: { width: 720, height: 450 }, deviceScaleFactor: 2 };
const only = (browser) => !browser.touch;

async function inView(t, locator, what) {
  await t.page.waitForTimeout(250);
  const box = await locator.boundingBox();
  const view = t.page.viewportSize();
  ok(
    box &&
      box.x >= 0 &&
      box.y >= 0 &&
      box.x + box.width <= view.width + 1 &&
      box.y + box.height <= view.height + 1,
    `${what} ${JSON.stringify(box)} does not fit ${view.width}x${view.height}`
  );
}

export const zoom = {
  id: 'zoom',
  title: '缩放 200%',
  tests: [
    {
      id: 'toolbar',
      title: '选中工具条完整可见、能点',
      only,
      context,
      async run(t) {
        await t.open({ markdown: 'Make this word bold.' });
        await t.select('word');
        await t.toolbar.waitFor();
        await inView(t, t.toolbar, 'toolbar');
        await t.toolbar.getByRole('button', { name: 'Bold' }).click();
        await t.settle();
        same(await t.markdown(), 'Make this **word** bold.', 'document');
      },
    },
    {
      id: 'slash',
      title: '斜杠菜单完整可见、能点',
      only,
      context,
      async run(t) {
        await t.open();
        await t.clickStart();
        await t.type('/');
        const menu = t.page.getByRole('listbox');
        await menu.waitFor();
        await inView(t, menu, 'menu');
        await t.type('quote');
        await t.page.getByRole('option', { name: /^Quote/ }).click();
        await t.type('Said');
        same(await t.markdown(), '> Said', 'document');
      },
    },
    {
      id: 'no-overflow',
      title: '页面不横向滚动',
      only,
      context,
      async run(t) {
        await t.open({
          markdown: '| a | b | c |\n| --- | --- | --- |\n| 1 | 2 | 3 |',
        });
        const [page, view] = await t.page.evaluate(() => [
          document.documentElement.scrollWidth,
          innerWidth,
        ]);
        ok(page <= view, `page is ${page}px wide in a ${view}px window`);
      },
    },
    {
      id: 'drag-select',
      title: '拖选的字和看到的一致',
      alone: true,
      only,
      context,
      async run(t) {
        await t.open({
          markdown: 'First paragraph here.\n\nSecond paragraph here.',
        });
        await t.drag(['First paragraph', 6], ['Second paragraph', 6]);
        same(
          (await t.selectedText()).replace(/\s+/g, ' '),
          'paragraph here. Second',
          'selection'
        );
      },
    },
  ],
};
