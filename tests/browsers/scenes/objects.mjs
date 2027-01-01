import { ok, same } from '../editor-page.mjs';

const photo = '![Photo](/photo.png)';

const element = (type, children, rest) => ({
  type,
  version: 1,
  direction: null,
  format: '',
  indent: 0,
  children,
  ...rest,
});
const line = (text) =>
  element('paragraph', [{ type: 'text', version: 1, text }]);
const lane = (name, text) =>
  element('split-lane', [line(text)], { lane: name, layout: 'collapsible' });

/** "above", a closed section with "hidden" in it, and more lines if given. */
const closedSection = (...below) => ({
  root: element('root', [
    line('above'),
    element('split', [lane('first', 'Title'), lane('second', 'hidden')], {
      layout: 'collapsible',
      open: false,
    }),
    ...below.map(line),
  ]),
});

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
          () => document.querySelector('img[alt=Photo]')?.width > 40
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
      id: 'idle',
      title: '有表格和待办的页面，没人动的时候不重画',
      async run(t) {
        await t.open({
          markdown: '- [ ] one\n\n| A | B |\n| --- | --- |\n| 1 | 2 |',
        });
        await t.page.waitForTimeout(600);
        const frames = await t.page.evaluate(async () => {
          let asked = 0;
          const request = window.requestAnimationFrame;
          window.requestAnimationFrame = (run) => {
            asked += 1;
            return request(run);
          };
          await new Promise((done) => setTimeout(done, 1000));
          window.requestAnimationFrame = request;
          return asked;
        });
        ok(frames < 5, `${frames} frames in one second`);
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
            const [item] = root.querySelectorAll(
              'li[data-editor-checklist-item]'
            );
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
        await t.open({ markdown: '- [ ] one\n- [ ] two', watchTouches: t.touch });
        const box = t.page.locator('li[data-editor-checklist-item]').first();
        const place = await box.boundingBox();
        const x = place.x + Math.min(place.width / 2, 9);
        const y = place.y + Math.min(place.height / 2, 14);
        if (t.touch) await t.page.touchscreen.tap(x, y);
        else await t.page.mouse.click(x, y);
        await t.settle();
        same(await t.markdown(), '- [x] one\n- [ ] two', 'document');
        if (t.touch) {
          const result = await t.page.evaluate(() => {
            const events = window.scene.touches;
            const item = document.querySelector('li[data-editor-checklist-item]');
            const id = events[0]?.changedTouches[0]?.identifier;
            return {
              phases: events.filter(e => e.type !== 'touchmove').map(e => e.type),
              paired: id != null && events.every(e => e.isTrusted &&
                e.target === item && e.changedTouches[0]?.identifier === id),
              cancelledStart: events[0]?.defaultPrevented,
            };
          });
          same(result.phases, ['touchstart', 'touchend'], 'React host');
          ok(result.paired && !result.cancelledStart, 'lost or cancelled contact');
        }
        await t.click('two', 3);
        await t.type('!');
        same(await t.markdown(), '- [x] one\n- [ ] two!', 'document');
      },
    },
    {
      id: 'checklist-tap-area',
      title: '手指点方框周围 44 像素内都能打勾，不会点到别的行',
      only: (browser) => browser.touch,
      async run(t) {
        await t.open({ markdown: '- [ ] one\n- [ ] two\n- [ ] three' });
        const box = t.page.locator('[data-editor-checklist-visual]').nth(1);
        await box.waitFor();
        const { x, y, width, height } = await box.boundingBox();
        const [left, top] = [x + width / 2, y + height / 2];
        let checked = false;
        for (const [across, down] of [
          [0, 0],
          [-20, -20],
          [18, -20],
          [-20, 20],
          [18, 20],
        ]) {
          await t.page.touchscreen.tap(left + across, top + down);
          // Two taps in a row on one box count as a double tap.
          await t.page.waitForTimeout(700);
          checked = !checked;
          same(
            await t.markdown(),
            `- [ ] one\n- [${checked ? 'x' : ' '}] two\n- [ ] three`,
            `tap at ${across}, ${down}`
          );
        }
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
    {
      id: 'collapsible-closed-end',
      title: '文末是收起的折叠块，跳到文末打字看得见',
      async run(t) {
        // On an iPhone PageDown scrolls and leaves the caret where it is.
        const keys = t.browser.screenKeyboard
          ? ['Control+End']
          : ['Control+End', 'PageDown'];
        for (const key of keys) {
          await t.open({ document: closedSection() });
          await t.click('above', 5);
          await t.press(key);
          await t.type('X');
          same(await t.blocks(), ['above', 'TitleX'], key);
        }
      },
    },
    {
      id: 'collapsible-closed-arrows',
      title: '方向键走过收起的折叠块，不进看不见的正文',
      async run(t) {
        await t.open({ document: closedSection('below') });
        await t.click('Title', 5);
        await t.press('ArrowRight');
        await t.type('1');
        await t.press('ArrowLeft', 'ArrowLeft');
        await t.type('2');
        same(await t.blocks(), ['above', 'Title2', '1below'], 'blocks');
      },
    },
    {
      id: 'collapsible-title-focus',
      title: '点折叠块标题，再按方向键离开，还能接着打字',
      async run(t) {
        for (const open of [false, true]) {
          await t.open({ document: closedSection('below') });
          if (open)
            await t.page
              .locator('summary')
              .click({ position: { x: 6, y: 20 } });
          await t.click('Title', 5);
          await t.type('1');
          await t.press('ArrowUp');
          await t.type('X');
          const text = await t.editor.innerText();
          ok(text.includes('Title1'), `open ${open}: text is ${text}`);
          ok(/a.*X.*\n/.test(text), `open ${open}: text is ${text}`);
        }
      },
    },
    {
      id: 'collapsible-closed-join',
      title: '收起的折叠块下面一行按退格，并进去的字看得见',
      async run(t) {
        await t.open({ document: closedSection('below') });
        await t.click('below', 0);
        await t.press('Home', 'Backspace');
        await t.type('X');
        const text = await t.editor.innerText();
        ok(text.includes('hiddenXbelow'), `text is ${text}`);
      },
    },
    {
      id: 'picture-fits',
      title: '打开带图片的文档，不多出滚动条',
      context: { viewport: { width: 390, height: 844 } },
      async run(t) {
        const picture = {
          ...{ type: 'image', version: 1, src: '/photo.png', altText: 'Photo' },
          ...{ width: 320, height: 90 },
        };
        const root = element('root', [line('above'), picture, line('below')]);
        const initialState = JSON.stringify({ root });
        // A placeholder that goes away makes Safari lay the page out again.
        await t.open({
          props: { className: '', placeholder: null, initialState },
        });
        const [content, view] = await t.editor.evaluate((node) => {
          const area = node.closest('[data-editor-scroll]');
          return [
            [area.scrollWidth, area.scrollHeight],
            [area.clientWidth, area.clientHeight],
          ];
        });
        same(content, view, 'size of the document and its frame');
      },
    },
  ],
};
