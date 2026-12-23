import { ok, same } from '../editor-page.mjs';

const only = (browser) => browser.screenKeyboard;

/**
 * Two quick taps on a word, which select it on every phone. The keyboard is
 * open already: opening it moves the text away under the second tap. On a slow
 * machine the two can also be too far apart, so there are three attempts.
 */
async function doubleTap(t, word) {
  await t.tap(word, 2);
  await t.page.waitForTimeout(1500);
  for (let left = 3; left; left -= 1) {
    const { x, y } = await t.point(word, 2);
    await t.page.mouse.click(x, y, { clickCount: 2 });
    await t.page.waitForTimeout(800);
    if (await t.selectedText()) return;
  }
}

/** Drags the handle below the end of the selection to a place in the text. */
async function dragHandle(t, text, offset) {
  const end = await t.page.evaluate(() => {
    const box = [...getSelection().getRangeAt(0).getClientRects()].at(-1);
    return { x: box.right, y: box.bottom };
  });
  const to = await t.point(text, offset);
  await t.page.mouse.move(end.x + 1, end.y + 6);
  await t.page.mouse.down();
  await t.page.mouse.move((end.x + to.x) / 2, (end.y + to.y) / 2 + 6);
  await t.page.mouse.move(to.x, to.y + 6);
  await t.page.mouse.up();
  await t.page.waitForTimeout(600);
}

export const finger = {
  id: 'finger',
  title: '手指选字',
  tests: [
    {
      id: 'double-tap',
      title: '连点两下选中一个词，工具条出现，加粗只作用在这个词',
      only,
      async run(t) {
        await t.open({ markdown: 'Press this word' });
        await doubleTap(t, 'this');
        same((await t.selectedText()).trim(), 'this', 'selection');
        await t.toolbar.waitFor();
        await t.toolbar.getByRole('button', { name: 'Bold' }).tap();
        await t.settle();
        same(await t.markdown(), 'Press **this** word', 'document');
      },
    },
    {
      id: 'handle',
      title: '拖选区的把手，跨到下一段',
      only,
      async run(t) {
        await t.open({ markdown: 'First words here\n\nSecond words there' });
        await doubleTap(t, 'First');
        await dragHandle(t, 'Second words', 6);
        const selected = await t.selectedText();
        ok(
          /^First words here\s+Second\s*$/.test(selected),
          `selected "${selected}"`
        );
        await t.toolbar.waitFor();
        await t.press('Backspace');
        ok(/^\s?words there$/.test(await t.markdown()), await t.markdown());
      },
    },
    {
      id: 'replace',
      title: '选中一个词直接打字，换掉它',
      only,
      async run(t) {
        await t.open({ markdown: 'Press this word' });
        await doubleTap(t, 'this');
        await t.type('that');
        same(await t.markdown(), 'Press that word', 'document');
      },
    },
  ],
};
