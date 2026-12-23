import { ok, same } from '../editor-page.mjs';

const two = '# Plan\n\nFirst paragraph here.\n\nSecond paragraph here.';
const mouse = (browser) => !browser.touch;

export const selection = {
  id: 'selection',
  title: '选字和跨块选择',
  alone: true,
  tests: [
    {
      id: 'double-click',
      title: '双击选词并替换',
      only: mouse,
      async run(t) {
        await t.open({ markdown: two });
        await t.click('First paragraph', 8, { clickCount: 2 });
        same((await t.selectedText()).trim(), 'paragraph', 'selection');
        await t.toolbar.waitFor();
        await t.type('note');
        ok(
          (await t.markdown()).startsWith('# Plan\n\nFirst note'),
          `document is ${await t.markdown()}`
        );
      },
    },
    {
      id: 'triple-click',
      title: '三击选一段，改样式只影响这一段',
      only: mouse,
      async run(t) {
        await t.open({ markdown: two });
        await t.click('First paragraph', 8, { clickCount: 3 });
        await t.toolbar.waitFor();
        await t.press(`${t.mod}+b`);
        await t.choose(t.mainToolbarButton(/^Block type/), 'Heading 2');
        same(
          await t.markdown(),
          '# Plan\n\n## **First paragraph here.**\n\nSecond paragraph here.',
          'document'
        );
      },
    },
    {
      id: 'triple-click-above-callout',
      title: '三击提示块上面的一段，选中整段',
      only: mouse,
      async run(t) {
        await t.open({ markdown: 'Pick me\n\n> [!NOTE]\n> Note' });
        await t.click('Pick me', 2, { clickCount: 3 });
        await t.toolbar.waitFor();
        await t.type('X');
        same(await t.markdown(), 'X\n\n> [!NOTE]\n> Note', 'document');
      },
    },
    {
      id: 'click-beside',
      title: '点提示块和表格左边的空白，光标就在旁边',
      only: mouse,
      async run(t) {
        const table = '| a | b |\n| --- | --- |\n| c | d |';
        const above = '# Plan\n\nFirst\n\nSecond';
        const markdown = `${above}\n\n> [!NOTE]\n> Note\n\n${table}\n\nLast`;
        for (const [selector, line] of [
          ['[role=note]', 'Note'],
          ['td', 'c'],
        ]) {
          await t.open({ markdown });
          const root = await t.page
            .locator('[data-lexical-editor]')
            .boundingBox();
          const block = await t.page
            .locator(`[data-lexical-editor] ${selector}`)
            .first()
            .boundingBox();
          await t.page.mouse.click(root.x + 3, block.y + block.height / 2);
          await t.type('X');
          ok(
            (await t.markdown()).includes(`X${line}`),
            `${selector}: ${await t.markdown()}`
          );
        }
      },
    },
    {
      id: 'across-blocks',
      title: '拖选跨两段，打字替换',
      only: mouse,
      async run(t) {
        await t.open({ markdown: two });
        await t.drag(['First paragraph', 6], ['Second paragraph', 7]);
        await t.toolbar.waitFor();
        await t.type('X');
        same(
          await t.markdown(),
          '# Plan\n\nFirst Xparagraph here.',
          'document'
        );
      },
    },
    {
      id: 'backwards',
      title: '从下往上拖选，删除',
      only: mouse,
      async run(t) {
        await t.open({ markdown: two });
        await t.drag(['Second paragraph', 7], ['Plan', 2]);
        await t.toolbar.waitFor();
        await t.press('Backspace');
        same(await t.markdown(), '# Plparagraph here.', 'document');
      },
    },
    {
      id: 'shift-click',
      title: '按住 Shift 点击扩大选区',
      only: mouse,
      async run(t) {
        await t.open({ markdown: two });
        await t.click('First paragraph', 0);
        await t.page.keyboard.down('Shift');
        await t.click('Second paragraph', 6);
        await t.page.keyboard.up('Shift');
        await t.toolbar.waitFor();
        await t.press('Delete');
        same(await t.markdown(), '# Plan\n\n paragraph here.', 'document');
      },
    },
    {
      id: 'shift-arrow',
      title: 'Shift+方向键跨段选择',
      async run(t) {
        await t.open({ markdown: 'one\n\ntwo' });
        await t.click('one', 2);
        await t.press(
          'Shift+ArrowRight',
          'Shift+ArrowRight',
          'Shift+ArrowRight'
        );
        await t.press('Backspace');
        same(await t.markdown(), 'onwo', 'document');
      },
    },
    {
      id: 'all',
      title: '全选后删除，再打字',
      async run(t) {
        await t.open({
          markdown: `${two}\n\n- item\n\n| a | b |\n| --- | --- |\n| c | d |`,
        });
        await t.click('Plan', 1);
        await t.press(`${t.mod}+a`, 'Backspace');
        same((await t.markdown()).trim(), '', 'cleared document');
        await t.type('fresh');
        same(await t.blocks(), ['fresh'], 'blocks');
      },
    },
    {
      id: 'toolbar-follows',
      title: '工具条在选区旁边，不挡住选中的字',
      only: mouse,
      async run(t) {
        await t.open({ markdown: two });
        await t.drag(['Second paragraph', 0], ['Second paragraph', 6]);
        await t.toolbar.waitFor();
        await t.page.waitForTimeout(250);
        const bar = await t.toolbar.boundingBox();
        const word = await t.page.evaluate(() => {
          const box = getSelection().getRangeAt(0).getBoundingClientRect();
          return { top: box.top, bottom: box.bottom };
        });
        const gap = Math.max(
          word.top - (bar.y + bar.height),
          bar.y - word.bottom
        );
        ok(gap >= 0 && gap < 40, `gap is ${Math.round(gap)}px`);
      },
    },
  ],
};
