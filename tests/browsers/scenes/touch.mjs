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
        // An iPhone goes to the nearer end of the word one taps.
        await t.tap('here', t.browser.screenKeyboard ? 3 : 4);
        await t.type(' now');
        same(await t.markdown(), 'Tap here now to edit', 'document');
      },
    },
    {
      id: 'room-for-handles',
      title: '小屏上长按靠近键盘的词，工具条不盖住系统的选择柄',
      only,
      async run(t) {
        const more = Array.from({ length: 12 }, (_, at) => `Line ${at}`);
        await t.open({
          markdown: ['Plan', 'Write the draft today', ...more].join('\n\n'),
          props: { className: '' },
        });
        await t.tap('draft', 2);
        await selectNatively(t, 'draft');
        await t.toolbar.waitFor();
        // The keyboard comes up: the word is on the last line above it.
        const word = await t.selectionBox();
        const { width } = t.page.viewportSize();
        await t.page.setViewportSize({
          width,
          height: Math.ceil(word.bottom) + 64,
        });
        await t.page.waitForTimeout(900);
        const [bar, words] = [
          await t.toolbar.boundingBox(),
          await t.selectionBox(),
        ];
        ok(
          bar.y > words.bottom + 24,
          `the toolbar starts ${bar.y - words.bottom} px below the word`
        );
        same((await t.selectedText()).trim(), 'draft', 'selection');
      },
    },
    {
      id: 'phone-on-its-side',
      title: '手机横过来，键盘上方只剩两三行，正在写的那行看得见',
      only,
      async run(t) {
        const lines = Array.from({ length: 24 }, (_, at) => `Line ${at}`);
        await t.open({
          markdown: lines.join('\n\n'),
          props: { className: '' },
        });
        await t.page.setViewportSize({ width: 640, height: 300 });
        await t.tap('Line 5', 4);
        await t.page.setViewportSize({ width: 640, height: 46 });
        await t.type(' now');
        await t.page.waitForTimeout(500);
        const [caret, bar] = [
          await t.selectionBox(),
          await t.page.locator('[data-editor-head]').boundingBox(),
        ];
        ok(
          caret.top >= Math.max(0, bar.y + bar.height) && caret.bottom <= 46,
          `the caret is at ${caret.top}-${caret.bottom}, the toolbar ends at ${bar.y + bar.height}`
        );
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
      id: 'handle-reach',
      title: '块手柄看着小，手指点偏一点也点得到，又不挡住文字',
      only,
      async run(t) {
        await t.open({
          markdown: 'Alpha\n\nBeta\n\nGamma',
          props: { blockHandle: true },
        });
        await t.tap('Beta', 2);
        const handle = t.page.getByRole('button', { name: /^Block actions/ });
        const { x, y, width, height } = await handle.boundingBox();
        const near = { x: x + 4, y: y - 6 };
        await t.page.touchscreen.tap(near.x, near.y);
        await t.page.getByRole('menuitem', { name: 'Move down' }).tap();
        await t.settle();
        same(await t.markdown(), 'Alpha\n\nGamma\n\nBeta', 'document');
        const text = await t.point('Beta', 0);
        const hit = await t.page.evaluate(
          ([x, y]) =>
            Boolean(document.elementFromPoint(x, y)?.closest('button')),
          [text.x + 1, text.y]
        );
        ok(!hit, `the handle (${width} x ${height}) covers the first letter`);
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
