import { same } from '../editor-page.mjs';

const only = (browser) => browser.touch && Boolean(browser.ime);

/** The keyboard composes a word; the late parts arrive after its first half. */
async function wordMeanwhile(t, network, [half, ...rest], word) {
  const ime = await t.ime();
  await ime.update(half);
  network.arrive();
  // The parts are there and attached, as far as they are allowed to.
  await t.page.waitForTimeout(700);
  for (const text of rest) await ime.update(text);
  await ime.commit(word);
  await t.settle();
}

export const slowPhone = {
  id: 'slow-phone',
  title: '手机上网慢：组字到一半，后来才下载的部分到了',
  tests: [
    {
      id: 'text',
      title: '拼音打到一半、自动改正之前，字都不重复',
      only,
      async run(t) {
        const network = await t.openOnSlowNetwork({ markdown: 'Text' });
        await t.click('Text', 4);
        await wordMeanwhile(t, network, ['ni', 'nihao'], '你好');
        await t.type(' ');
        const ime = await t.ime();
        await ime.update('teh');
        await ime.commit('the');
        await t.type(' end');
        same(await t.markdown(), 'Text你好 the end', 'document');
      },
    },
    {
      id: 'code',
      title: '在代码里组字时颜色到了：字不重复',
      only: (browser) => Boolean(browser.ime),
      async run(t) {
        const network = await t.openOnSlowNetwork({
          markdown: '```js\nconst a\n```',
        });
        await t.click('const a', 7);
        await wordMeanwhile(t, network, ['wo', 'word'], 'word');
        same(await t.markdown(), '```js\nconst aword\n```', 'document');
      },
    },
    {
      id: 'list-button',
      title: '列表按钮还没到就点了：键盘不收起，接着打的字不丢不重复',
      only,
      async run(t) {
        const network = await t.openOnSlowNetwork({ markdown: 'Text' });
        await t.click('Text', 4);
        await t.mainToolbarButton('Bulleted list').tap();
        await t.settle();
        same(
          await t.page.evaluate(() => document.activeElement.isContentEditable),
          true,
          'the caret is in the text'
        );
        await wordMeanwhile(t, network, ['mo', 'more'], 'more');
        await t.editor.locator('li').waitFor();
        same(await t.markdown(), '- Textmore', 'document');
      },
    },
    {
      id: 'keyboard-clipboard',
      title: '从键盘自带的剪贴板插入三行，还没到时也一行不丢',
      only,
      async run(t) {
        const network = await t.openOnSlowNetwork({ markdown: 'Start' });
        await t.click('Start', 5);
        await t.page.keyboard.insertText('\nfirst line\nsecond line');
        await t.settle();
        network.arrive();
        await t.editor.getByText('second line').waitFor();
        same(
          (await t.blocks()).filter(Boolean),
          ['Start', 'first line', 'second line'],
          'blocks'
        );
      },
    },
    {
      id: 'paste',
      title: '粘贴后马上组字：粘贴等这个词打完再放进去，顺序对',
      only,
      async run(t) {
        const network = await t.openOnSlowNetwork({ markdown: 'Text' });
        await t.click('Text', 4);
        await t.type(' ');
        await t.pasteBold('one');
        await wordMeanwhile(t, network, ['tw', 'two'], 'two');
        await t.editor.locator('strong').waitFor();
        await t.type(' three');
        same(await t.markdown(), 'Text **one**two three', 'document');
      },
    },
  ],
};
