import { ok, same, wait } from '../editor-phone.mjs';

const plan =
  'Plan for the week\n\nWrite the first draft of the letter and send it to Mina.\n\nCall the printer.';
const toolbar = '[data-editor-floating-toolbar][data-state="open"]';

async function clearOfTheSystem(t) {
  const [bar, view, caret] = [
    await t.box(toolbar),
    await t.view(),
    await t.caret(),
  ];
  ok(bar, 'the toolbar did not open');
  ok(
    bar.bottom <= view.bottom + 1,
    `toolbar ends at ${bar.bottom}, keyboard starts at ${view.bottom}`
  );
  ok(bar.left >= 0 && bar.right <= view.right, 'the toolbar leaves the screen');
  // Copy and Paste sits above the words, its handles below them.
  ok(bar.top > caret.bottom + 30, 'the toolbar covers the handles');
}

export const selection = {
  id: 'selection',
  title: '选字',
  tests: [
    {
      id: 'long-press',
      title: '长按选中一个词，不弹出块菜单，工具条在键盘上方',
      async run(t) {
        await t.open({ markdown: plan, props: { contextMenu: true } });
        await t.longPress('draft', 2);
        same((await t.selected()).trim(), 'draft', 'selection');
        ok(!(await t.box('[role="menu"]')), 'the block menu opened');
        await clearOfTheSystem(t);
      },
    },
    {
      id: 'copy-paste',
      title: '拖动手柄多选一个词，用系统菜单复制、粘贴，粗体还在',
      async run(t) {
        await t.open({
          markdown:
            'Plan\n\nWrite the **first** draft today.\n\nCall the printer.',
        });
        await t.longPress('draft', 2);
        const { left, bottom } = await t.caret();
        const handle = await t.phone.toScreen(left - 6, bottom + 10);
        const word = await t.point('first', 0);
        await t.phone.sh(
          `input swipe ${handle.x} ${handle.y} ${word.x - 14} ${word.y + 26} 900`
        );
        await wait(900);
        same(await t.selected(), 'first draft', 'selection after dragging');
        // The system menu is out of reach of the page: Copy is its second word.
        const above = await t.caret();
        const menu = await t.phone.toScreen(0, above.top - 27);
        await t.phone.tap(Math.round(92 * t.keyboard.unit), menu.y);
        await wait(700);
        const end = await t.point('printer.', 8);
        await t.phone.tap(end.x, end.y);
        await wait(900);
        await t.key('enter');
        await wait(400);
        // Tapping the caret shows its handle, tapping the handle the menu.
        const caret = await t.caret();
        const line = await t.phone.toScreen(
          caret.left + 3,
          (caret.top + caret.bottom) / 2
        );
        await t.phone.tap(line.x, line.y);
        await wait(900);
        await t.phone.tap(line.x, line.y + Math.round(23 * t.keyboard.unit));
        await wait(900);
        await t.phone.tap(line.x, line.y - Math.round(40 * t.keyboard.unit));
        await wait(800);
        same(
          await t.markdown(),
          'Plan\n\nWrite the **first** draft today.\n\nCall the printer.\n\n**first** draft',
          'document'
        );
      },
    },
    {
      id: 'double-tap',
      title: '双击选中一个词，点粗体',
      async run(t) {
        await t.open({ markdown: plan });
        await t.tapText('Write', 2);
        await t.doubleTap('letter', 2);
        same((await t.selected()).trim(), 'letter', 'selection');
        await clearOfTheSystem(t);
        await t.tapElement(`${toolbar} button[aria-label="Bold"]`);
        ok((await t.markdown()).includes('**letter**'), await t.markdown());
        same((await t.selected()).trim(), 'letter', 'selection after Bold');
      },
    },
    {
      id: 'drag-handle',
      title: '拖动选择柄，选区变大，工具条还在',
      async run(t) {
        await t.open({ markdown: plan });
        await t.longPress('draft', 2);
        const from = await t.point('draft', 5);
        const to = await t.point('letter', 6);
        const drop = Math.round(18 * t.keyboard.unit);
        await t.phone.sh(
          `input swipe ${from.x + 10} ${from.y + drop + 12} ${to.x + 10} ${to.y + drop + 12} 900`
        );
        await wait(1200);
        same((await t.selected()).trim(), 'draft of the letter', 'selection');
        await clearOfTheSystem(t);
      },
    },
    {
      id: 'replace',
      title: '选中后直接打字，替换选中的词',
      async run(t) {
        await t.open({ markdown: plan });
        await t.tapText('Write', 2);
        await t.doubleTap('letter', 2);
        await t.type('note');
        await wait(400);
        ok(
          (await t.markdown()).includes('draft of the note and send'),
          await t.markdown()
        );
      },
    },
    {
      id: 'delete',
      title: '选中后退格，只删选中的',
      async run(t) {
        await t.open({ markdown: plan });
        await t.tapText('Write', 2);
        await t.doubleTap('first', 2);
        await t.key('backspace');
        await wait(400);
        const text = (await t.markdown()).split('\n\n')[1].replace(/\s+/g, ' ');
        same(
          text,
          'Write the draft of the letter and send it to Mina.',
          'document'
        );
      },
    },
  ],
};
