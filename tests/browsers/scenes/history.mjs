import { same } from '../editor-page.mjs';

export const history = {
  id: 'history',
  title: '撤销重做',
  tests: [
    {
      id: 'typing',
      title: '撤销打字，再重做',
      async run(t) {
        await t.open({ markdown: 'Start' });
        await t.caretAtEnd();
        await t.type(' more');
        await t.press(`${t.mod}+z`);
        same(await t.markdown(), 'Start', 'after undo');
        await t.press(`${t.mod}+Shift+z`);
        same(await t.markdown(), 'Start more', 'after redo');
      },
    },
    {
      id: 'ctrl-y',
      title: 'Ctrl+Y 重做',
      only: (browser) => !browser.apple,
      async run(t) {
        await t.open({ markdown: 'Start' });
        await t.caretAtEnd();
        await t.type(' more');
        await t.press('Control+z', 'Control+y');
        same(await t.markdown(), 'Start more', 'after redo');
      },
    },
    {
      id: 'steps',
      title: '格式、换块、换行逐步撤销',
      async run(t) {
        await t.open({ markdown: 'One two three' });
        await t.select('two');
        await t.press(`${t.mod}+b`);
        await t.press('End', 'Enter');
        await t.type('- item');
        same(await t.markdown(), 'One **two** three\n\n- item', 'document');
        for (
          let i = 0;
          i < 12 && (await t.markdown()) !== 'One two three';
          i += 1
        )
          await t.press(`${t.mod}+z`);
        same(await t.markdown(), 'One two three', 'after undoing everything');
        for (let i = 0; i < 12; i += 1) await t.press(`${t.mod}+Shift+z`);
        same(
          await t.markdown(),
          'One **two** three\n\n- item',
          'after redoing everything'
        );
      },
    },
    {
      id: 'buttons',
      title: '点工具栏的撤销和重做',
      async run(t) {
        await t.open({ markdown: 'Start' });
        await t.caretAtEnd();
        await t.type(' more');
        const main = t.page.getByRole('toolbar').first();
        await main.getByRole('button', { name: 'Undo' }).click();
        await t.settle();
        same(await t.markdown(), 'Start', 'after undo');
        await main.getByRole('button', { name: 'Redo' }).click();
        await t.settle();
        same(await t.markdown(), 'Start more', 'after redo');
        await t.type('!');
        same(await t.markdown(), 'Start more!', 'typing afterwards');
      },
    },
  ],
};
