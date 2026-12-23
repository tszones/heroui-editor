import { ok, same } from '../editor-page.mjs';

export const slash = {
  id: 'slash',
  title: '斜杠菜单',
  tests: [
    {
      id: 'keyboard',
      title: '打 / 搜索，回车插入',
      async run(t) {
        await t.open({ markdown: 'Intro' });
        await t.caretAtEnd();
        await t.press('Enter');
        await t.type('/head');
        const menu = t.page.getByRole('listbox');
        await menu.waitFor();
        await t.press('ArrowDown', 'Enter');
        await t.type('Section');
        same(await t.markdown(), 'Intro\n\n## Section', 'document');
        await menu.waitFor({ state: 'hidden' });
      },
    },
    {
      id: 'pointer',
      title: '用鼠标或手指点一项',
      async run(t) {
        await t.open();
        await t.clickStart();
        await t.type('/quo');
        const option = t.page.getByRole('option', { name: /^Quote/ });
        await option.waitFor();
        if (t.touch) await option.tap();
        else await option.click();
        await t.settle();
        await t.type('Said');
        same(await t.markdown(), '> Said', 'document');
      },
    },
    {
      id: 'dialog',
      title: '从菜单打开弹窗，直接打字就进输入框',
      async run(t) {
        await t.open({ markdown: 'Intro' });
        await t.caretAtEnd();
        await t.press('Enter');
        await t.type('/image');
        await t.page.getByRole('option', { name: /^Image/ }).waitFor();
        await t.press('Enter');
        const field = t.page.getByRole('dialog').getByRole('textbox').first();
        await field.waitFor();
        await t.page.waitForTimeout(400);
        await t.type('/cat.png');
        same(await field.inputValue(), '/cat.png', 'address');
      },
    },
    {
      id: 'escape',
      title: '按 Esc 关掉，已打的字留着',
      async run(t) {
        await t.open();
        await t.clickStart();
        await t.type('/he');
        const menu = t.page.getByRole('listbox');
        await menu.waitFor();
        await t.press('Escape');
        await menu.waitFor({ state: 'hidden' });
        await t.type('y');
        same(await t.markdown(), '/hey', 'document');
      },
    },
    {
      id: 'scroll',
      title: '往下走到底，当前项始终看得见',
      async run(t) {
        await t.open();
        await t.clickStart();
        await t.type('/');
        const menu = t.page.getByRole('listbox');
        await menu.waitFor();
        const count = await menu.getByRole('option').count();
        for (let i = 0; i < count - 1; i += 1)
          await t.page.keyboard.press('ArrowDown');
        await t.settle();
        await t.page.waitForTimeout(200);
        const hidden = await menu.evaluate((list) => {
          const active = list.querySelector(
            '[aria-selected="true"],[data-focused="true"]'
          );
          if (!active) return 'no option is active';
          const box = active.getBoundingClientRect();
          let parent = active.parentElement;
          while (
            parent &&
            !/auto|scroll/.test(getComputedStyle(parent).overflowY)
          )
            parent = parent.parentElement;
          const area = (
            parent ?? document.documentElement
          ).getBoundingClientRect();
          return box.top >= area.top - 1 && box.bottom <= area.bottom + 1
            ? ''
            : `"${active.textContent}" is outside the list`;
        });
        same(hidden, '', 'active option');
      },
    },
    {
      id: 'resting-mouse',
      title: '鼠标停在菜单上，方向键照样一次走一项',
      only: (browser) => !browser.touch,
      async run(t) {
        await t.open();
        await t.clickStart();
        await t.type('/');
        const menu = t.page.getByRole('listbox');
        await menu.waitFor();
        const names = await menu.getByRole('option').allInnerTexts();
        const box = await menu.boundingBox();
        // The mouse waits where the menu opens next, first on the text.
        await t.press('Escape');
        await menu.waitFor({ state: 'hidden' });
        await t.press('Backspace');
        await t.page.mouse.move(box.x + 40, box.y + box.height - 40);
        await t.type('/');
        await menu.waitFor();
        await t.page.waitForTimeout(300);
        const active = menu.locator('[aria-selected="true"]');
        for (const name of names.slice(0, 12)) {
          same(await active.allInnerTexts(), [name], 'active option');
          await t.page.keyboard.press('ArrowDown');
          await t.page.waitForTimeout(300);
        }
      },
    },
    {
      id: 'inside-view',
      title: '在窗口底部打开，不超出窗口',
      async run(t) {
        await t.open({ markdown: 'line\n\n'.repeat(9) });
        await t.caretAtEnd();
        await t.press('Enter');
        await t.type('/');
        await t.page.getByRole('listbox').waitFor();
        await t.page.waitForTimeout(200);
        const box = await t.page.getByRole('listbox').boundingBox();
        const view = await t.page.evaluate(() => [innerWidth, innerHeight]);
        ok(
          box.x >= 0 &&
            box.y >= 0 &&
            box.x + box.width <= view[0] &&
            box.y + box.height <= view[1],
          `menu ${JSON.stringify(box)} in ${view}`
        );
      },
    },
  ],
};
