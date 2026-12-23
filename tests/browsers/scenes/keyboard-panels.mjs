import { ok, same } from '../editor-page.mjs';
import { focused, walk } from '../screen-reader.mjs';
import { only, skip, start, text } from './keyboard-start.mjs';

/** The link field, the menu of a table and the width of a column. */
export const panelChecks = [
  {
    id: 'link-field',
    title: '链接框里 Tab 来回走，任何一个按钮上按 Esc 都回正文',
    only,
    skip,
    async run(t) {
      await start(t, 'See the site');
      await t.caretAtEnd();
      await t.press('Control+Shift+ArrowLeft', `${t.mod}+k`);
      const field = 'textbox Link URL';
      await t.page.getByRole('textbox', { name: 'Link URL' }).waitFor();
      await t.type('heroui.com');
      const stops = await walk(t, 'Tab', 'Tab', 'Tab', 'Tab');
      ok(stops.includes(field), `Tab left the field: ${stops}`);
      await t.page.getByRole('textbox', { name: 'Link URL' }).focus();
      await walk(t, 'Shift+Tab');
      ok((await focused(t)).startsWith('button'), await focused(t));
      same(await walk(t, 'Escape'), [text], 'Escape on a button');
      same(await t.markdown(), 'See the site', 'document');
    },
  },
  {
    id: 'table-menu-search',
    title: '表格菜单里边打字边找，回车就做',
    only,
    async run(t) {
      await start(t, '| a | b |\n| --- | --- |\n| c | d |');
      await t.click('c', 1);
      await t.press(`${t.mod}+/`);
      const field = t.page.getByRole('searchbox', { name: 'Search actions' });
      await field.waitFor();
      await t.type('ins');
      const shown = await t.page.getByRole('menuitem').allInnerTexts();
      same(
        shown,
        ['Insert row above', 'Insert row below'].concat(
          'Insert column left',
          'Insert column right'
        ),
        'results'
      );
      await t.press('ArrowDown', 'Enter');
      same(await focused(t), text, 'after Enter');
      same(
        await t.markdown(),
        '| a | b |\n| --- | --- |\n| c | d |\n|  |  |',
        'document'
      );
    },
  },
  {
    id: 'column-width',
    title: '从菜单进去，用方向键改列宽，回车留下、Esc 放弃',
    only,
    async run(t) {
      await start(t, '| a | b |\n| --- | --- |\n| c | d |');
      await t.click('c', 1);
      const width = () =>
        t.page.evaluate(
          () => document.querySelector('[data-lexical-editor] th').offsetWidth
        );
      const before = await width();
      for (const [end, moved] of [
        ['Escape', 0],
        ['Enter', -16],
      ]) {
        await t.press(`${t.mod}+/`);
        await t.page.getByRole('searchbox').waitFor();
        await t.type('arrow keys');
        await t.press('Enter');
        const edge = t.page.getByRole('separator', { name: /column 1/i });
        await edge.waitFor();
        await t.press('ArrowLeft', 'ArrowLeft');
        await t.settle();
        same(await width(), before - 16, 'while the keys change it');
        const now = await edge.getAttribute('aria-valuetext');
        same(now, `${before - 16} pixels`, 'what is read');
        await t.press(end);
        same(await focused(t), text, `after ${end}`);
        same((await width()) - before, moved, `width after ${end}`);
      }
    },
  },
];
