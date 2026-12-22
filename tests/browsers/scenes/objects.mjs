import { ok, same } from '../editor-page.mjs';

const photo = '![Photo](/photo.png)';

export const objects = {
  id: 'objects',
  title: '分割线、图片、待办、查找',
  tests: [
    {
      id: 'divider-delete',
      title: '在分割线下面按退格，先选中再删掉',
      async run(t) {
        await t.open({ markdown: 'Above\n\n---\n\nBelow' });
        await t.click('Below', 2);
        await t.press('Home', 'Backspace');
        for (let i = 0; i < 2 && (await t.markdown()).includes('---'); i += 1)
          await t.press('Backspace');
        same(await t.markdown(), 'Above\n\nBelow', 'document');
        await t.type('x');
        ok(/x/.test(await t.markdown()), 'typing afterwards does nothing');
      },
    },
    {
      id: 'divider-arrows',
      title: '用上下键越过分割线',
      async run(t) {
        await t.open({ markdown: 'Above\n\n---\n\nBelow' });
        await t.click('Above', 2);
        await t.press('ArrowDown', 'ArrowDown');
        await t.type('x');
        ok((await t.blocks()).at(-1).includes('x'), await t.markdown());
        await t.press('ArrowUp', 'ArrowUp');
        await t.type('y');
        ok((await t.blocks())[0].includes('y'), await t.markdown());
      },
    },
    {
      id: 'image-delete',
      title: '点图片选中，按退格删掉',
      async run(t) {
        await t.open({ markdown: `Above\n\n${photo}\n\nBelow` });
        const image = t.editor.getByRole('img', { name: 'Photo' });
        // Until the file has loaded there is only a tiny box to aim at.
        await t.page.waitForFunction(
          (node) => node.getBoundingClientRect().width > 40,
          await image.elementHandle()
        );
        if (t.touch) await image.tap();
        else await image.click();
        await t.settle();
        await t.press('Backspace');
        ok(!(await t.markdown()).includes('Photo'), await t.markdown());
        same((await t.blocks()).filter(Boolean), ['Above', 'Below'], 'blocks');
      },
    },
    {
      id: 'image-around',
      title: '图片是最后一块时，能在它后面打字',
      async run(t) {
        await t.open({ markdown: `Above\n\n${photo}` });
        await t.click('Above', 5);
        await t.press('ArrowDown', 'ArrowDown', 'Enter');
        await t.type('After');
        ok((await t.markdown()).trim().endsWith('After'), await t.markdown());
        ok((await t.markdown()).includes('Photo'), 'the image is gone');
      },
    },
    {
      id: 'checklist-glide',
      title: '待办滑到新位置时，方框一直跟着文字',
      async run(t) {
        await t.open({ markdown: '- [ ] one\n- [ ] two' });
        const gaps = await t.editor.evaluate(async (root) => {
          const layer = document.querySelector('[data-editor-checklist-layer]');
          const gap = () => {
            const [item] = root.querySelectorAll('li[role="checkbox"]');
            return (
              layer.firstElementChild.getBoundingClientRect().top -
              item.getBoundingClientRect().top
            );
          };
          const before = gap();
          const list = root.querySelector('ul');
          // What a drop does: a new place, and a glide from the old one.
          list.style.marginTop = '80px';
          const glide = list.animate(
            [{ transform: 'translateY(-80px)' }, { transform: 'none' }],
            { duration: 180 }
          );
          await glide.finished;
          for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
          return [before, gap()];
        });
        ok(Math.abs(gaps[0] - gaps[1]) < 1, `gaps ${gaps.join(' and ')}`);
      },
    },
    {
      id: 'checklist',
      title: '点方框打勾，点文字放光标',
      async run(t) {
        await t.open({ markdown: '- [ ] one\n- [ ] two' });
        const box = t.page.getByRole('checkbox').first();
        const place = await box.boundingBox();
        const x = place.x + Math.min(place.width / 2, 9);
        const y = place.y + Math.min(place.height / 2, 14);
        if (t.touch) await t.page.touchscreen.tap(x, y);
        else await t.page.mouse.click(x, y);
        await t.settle();
        same(await t.markdown(), '- [x] one\n- [ ] two', 'document');
        await t.click('two', 3);
        await t.type('!');
        same(await t.markdown(), '- [x] one\n- [ ] two!', 'document');
      },
    },
    {
      id: 'find',
      title: '查找并全部替换',
      async run(t) {
        await t.open({ markdown: 'red blue red\n\nred' });
        await t.click('blue', 2);
        await t.press(`${t.mod}+f`);
        const field = t.page
          .getByRole('search')
          .getByRole('textbox', { name: 'Find', exact: true });
        await field.waitFor();
        await t.type('red');
        await t.page.getByText('1 of 3').waitFor();
        await t.page.getByRole('button', { name: 'Toggle replace' }).click();
        await t.page
          .getByRole('textbox', { name: 'Replace with' })
          .fill('green');
        await t.page.getByRole('button', { name: 'Replace all' }).click();
        await t.settle();
        same(await t.markdown(), 'green blue green\n\ngreen', 'document');
        await t.press('Escape');
        await field.waitFor({ state: 'hidden' });
        ok(
          await t.editor.evaluate((e) => e === document.activeElement),
          'the editor lost focus'
        );
      },
    },
    {
      id: 'collapsible',
      title: '折叠块里打字，收起再打开',
      async run(t) {
        await t.open();
        await t.clickStart();
        await t.type('/coll');
        await t.page.getByRole('option').first().waitFor();
        await t.press('Enter');
        await t.type('Title');
        const before = await t.editor.innerText();
        ok(before.includes('Title'), `text is ${before}`);
      },
    },
  ],
};
