import { ok, same } from '../editor-page.mjs';

const mouse = (browser) => !browser.touch;
const doc = {
  markdown: 'Alpha\n\nBeta\n\nGamma',
  props: { blockHandle: true },
};

/** Drag the handle beside `from` until the pointer is over `to`. */
async function moveBlock(t, from, to, edge) {
  const start = await t.point(from, 1);
  await t.page.mouse.move(start.x, start.y);
  const handle = t.page.getByRole('button', { name: /^Block actions/ });
  await handle.waitFor();
  const box = await handle.boundingBox();
  await t.page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await t.page.mouse.down();
  await t.page.mouse.move(
    box.x + box.width / 2 + 6,
    box.y + box.height / 2 + 6,
    { steps: 3 }
  );
  const target = await t.point(to, 1);
  const y = target.y + (edge === 'after' ? 8 : -8);
  await t.page.mouse.move(target.x, y, { steps: 6 });
  await t.page.mouse.move(target.x + 2, y, { steps: 2 });
  return () => t.page.mouse.up();
}

export const drag = {
  id: 'drag',
  title: '拖动',
  alone: true,
  tests: [
    {
      id: 'callout-line',
      title: '提示块里唯一的一行拖出去，不留空的提示块；手柄不盖住图标',
      only: mouse,
      async run(t) {
        await t.open({
          ...doc,
          markdown: 'Alpha\n\n> [!NOTE]\n> Inside\n\nOmega',
        });
        const drop = await moveBlock(t, 'Inside', 'Omega', 'after');
        const icon = t.editor.locator('[data-callout-head] svg');
        const [mark, handle] = [
          await icon.boundingBox(),
          await t.page.locator('[data-block-gutter]').boundingBox(),
        ];
        ok(
          handle.x >= mark.x + mark.width - 0.5,
          `the handle starts at ${handle.x}, the icon ends at ${mark.x + mark.width}`
        );
        await drop();
        await t.settle();
        same(await t.markdown(), 'Alpha\n\nOmega\n\nInside', 'document');
        await t.press(`${t.mod}+z`);
        ok((await t.markdown()).includes('[!NOTE]'), 'undo brings it back');
      },
    },
    {
      id: 'narrow-margin',
      title: '贴着行首开始拖选，得到的是文字，不是手柄；边距很窄也一样',
      only: mouse,
      async run(t) {
        for (const [margin, before] of [
          [32, 2],
          [16, 2],
          [8, 0],
        ]) {
          await t.open(doc);
          const content = `[contenteditable=true] { padding-inline-start: ${margin}px !important }`;
          await t.page.addStyleTag({ content });
          const start = await t.point('Beta');
          const end = await t.point('Beta', 3);
          // The pointer comes from the text, so the handle is there already.
          await t.page.mouse.move(end.x, end.y);
          const handle = t.page.getByRole('button', { name: /^Block actions/ });
          await handle.waitFor();
          // `start` is one pixel into the text.
          await t.page.mouse.move(start.x - 1 - before, start.y, {
            steps: 4,
          });
          await t.page.mouse.down();
          await t.page.mouse.move(end.x, end.y, { steps: 6 });
          await t.page.mouse.up();
          same(await t.selectedText(), 'Bet', `selected at ${margin} px`);
        }
        const drop = await moveBlock(t, 'Alpha', 'Gamma', 'after');
        await drop();
        await t.settle();
        same(await t.markdown(), 'Beta\n\nGamma\n\nAlpha', 'document');
      },
    },
    {
      id: 'down',
      title: '用手柄把第一段拖到最后',
      only: mouse,
      async run(t) {
        await t.open(doc);
        const drop = await moveBlock(t, 'Alpha', 'Gamma', 'after');
        await drop();
        await t.settle();
        same(await t.markdown(), 'Beta\n\nGamma\n\nAlpha', 'document');
      },
    },
    {
      id: 'up',
      title: '用手柄把最后一段拖到最前，可撤销',
      only: mouse,
      async run(t) {
        await t.open(doc);
        const drop = await moveBlock(t, 'Gamma', 'Alpha', 'before');
        await drop();
        await t.settle();
        same(await t.markdown(), 'Gamma\n\nAlpha\n\nBeta', 'document');
        await t.click('Beta', 1);
        await t.press(`${t.mod}+z`);
        same(await t.markdown(), 'Alpha\n\nBeta\n\nGamma', 'after undo');
      },
    },
    {
      id: 'handle-place',
      title: '第一次点进哪一段，手柄就在哪一段旁边',
      async run(t) {
        await t.open(doc);
        await t.click('Gamma', 2);
        const handle = await t.page
          .getByRole('button', { name: /^Block actions/ })
          .boundingBox();
        const text = await t.point('Gamma', 2);
        const off = Math.abs(handle.y + handle.height / 2 - text.y);
        ok(off < 12, `the handle is ${Math.round(off)}px away from the line`);
      },
    },
    {
      id: 'handle-keys',
      title: '手柄上按上下键移动',
      async run(t) {
        await t.open(doc);
        await t.click('Beta', 1);
        const handle = t.page.getByRole('button', { name: /^Block actions/ });
        await handle.focus();
        await t.press('ArrowUp');
        same(await t.markdown(), 'Beta\n\nAlpha\n\nGamma', 'document');
      },
    },
    {
      id: 'text',
      title: '拖动选中的文字到别处，不重复不丢失',
      only: mouse,
      async run(t) {
        await t.open({ markdown: 'move word here\n\nend of text' });
        await t.click('move word', 6, { clickCount: 2 });
        const from = await t.point('move word', 7);
        const to = await t.point('end of text', 11);
        await t.page.waitForTimeout(550);
        await t.page.mouse.move(from.x, from.y);
        await t.page.mouse.down();
        await t.page.mouse.move(from.x + 8, from.y + 4, { steps: 4 });
        await t.page.mouse.move(to.x, to.y, { steps: 6 });
        await t.page.mouse.move(to.x - 1, to.y);
        await t.page.mouse.up();
        await t.settle();
        const words = (await t.markdown()).match(/\w+/g).sort();
        same(
          words.join(' ').replace('textword', 'text word'),
          'end here move of text word',
          'words'
        );
      },
    },
  ],
};
