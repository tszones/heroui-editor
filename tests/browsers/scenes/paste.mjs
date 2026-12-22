import { same } from '../editor-page.mjs';

/** Every table as rows of texts. `2x1:text` covers two columns and one row. */
const tables = (t) =>
  t.editor.evaluate((root) =>
    [...root.querySelectorAll('table')].map((table) =>
      [...table.rows].map((row) =>
        [...row.cells].map(({ colSpan, rowSpan, innerText }) =>
          colSpan * rowSpan > 1
            ? `${colSpan}x${rowSpan}:${innerText.trim()}`
            : innerText.trim()
        )
      )
    )
  );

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
      id: 'early',
      title: '写作部分下载完之前粘贴，等它到了再转换',
      async run(t) {
        const arrive = await t.openEarly();
        await t.page.locator('#plain').fill('## Plan\n\nSome **bold** words');
        await t.copyFrom('#plain');
        await t.clickStart();
        await t.paste();
        arrive();
        await t.editor.locator('h2').waitFor();
        same(await t.markdown(), '## Plan\n\nSome **bold** words', 'document');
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
    {
      id: 'cells',
      title: '带合并的表格粘贴到格子里：覆盖，加行加列，再复制出去不变',
      async run(t) {
        await t.open({
          markdown: '| A | B |\n| --- | --- |\n| c | d |\n\nEnd',
          source:
            '<table><tr><td rowspan="2">Q1</td><td>1</td><td>2</td></tr><tr><td colspan="2">all</td></tr></table>',
        });
        await t.copyFrom('#source');
        await t.click('d', 0);
        await t.paste();
        const area = [['1x2:Q1', '1', '2'], ['2x1:all']];
        same(
          await tables(t),
          [
            [
              ['A', 'B', '', ''],
              ['c', ...area[0]],
              ['', ...area[1]],
            ],
          ],
          'after the paste'
        );
        // The pasted cells are selected, so they can go on at once.
        await t.press('Control+c');
        await t.click('End', 3);
        await t.press('Enter');
        await t.paste();
        same((await tables(t))[1], area, 'the copy of the cells');
        await t.press(`${t.mod}+z`, `${t.mod}+z`);
        same((await tables(t)).length, 1, 'tables after undo');
      },
    },
  ],
};
