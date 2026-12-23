import { ok, same } from '../editor-page.mjs';

const only = (browser) => browser.screenKeyboard;

const lines = (count) =>
  Array.from({ length: count }, (_, i) => `Line ${i + 1}`).join('\n\n');

/** What is on the screen above the keyboard, and where the caret is in it. */
const look = (t) =>
  t.editor.evaluate((root) => {
    const view = window.visualViewport;
    const start = view.pageTop - window.scrollY;
    const top = Math.round(start);
    const bottom = Math.round(start + view.height);
    const selection = getSelection();
    const range = selection.rangeCount && selection.getRangeAt(0).cloneRange();
    if (!range) return { top, bottom };
    // An empty line has no box of its own; its block has one.
    const box = range.getClientRects()[0] ?? null;
    const node = selection.focusNode;
    const element = node instanceof Element ? node : node.parentElement;
    const caret = box?.height ? box : element.getBoundingClientRect();
    const [x, y] = [caret.left + 1, caret.top + caret.height / 2];
    const over = document.elementFromPoint(x, y);
    return {
      top,
      bottom,
      keyboard: Math.round(window.innerHeight - view.height),
      caret: [Math.round(caret.top), Math.round(caret.bottom)],
      covered: root.contains(over) ? null : (over?.outerHTML ?? 'nothing'),
    };
  });

async function keyboardUp(t) {
  await t.page.waitForFunction(
    () => window.innerHeight - window.visualViewport.height > 150
  );
  // The page slides until the caret is above the keyboard.
  await t.page.waitForTimeout(1500);
}

async function caretInView(t, when) {
  await t.page.waitForTimeout(1200);
  const seen = await look(t);
  ok(
    seen.caret &&
      seen.caret[0] >= seen.top &&
      seen.caret[1] <= seen.bottom &&
      !seen.covered,
    `${when}: ${JSON.stringify(seen).slice(0, 300)}`
  );
}

async function writeOn(t, line) {
  await t.tap(line, line.length);
  await keyboardUp(t);
  await caretInView(t, 'keyboard opened');
  await t.type(' more');
  await caretInView(t, 'after typing');
  for (let i = 1; i <= 6; i += 1) {
    await t.press('Enter');
    await t.type(`New ${i}`);
  }
  await caretInView(t, 'after six new lines');
  ok((await t.markdown()).includes(`${line} more`), 'text went elsewhere');
}

export const screenKeyboard = {
  id: 'screen-keyboard',
  title: '屏幕键盘弹出后',
  tests: [
    {
      id: 'scrolling-editor',
      title: '编辑框自己滚动，正在写的那一行看得见',
      only,
      async run(t) {
        await t.open({ markdown: lines(40) });
        await writeOn(t, 'Line 9');
      },
    },
    {
      id: 'growing-editor',
      title: '编辑框跟着内容变高、页面滚动，正在写的那一行看得见',
      only,
      async run(t) {
        await t.open({ markdown: lines(40), props: { className: 'min-h-96' } });
        await writeOn(t, 'Line 13');
      },
    },
    {
      id: 'last-line',
      title: '在文末接着写，看得见',
      only,
      async run(t) {
        await t.open({ markdown: lines(12), props: { className: 'min-h-96' } });
        await writeOn(t, 'Line 12');
      },
    },
    {
      id: 'toolbar',
      title: '工具栏停在键盘上方，点得到，点完键盘不收起',
      only,
      async run(t) {
        await t.open({ markdown: lines(40), props: { className: 'min-h-96' } });
        await t.tap('Line 13', 7);
        await keyboardUp(t);
        const bar = t.page.getByRole('toolbar').first();
        const box = await bar.boundingBox();
        const { top, bottom, keyboard } = await look(t);
        ok(
          box.y >= top - 1 && box.y + box.height <= bottom + 1,
          `toolbar ${JSON.stringify(box)} is not between ${top} and ${bottom}`
        );
        await bar.getByRole('button', { name: 'Bold' }).first().tap();
        await t.type('b');
        ok((await t.markdown()).includes('Line 13**b**'), await t.markdown());
        same((await look(t)).keyboard, keyboard, 'keyboard height');
      },
    },
    {
      id: 'toolbar-short-page',
      title: '短文档被键盘顶上去一点，工具栏中间的按钮不被地址栏盖住',
      only,
      async run(t) {
        await t.open({ markdown: 'Read this page now' });
        await t.tap('Read this page now', 18);
        await keyboardUp(t);
        await t.type(' or later');
        same(await t.markdown(), 'Read this page now or later', 'typed');
        const { keyboard } = await look(t);
        // The browser's own bar lies over the middle, so a tap would open that.
        await t.mainToolbarButton('Undo').tap();
        await t.settle();
        same(await t.markdown(), 'Read this page now', 'after Undo');
        same((await look(t)).keyboard, keyboard, 'keyboard height');
      },
    },
  ],
};
