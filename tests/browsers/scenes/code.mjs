import { ok, same } from '../editor-page.mjs';

export const code = {
  id: 'code',
  title: '代码块',
  tests: [
    {
      id: 'typing',
      title: '打 ``` 新建，换行、缩进',
      async run(t) {
        await t.open();
        await t.clickStart();
        await t.type('```js ');
        await t.type('if (a) {');
        await t.press('Enter', 'Tab');
        await t.type('b();');
        await t.press('Enter', 'Shift+Tab');
        await t.type('}');
        const text = (await t.markdown()).replace(/\t/g, '  ');
        same(text, '```js\nif (a) {\n  b();\n}\n```', 'document');
      },
    },
    {
      id: 'new-at-the-edge',
      title: '写到最下面时新建代码块，光标看得见',
      async run(t) {
        const lines = Array.from({ length: 60 }, (_, i) => `Line ${i + 1}`);
        await t.open({ markdown: lines.join('\n\n') });
        await t.click('Line 60');
        await t.press('End', 'Enter');
        await t.type('```js ');
        await t.page.waitForTimeout(400);
        const hidden = await t.page.evaluate(() => {
          const line = document.querySelector('[data-lexical-editor] code br');
          const box = line.closest('[data-editor-scroll]');
          const edge = Math.min(
            box.getBoundingClientRect().bottom,
            innerHeight
          );
          return line.getBoundingClientRect().bottom - edge;
        });
        ok(hidden <= 0, `caret ${hidden}px below the edge`);
      },
    },
    {
      id: 'phone-capitals',
      title: '光标在代码里时，手机键盘不自动大写；离开后恢复',
      async run(t) {
        await t.open({ markdown: 'Text\n\n```js\nconst a = 1;\n```' });
        const capitals = () => t.editor.getAttribute('autocapitalize');
        await t.click('const', 5);
        same(await capitals(), 'none', 'in code');
        await t.click('Text', 4);
        same(await capitals(), null, 'in text');
      },
    },
    {
      id: 'edit-middle',
      title: '在高亮过的代码中间改字，光标不跳',
      async run(t) {
        await t.open({
          markdown: '```js\nconst total = 1;\nreturn total;\n```',
        });
        await t.click('return', 0);
        await t.press('End', 'ArrowLeft');
        await t.type(' + 2');
        same(
          await t.markdown(),
          '```js\nconst total = 1;\nreturn total + 2;\n```',
          'document'
        );
      },
    },
    {
      id: 'language',
      title: '换语言',
      async run(t) {
        await t.open({ markdown: '```js\nlet a = 1;\n```' });
        const button = t.page
          .getByRole('button', { name: /^Code language/ })
          .last();
        await t.choose(button, 'Python');
        same(await t.markdown(), '```python\nlet a = 1;\n```', 'document');
      },
    },
    {
      id: 'copy',
      title: '点复制按钮，粘贴出原样代码',
      clipboard: true,
      alone: true,
      async run(t) {
        await t.open({ markdown: '```js\nlet a = 1;\n\nlet b;\n```' });
        await t.page.getByRole('button', { name: 'Copy code' }).click();
        await t.page.getByRole('button', { name: 'Copied' }).waitFor();
        await t.page.locator('#plain').focus();
        await t.paste();
        same(
          await t.page.locator('#plain').inputValue(),
          'let a = 1;\n\nlet b;',
          'plain text'
        );
      },
    },
    {
      id: 'select-copy',
      title: '选中几行代码复制，不多不少',
      clipboard: true,
      alone: true,
      async run(t) {
        await t.open({
          markdown: '```js\nlet a = 1;\nlet b = 2;\nlet c = 3;\n```',
        });
        await t.click('let', 0);
        await t.press('Home', 'Shift+ArrowDown', 'Shift+End', 'Control+c');
        await t.page.locator('#plain').focus();
        await t.paste();
        same(
          await t.page.locator('#plain').inputValue(),
          'let a = 1;\nlet b = 2;',
          'plain text'
        );
      },
    },
    {
      id: 'leave',
      title: '代码块在最后时也能走出去',
      async run(t) {
        await t.open({ markdown: 'Before\n\n```js\nlet a;\n```' });
        await t.click('let', 0);
        await t.press('End', 'Enter', 'Enter', 'Enter');
        await t.press('ArrowDown');
        await t.type('Outside');
        const blocks = await t.blocks();
        ok(
          blocks.at(-1).trim() === 'Outside',
          `last block is ${JSON.stringify(blocks.at(-1))}`
        );
      },
    },
  ],
};
