import { ok, same } from '../editor-page.mjs';

const text = 'Make this word bold.';

/** Names of the buttons that are cut off, and how many lines they take. */
function measureBar(bar) {
  const { left, right } = bar.getBoundingClientRect();
  const shown = [...bar.querySelectorAll('button')]
    .map((button) => ({
      name: button.getAttribute('aria-label'),
      box: button.getBoundingClientRect(),
    }))
    .filter(({ box }) => box.width > 0);
  return {
    whole: shown
      .filter(({ box }) => box.left >= left && box.right <= right)
      .map(({ name }) => name),
    cut: shown.filter(({ box }) => box.right > right).map(({ name }) => name),
    lines: new Set(shown.map(({ box }) => Math.round(box.top))).size,
  };
}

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
      id: 'compact',
      title: '精简工具条在 390 宽也有标题、列表和引用，一行放得下',
      context: { viewport: { width: 390, height: 780 } },
      async run(t) {
        await t.open({ markdown: 'One', props: { toolbar: 'compact' } });
        await t.click('One', 3);
        const press = async (name) => {
          // The block menu is called "Block type: Quote" by then.
          const button = t.mainToolbarButton(new RegExp(`^${name}$`));
          if (t.touch) await button.tap();
          else await button.click();
          await t.settle();
        };
        await t.choose(t.mainToolbarButton(/^Block type/), 'Heading 2');
        same(await t.markdown(), '## One', 'heading');
        await press('Quote');
        same(await t.markdown(), '> One', 'quote');
        await press('Quote');
        same(await t.markdown(), 'One', 'quote pressed again');
        await press('Bulleted list');
        same(await t.markdown(), '- One', 'bulleted list');
        await press('Numbered list');
        same(await t.markdown(), '1. One', 'numbered list');

        const bar = await t.page.getByRole('toolbar').first();
        const { whole, cut, lines } = await bar.evaluate(measureBar);
        const wanted = 'Bold Italic Bulleted_list Numbered_list Quote Link';
        const missing = [
          ...wanted.split(' ').map((name) => name.replace('_', ' ')),
          ...(t.touch ? [] : ['More tools']),
        ].filter((name) => !whole.includes(name));
        same(missing.join(), '', `not on screen, there are ${whole}`);
        same(lines, 1, 'lines');
        // A finger swipes to the rest; a mouse finds it in the menu.
        if (!t.touch) same(cut.join(), '', 'cut off');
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
