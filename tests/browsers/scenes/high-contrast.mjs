import { ok } from '../editor-page.mjs';

/** Colours and outline of the first match, as the browser draws them. */
const look = (locator) =>
  locator.first().evaluate((element) => {
    const { color, backgroundColor, outlineStyle, outlineWidth } =
      getComputedStyle(element);
    return {
      color,
      fill: backgroundColor,
      line: outlineStyle === 'none' ? 0 : Number.parseFloat(outlineWidth),
    };
  });

export const highContrast = {
  id: 'high-contrast',
  title: 'Windows 高对比',
  tests: [
    {
      id: 'states',
      title: '焦点、按下的按钮、标记的文字和菜单选中项都看得出来',
      only: (browser) => !browser.touch && !browser.apple,
      async run(t) {
        const { page } = t;
        await page.emulateMedia({ forcedColors: 'active' });
        await t.open({
          markdown: '==marked== words\n\n- [x] Done\n- [ ] Open',
          props: { blockHandle: false },
        });
        await page.keyboard.press('Tab');
        const focused = await look(page.locator(':focus'));
        ok(focused.line >= 2, 'the focused button has no line around it');

        const mark = await look(page.locator('mark'));
        ok(mark.color !== mark.fill, 'marked words disappear');

        const boxes = page.locator('[data-slot="checkbox-control"]');
        const checked = await look(boxes.nth(0));
        const open = await look(boxes.nth(1));
        ok(checked.fill !== open.fill, 'checked and open look the same');

        await t.editor.click();
        await t.press(`${t.mod}+a`, `${t.mod}+b`);
        const button = (name) =>
          page.getByRole('button', { name, exact: true });
        const bold = await look(button('Bold'));
        const italic = await look(button('Italic'));
        ok(bold.fill !== italic.fill, 'a pressed button looks like the others');

        await t.caretAtEnd();
        await t.press('Enter', 'Enter');
        await t.type('/');
        const options = page.getByRole('option');
        await options.first().waitFor();
        const chosen = await look(
          page.locator('[role=option][aria-selected=true]')
        );
        const other = await look(
          page.locator('[role=option][aria-selected=false]')
        );
        ok(
          chosen.fill !== other.fill,
          'the chosen menu line looks like others'
        );
      },
    },
  ],
};
