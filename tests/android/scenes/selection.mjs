import { ok, same, wait } from '../editor-phone.mjs';

const plan =
  'Plan for the week\n\nWrite the first draft of the letter and send it to Mina.\n\nCall the printer.';
const toolbar = '[data-editor-floating-toolbar][data-state="open"]';

async function clearOfTheSystem(t) {
  for (let left = 25; left > 0 && !(await t.box(toolbar)); left -= 1)
    await wait(200);
  // It opens at half its size, then the page may slide to make room.
  await wait(300);
  for (let left = 15; left > 0; left -= 1) {
    const [bar, caret] = [await t.box(toolbar), await t.caret()];
    if (bar && bar.top > caret.bottom + 24) break;
    await wait(200);
  }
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
  // Copy and Paste sits above the words, its handles hang 22 px below them.
  ok(
    bar.top > caret.bottom + 24,
    `the toolbar covers the handles: it starts ${bar.top - caret.bottom} px below`
  );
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
        const dp = t.keyboard.unit;
        await t.phone.drag(handle, {
          x: Math.round(word.x - 5 * dp),
          y: Math.round(word.y + 20 * dp),
        });
        await wait(900);
        same(await t.selected(), 'first draft', 'selection after dragging');
        await t.phone.tapSystem('Copy');
        await wait(700);
        await t.tapText('printer.', 8);
        await t.key('enter');
        await wait(300);
        await t.still();
        const caret = await t.caret();
        const line = await t.phone.toScreen(
          caret.left + 40,
          (caret.top + caret.bottom) / 2
        );
        await t.phone.longPress(line.x, line.y, 800);
        await wait(900);
        await t.phone.tapSystem('Paste');
        await wait(800);
        same(
          await t.markdown(),
          'Plan\n\nWrite the **first** draft today.\n\nCall the printer.\n\n**first** draft',
          'document'
        );
      },
    },
    {
      id: 'comment',
      title: '选中一个词写评论，按钮不用横滑就看得见，发出后评论还在',
      async run(t) {
        await t.open({
          markdown: 'Plan the week today.\n\nCall the printer.',
          panel: 'comments',
          props: { comments: true },
        });
        await t.longPress('week', 2);
        const button = await t.box(`${toolbar} button[aria-label="Comment"]`);
        const width = await t.page(() => innerWidth);
        ok(
          button.right <= width,
          `the comment button ends at ${button.right} of ${width}`
        );
        await t.tapElement(`${toolbar} button[aria-label="Comment"]`);
        // Chrome puts a row of its own above the keys: do not measure again.
        await t.still();
        await t.type('looks good');
        await wait(600);
        const post = await t.page((toolbar) => {
          const post = [...document.querySelectorAll(`${toolbar} button`)].find(
            (button) => button.textContent.trim() === 'Post'
          );
          const { left, top, width, height } = post.getBoundingClientRect();
          return [left + width / 2, top + height / 2];
        }, toolbar);
        await t.phone.tapPage(...post);
        await wait(900);
        const page = await t.page(() => document.body.innerText);
        ok(/looks good/i.test(page), 'the comment is not in the list');
        same(
          (await t.screenText())[0],
          'Plan the week today.',
          'text on the screen'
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
        await clearOfTheSystem(t);
        const from = await t.point('draft', 5);
        const to = await t.point('letter', 6);
        const drop = Math.round(18 * t.keyboard.unit);
        await t.phone.drag(
          { x: from.x + 10, y: from.y + drop + 12 },
          { x: to.x + 10, y: to.y + drop + 12 }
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
