import { ok, same, wait } from '../editor-phone.mjs';

const lines = (count) =>
  Array.from({ length: count }, (_, i) => `Line ${i + 1} of the note`).join(
    '\n\n'
  );
const bar = '[data-toolbar-bar]';

async function caretInSight(t, when) {
  const [caret, view, docked] = [
    await t.caret(),
    await t.view(),
    await t.box(`${bar}[data-docked]`),
  ];
  const bottom = docked ? docked.top : view.bottom;
  ok(
    caret.top >= view.top - 1 && caret.bottom <= bottom + 1,
    `${when}: the caret is at ${caret.top}–${caret.bottom}, one sees ${view.top}–${bottom}`
  );
}

export const keyboard = {
  id: 'keyboard',
  title: '键盘弹出和收起',
  tests: [
    {
      id: 'caret',
      title: '点屏幕下方的一行，键盘弹出后光标看得见',
      async run(t) {
        await t.open({ markdown: lines(30), props: { className: '' } });
        await t.tapText('Line 17 of', 7);
        await caretInSight(t, 'after the keyboard opened');
        await t.key('enter', 6);
        await wait(500);
        await caretInSight(t, 'after six new lines');
        await t.type('abc', { capital: true });
        await caretInSight(t, 'after typing');
      },
    },
    {
      id: 'last-line',
      title: '在页面最后一行接着写，光标不会藏到工具栏后面',
      async run(t) {
        await t.open({ markdown: lines(30), props: { className: '' } });
        await t.page(() => {
          document.querySelector('#plain').remove();
          document.querySelector('main').style.padding = '0';
          scrollTo(0, document.body.scrollHeight);
        });
        await t.tapText('Line 30 of', 7);
        await wait(1200);
        await caretInSight(t, 'after the keyboard opened');
        await t.key('enter', 5);
        await wait(1500);
        await caretInSight(t, 'after five new lines');
      },
    },
    {
      id: 'toolbar',
      title: '工具栏滚出屏幕后停在键盘上方，点得到，收起键盘后回原处',
      async run(t) {
        await t.open({ markdown: lines(30), props: { className: '' } });
        await t.tapText('Line 17 of', 7);
        const [docked, view] = [
          await t.box(`${bar}[data-docked]`),
          await t.view(),
        ];
        ok(docked, 'the toolbar is out of reach');
        ok(
          Math.abs(docked.bottom - view.bottom) < 2,
          `toolbar ends at ${docked.bottom}, keyboard starts at ${view.bottom}`
        );
        await t.tapElement(`${bar} button[aria-label="Bulleted list"]`);
        await wait(300);
        ok(
          (await t.markdown()).includes('- Line 17'),
          'the button did nothing'
        );
        ok(await t.keyboard.shown(), 'the keyboard closed');
        await t.page(() => document.activeElement.blur());
        await wait(900);
        ok(
          !(await t.box(`${bar}[data-docked]`)),
          'the toolbar stayed at the bottom'
        );
      },
    },
    {
      id: 'slash-room',
      title: '斜杠菜单整个在键盘上方，最后一项滚得到、点得到',
      async run(t) {
        await t.open({ markdown: 'Above' });
        await t.tapText('Above', 5);
        await t.key('enter');
        await t.type('/', { capital: true });
        await wait(800);
        const [menu, view] = [await t.box('[role="listbox"]'), await t.view()];
        ok(menu, 'the menu did not open');
        ok(
          menu.bottom <= view.bottom + 1,
          `menu ends at ${menu.bottom}, keyboard starts at ${view.bottom}`
        );
        ok(menu.height >= 130, `the menu is only ${menu.height} high`);
        await t.type('quo');
        await wait(600);
        await t.tapElement('[role="option"]');
        await t.type('ok', { capital: true });
        await wait(300);
        same((await t.markdown()).toLowerCase(), 'above\n\n> ok', 'document');
      },
    },
    {
      id: 'targets',
      title: '工具栏和菜单里的按钮至少 44 像素',
      async run(t) {
        await t.open();
        await t.tapStart();
        await t.type('/', { capital: true });
        await wait(800);
        const small = await t.page(() =>
          [
            ...document.querySelectorAll(
              '[data-editor-toolbar] button, [role="option"]'
            ),
          ]
            .map((element) => [
              element.ariaLabel ?? element.textContent,
              element.getBoundingClientRect(),
            ])
            .filter(
              ([, box]) => box.width && (box.width < 43.5 || box.height < 43.5)
            )
            .map(
              ([name, box]) =>
                `${name} ${Math.round(box.width)}×${Math.round(box.height)}`
            )
        );
        same(small, [], 'smaller than 44');
      },
    },
  ],
};
