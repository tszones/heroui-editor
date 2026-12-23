import { same } from '../editor-page.mjs';

/** Two seconds without a key start another step, and a busy machine can wait that long. */
async function until(t, expected, label, step) {
  for (let i = 0; i < 5 && (await t.markdown()) !== expected; i += 1) {
    await step();
    await t.settle();
  }
  same(await t.markdown(), expected, label);
}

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
        await until(t, 'Start', 'after undo', () => t.press(`${t.mod}+z`));
        await until(t, 'Start more', 'after redo', () =>
          t.press(`${t.mod}+Shift+z`)
        );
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
        await until(t, 'Start', 'after undo', () => t.press('Control+z'));
        await until(t, 'Start more', 'after redo', () => t.press('Control+y'));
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
      id: 'sentences',
      title: '连着打两句，一次退一句，换行单独一步',
      async run(t) {
        await t.open();
        await t.clickStart();
        await t.type('We met at noon and had lunch. Then we went home');
        await t.press('Enter');
        await t.type('Next');
        const steps = [];
        for (let i = 0; i < 12 && (await t.markdown()); i += 1) {
          await t.press(`${t.mod}+z`);
          steps.push(await t.markdown());
        }
        same(
          steps,
          [
            'We met at noon and had lunch. Then we went home\n',
            'We met at noon and had lunch. Then we went home',
            'We met at noon and had lunch. ',
            '',
          ],
          'one step after another'
        );
        for (let i = 0; i < steps.length; i += 1)
          await t.press(`${t.mod}+Shift+z`);
        same(
          await t.markdown(),
          'We met at noon and had lunch. Then we went home\n\nNext',
          'after redoing everything'
        );
      },
    },
    {
      id: 'typo',
      title: '打错退格再接着打，还是同一步',
      async run(t) {
        await t.open({ markdown: 'Start' });
        await t.caretAtEnd();
        await t.type(' with a wrnog');
        await t.press('Backspace', 'Backspace', 'Backspace', 'Backspace');
        await t.type('rong word');
        same(await t.markdown(), 'Start with a wrong word', 'document');
        await t.press(`${t.mod}+z`);
        same(await t.markdown(), 'Start', 'after one undo');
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
        await until(t, 'Start', 'after undo', () =>
          main.getByRole('button', { name: 'Undo' }).click()
        );
        await until(t, 'Start more', 'after redo', () =>
          main.getByRole('button', { name: 'Redo' }).click()
        );
        await t.type('!');
        same(await t.markdown(), 'Start more!', 'typing afterwards');
      },
    },
  ],
};
