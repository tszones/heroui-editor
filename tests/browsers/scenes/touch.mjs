import { ok, same } from '../editor-page.mjs';

const only = (browser) => browser.touch;

/**
 * What the phone does after a long press or while a selection handle moves: the
 * selection changes and the page gets no pointer event.
 */
function selectNatively(t, text) {
  return t.editor.evaluate((root, text) => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const at = walker.currentNode.data.indexOf(text);
      if (at < 0) continue;
      const end = at + text.length;
      getSelection().setBaseAndExtent(
        walker.currentNode,
        at,
        walker.currentNode,
        end
      );
      return;
    }
  }, text);
}

export const touch = {
  id: 'touch',
  title: '触屏',
  tests: [
    {
      id: 'tap-type',
      title: '轻点放光标，打字',
      only,
      async run(t) {
        await t.open({ markdown: 'Tap here to edit' });
        await t.tap('here', 4);
        await t.type(' now');
        same(await t.markdown(), 'Tap here now to edit', 'document');
      },
    },
    {
      id: 'select-word',
      title: '用系统的选词手柄选中一个词，工具条出现且不超出屏幕',
      only,
      async run(t) {
        await t.open({ markdown: 'Press this word' });
        await t.tap('word', 4);
        await selectNatively(t, 'this');
        await t.toolbar.waitFor();
        same((await t.selectedText()).trim(), 'this', 'selection');
        await t.page.waitForTimeout(300);
        const box = await t.toolbar.boundingBox();
        const { width } = t.page.viewportSize();
        ok(
          box.x >= 0 && box.x + box.width <= width,
          `toolbar ${JSON.stringify(box)} in ${width}`
        );
        await t.toolbar.getByRole('button', { name: 'Bold' }).tap();
        await t.settle();
        same(await t.markdown(), 'Press **this** word', 'document');
      },
    },
    {
      id: 'top-toolbar',
      title: '顶部工具栏点得到，点完光标还在',
      only,
      async run(t) {
        await t.open({ markdown: 'Text' });
        await t.tap('Text', 4);
        const main = t.page.getByRole('toolbar').first();
        await main.getByRole('button', { name: 'Bold' }).first().tap();
        await t.settle();
        await t.type('b');
        same(await t.markdown(), 'Text**b**', 'document');
      },
    },
    {
      id: 'table-buttons',
      title: '点格子出现手柄，从它的菜单里加一行',
      only,
      async run(t) {
        await t.open({ markdown: '| A | B |\n| --- | --- |\n| c | d |' });
        await t.tap('c', 1);
        await t.choose(
          t.page.getByRole('button', { name: 'Actions for row 2' }),
          'Insert row below'
        );
        await t.settle();
        same(await t.editor.locator('tr').count(), 3, 'rows');
      },
    },
    {
      id: 'handle',
      title: '点手柄打开菜单，下移一段',
      only,
      async run(t) {
        await t.open({
          markdown: 'Alpha\n\nBeta',
          props: { blockHandle: true },
        });
        await t.tap('Alpha', 2);
        await t.page.getByRole('button', { name: /^Block actions/ }).tap();
        await t.page.getByRole('menuitem', { name: 'Move down' }).tap();
        await t.settle();
        same(await t.markdown(), 'Beta\n\nAlpha', 'document');
      },
    },
    {
      id: 'no-overflow',
      title: '页面不横向滚动',
      only,
      async run(t) {
        await t.open({
          markdown: `A long line ${'word '.repeat(30)}\n\n| a | b | c | d | e |\n| --- | --- | --- | --- | --- |\n| 1 | 2 | 3 | 4 | 5 |`,
        });
        const [page, view] = await t.page.evaluate(() => [
          document.documentElement.scrollWidth,
          innerWidth,
        ]);
        ok(page <= view, `page is ${page}px wide in a ${view}px window`);
      },
    },
  ],
};
