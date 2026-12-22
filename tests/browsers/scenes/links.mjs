import { ok, same } from '../editor-page.mjs';

const link = '[page](https://example.com/a)';

export const links = {
  id: 'links',
  title: '链接',
  tests: [
    {
      id: 'toolbar',
      title: '选中文字，从工具条加链接',
      async run(t) {
        await t.open({ markdown: 'Read this page now' });
        await t.select('page');
        await t.toolbar.getByRole('button', { name: 'Link' }).click();
        const field = t.page.getByRole('textbox', { name: 'Link URL' });
        await field.waitFor();
        await t.type('https://example.com/a');
        await t.press('Enter');
        same(await t.markdown(), `Read this ${link} now`, 'document');
        ok(
          await t.editor.evaluate((e) => e === document.activeElement),
          'the editor lost focus'
        );
        same(await t.selectedText(), 'page', 'selection');
      },
    },
    {
      id: 'remove',
      title: '去掉链接',
      async run(t) {
        await t.open({ markdown: `Read this ${link} now` });
        await t.select('page');
        await t.toolbar.getByRole('button', { name: 'Link' }).click();
        await t.page
          .getByRole('button', { name: /^Remove/ })
          .last()
          .click();
        await t.settle();
        same(await t.markdown(), 'Read this page now', 'document');
      },
    },
    {
      id: 'auto',
      title: '打网址加空格，自动变链接',
      async run(t) {
        await t.open();
        await t.clickStart();
        await t.type('See https://example.com/a now');
        const href = await t.editor.locator('a').getAttribute('href');
        same(href, 'https://example.com/a', 'link');
        same(await t.blocks(), ['See https://example.com/a now'], 'text');
      },
    },
    {
      id: 'paste',
      title: '选中文字后粘贴网址，变成链接',
      clipboard: true,
      alone: true,
      async run(t) {
        await t.open({ markdown: 'Read this page now' });
        await t.plainText('https://example.com/a');
        await t.copyFrom('#plain');
        await t.select('page');
        await t.paste();
        same(await t.markdown(), `Read this ${link} now`, 'document');
      },
    },
    {
      id: 'typing-after',
      title: '在链接末尾接着打字',
      async run(t) {
        await t.open({ markdown: link });
        await t.caretAtEnd();
        await t.type(' more');
        same(await t.markdown(), `${link} more`, 'document');
      },
    },
  ],
};
