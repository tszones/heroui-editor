import { ok, same } from '../editor-page.mjs';

const text = 'Make this word bold.';

export const toolbar = {
  id: 'toolbar',
  title: '工具条',
  tests: [
    {
      id: 'bold',
      title: '点粗体，选区还在，再点一次取消',
      async run(t) {
        await t.open({ markdown: text });
        await t.select('word');
        const bold = t.toolbar.getByRole('button', { name: 'Bold' });
        await bold.click();
        await t.settle();
        same(await t.markdown(), 'Make this **word** bold.', 'document');
        same(await t.selectedText(), 'word', 'selection');
        await bold.click();
        await t.settle();
        same(await t.markdown(), text, 'document after the second click');
      },
    },
    {
      id: 'shortcuts',
      title: '快捷键加粗、斜体、下划线',
      async run(t) {
        await t.open({ markdown: text });
        await t.select('this');
        await t.press(`${t.mod}+b`);
        await t.select('word');
        await t.press(`${t.mod}+i`);
        same(await t.markdown(), 'Make **this** *word* bold.', 'document');
        await t.select('bold');
        await t.press(`${t.mod}+u`);
        ok(
          await t.editor.evaluate((root) =>
            [...root.querySelectorAll('span')].some(
              (span) =>
                span.textContent === 'bold' &&
                getComputedStyle(span).textDecorationLine.includes('underline')
            )
          ),
          'the word is not underlined'
        );
      },
    },
    {
      id: 'keyboard',
      title: '用 Alt+F10 进入工具条，方向键选、回车按',
      async run(t) {
        await t.open({ markdown: text });
        await t.select('word');
        await t.toolbar.waitFor();
        await t.press('Alt+F10');
        const inside = () =>
          t.toolbar.evaluate((bar) => bar.contains(document.activeElement));
        ok(await inside(), 'focus did not move to the toolbar');
        const bold = t.toolbar.getByRole('button', { name: 'Bold' });
        for (let i = 0; i < 12; i += 1) {
          if (await bold.evaluate((b) => b === document.activeElement)) break;
          await t.press('ArrowRight');
        }
        await t.press('Enter');
        same(await t.markdown(), 'Make this **word** bold.', 'document');
        await t.press('Escape');
        await t.press('ArrowRight');
        await t.type('s');
        same(
          await t.markdown(),
          'Make this **words** bold.',
          'typing after Escape'
        );
      },
    },
    {
      id: 'escape',
      title: '按 Esc 关掉工具条，选区不变',
      async run(t) {
        await t.open({ markdown: text });
        await t.select('word');
        await t.toolbar.waitFor();
        await t.press('Escape');
        await t.toolbar.waitFor({ state: 'hidden' });
        same(await t.selectedText(), 'word', 'selection');
      },
    },
    {
      id: 'click-away',
      title: '点别处，工具条消失',
      async run(t) {
        await t.open({ markdown: `${text}\n\nAnother line.` });
        await t.select('word');
        await t.toolbar.waitFor();
        await t.click('Another line', 7);
        await t.toolbar.waitFor({ state: 'hidden' });
      },
    },
    {
      id: 'block-type',
      title: '从顶部工具栏换成标题，接着打字',
      async run(t) {
        await t.open({ markdown: 'Title' });
        await t.click('Title', 5);
        await t.choose(t.mainToolbarButton(/^Block type/), 'Heading 2');
        await t.type('!');
        same(await t.markdown(), '## Title!', 'document');
      },
    },
    {
      id: 'color',
      title: '改文字颜色',
      async run(t) {
        await t.open({ markdown: text });
        await t.select('word');
        const more = t.mainToolbarButton('More tools');
        // A phone scrolls the toolbar; elsewhere what does not fit moves here.
        const tools = (await more.isVisible())
          ? t.page.getByRole('dialog', { name: 'More tools' })
          : t.page.getByRole('toolbar').first();
        if (await more.isVisible()) await more.click();
        const color = tools.getByRole('button', { name: /text color/i });
        await t.choose(color.first(), 'Red');
        const colors = await t.editor.evaluate((root) =>
          [...root.querySelectorAll('span')].map((span) => [
            span.textContent,
            getComputedStyle(span).color,
          ])
        );
        const word = colors.find(([label]) => label === 'word');
        const rest = colors.find(([label]) => label.startsWith('Make'));
        ok(
          word && rest && word[1] !== rest[1],
          `colors are ${JSON.stringify(colors)}`
        );
      },
    },
  ],
};
