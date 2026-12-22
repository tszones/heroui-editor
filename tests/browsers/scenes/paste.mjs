import { same } from '../editor-page.mjs';

export const paste = {
  id: 'paste',
  title: '粘贴',
  alone: true,
  clipboard: true,
  tests: [
    {
      id: 'inside',
      title: '编辑器内跨段复制粘贴，格式保留',
      async run(t) {
        await t.open({ markdown: '## Title\n\nSome **bold** words\n\nEnd' });
        await t.click('Title', 0);
        await t.press('Home', 'Shift+End', 'Shift+ArrowDown', 'Shift+End');
        await t.press('Control+c');
        await t.caretAtEnd();
        await t.press('Enter');
        await t.paste();
        same(
          await t.markdown(),
          '## Title\n\nSome **bold** words\n\nEnd\n\n## Title\n\nSome **bold** words',
          'document'
        );
      },
    },
    {
      id: 'cut',
      title: '剪切再粘贴',
      async run(t) {
        await t.open({ markdown: 'one two three' });
        await t.select('two ');
        await t.press('Control+x');
        same(await t.markdown(), 'one three', 'after cut');
        await t.caretAtEnd();
        await t.type(' ');
        await t.paste();
        same((await t.markdown()).trim(), 'one three two', 'after paste');
      },
    },
    {
      id: 'web-page',
      title: '从网页复制带格式的内容',
      async run(t) {
        await t.open({
          source:
            '<h2>Plan</h2><p>Read <b>this</b> <a href="https://example.com/a">page</a>.</p><ul><li>one</li><li>two</li></ul>',
        });
        await t.copyFrom('#source');
        await t.clickStart();
        await t.paste();
        same(
          await t.markdown(),
          '## Plan\n\nRead **this** [page](https://example.com/a).\n\n- one\n- two',
          'document'
        );
      },
    },
    {
      id: 'plain',
      title: '粘贴多行纯文本',
      async run(t) {
        await t.open();
        await t.plainText('first\n\nsecond');
        await t.copyFrom('#plain');
        await t.clickStart();
        await t.paste();
        same((await t.blocks()).filter(Boolean), ['first', 'second'], 'blocks');
      },
    },
    {
      id: 'markdown',
      title: '粘贴 Markdown',
      async run(t) {
        await t.open();
        await t.plainText('# Title\n\n- one\n- two\n\n**bold**');
        await t.copyFrom('#plain');
        await t.clickStart();
        await t.paste();
        same(
          await t.markdown(),
          '# Title\n\n- one\n- two\n\n**bold**',
          'document'
        );
      },
    },
    {
      id: 'copy-out',
      title: '从编辑器复制多个块到普通输入框，得到 Markdown',
      async run(t) {
        await t.open({ markdown: '## Title\n\nSome **bold** words' });
        await t.click('Title', 1);
        await t.press(`${t.mod}+a`, 'Control+c');
        await t.page.locator('#plain').focus();
        await t.paste();
        same(
          await t.page.locator('#plain').inputValue(),
          '## Title\n\nSome **bold** words',
          'plain text'
        );
      },
    },
    {
      id: 'replace',
      title: '粘贴替换选中的字',
      async run(t) {
        await t.open({ markdown: 'keep this word' });
        await t.plainText('that');
        await t.copyFrom('#plain');
        await t.select('this');
        await t.paste();
        same(await t.markdown(), 'keep that word', 'document');
      },
    },
  ],
};
