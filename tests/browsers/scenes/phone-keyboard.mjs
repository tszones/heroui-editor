import { ok, same } from '../editor-page.mjs';

const only = (browser) => browser.touch && Boolean(browser.ime);

/** Android keyboards compose every word, also English ones, letter by letter. */
async function word(t, text) {
  const ime = await t.ime();
  for (let end = 1; end <= text.length; end += 1)
    await ime.update(text.slice(0, end));
  await t.settle();
  return ime;
}

export const phoneKeyboard = {
  id: 'phone-keyboard',
  title: '安卓键盘（打英文也组字）',
  alone: true,
  tests: [
    {
      id: 'slash',
      title: '斜杠菜单边打边筛，点一项插入',
      only,
      async run(t) {
        await t.open();
        await t.clickStart();
        await t.type('/');
        await word(t, 'quo');
        const options = t.page.getByRole('option');
        await options.first().waitFor();
        same(await options.count(), 2, 'Quote and Pull quote');
        await t.page.getByRole('option', { name: /^Quote/ }).tap();
        await t.settle();
        const ime = await word(t, 'Said');
        await ime.commit('Said');
        await t.settle();
        same(await t.markdown(), '> Said', 'document');
      },
    },
    {
      id: 'slash-pinyin',
      title: '拼音键盘把字母隔开（q u o），斜杠菜单还在',
      only,
      async run(t) {
        await t.open();
        await t.clickStart();
        await t.type('/');
        const ime = await t.ime();
        for (const letters of ['q', 'q u', 'q u o']) await ime.update(letters);
        await t.settle();
        await t.page.getByRole('option', { name: /^Quote/ }).tap();
        await t.settle();
        const next = await t.ime();
        await next.update('wo men');
        await next.commit('我们');
        await t.settle();
        same(await t.markdown(), '> 我们', 'document');
      },
    },
    {
      id: 'mention',
      title: '打 @ 加名字，点一项插入',
      only,
      async run(t) {
        await t.open({
          props: {
            mentions: [
              { id: '1', name: 'Mina' },
              { id: '2', name: 'Leo' },
            ],
          },
        });
        await t.clickStart();
        await t.type('Ask @');
        await word(t, 'Mi');
        await t.page.getByRole('option', { name: /Mina/ }).tap();
        await t.settle();
        ok(
          (await t.blocks())[0].startsWith('Ask @Mina'),
          (await t.blocks())[0]
        );
        ok(!(await t.blocks())[0].includes('MinaMi'), (await t.blocks())[0]);
      },
    },
    {
      id: 'autocorrect',
      title: '键盘自动改正拼错的词',
      only,
      async run(t) {
        await t.open({ markdown: 'Say' });
        await t.click('Say', 3);
        await t.type(' ');
        const ime = await word(t, 'teh');
        await ime.commit('the');
        await t.type(' word');
        same(await t.markdown(), 'Say the word', 'document');
      },
    },
    {
      id: 'shortcuts',
      title: '用符号起头写标题和列表',
      only,
      async run(t) {
        await t.open();
        await t.clickStart();
        await t.type('# ');
        await (await word(t, 'Plan')).commit('Plan');
        await t.press('Enter');
        await t.type('- ');
        await (await word(t, 'one')).commit('one');
        await t.press('Enter');
        await (await word(t, 'two')).commit('two');
        await t.settle();
        same(await t.markdown(), '# Plan\n\n- one\n- two', 'document');
      },
    },
    {
      id: 'bold-next-word',
      title: '点粗体后打一个词，整个词都是粗体',
      only,
      async run(t) {
        await t.open({ markdown: 'Text' });
        await t.click('Text', 4);
        await t.type(' ');
        await t.mainToolbarButton('Bold').tap();
        await t.settle();
        await (await word(t, 'strong')).commit('strong');
        await t.settle();
        same(await t.markdown(), 'Text **strong**', 'document');
      },
    },
    {
      id: 'enter-on-a-slow-phone',
      title: '手机很慢时，词还没确认就按回车，这一行不会消失',
      only,
      async run(t) {
        await t.open();
        await t.clickStart();
        // Splitting the block takes longer than Lexical waits for a key.
        await t.page.evaluate(() =>
          window.addEventListener(
            'textInput',
            ({ data }) => {
              const end = performance.now() + (data ? 150 : 0);
              while (performance.now() < end);
            },
            true
          )
        );
        const ime = await word(t, 'plan');
        await ime.commit('plan\n');
        await t.settle();
        await (await word(t, 'next')).commit('next');
        await t.settle();
        same(await t.markdown(), 'plan\n\nnext', 'document');
      },
    },
    {
      id: 'keyboard-clipboard',
      title: '从键盘自带的剪贴板插入三行，一行不丢',
      only,
      async run(t) {
        await t.open({ markdown: 'Start' });
        await t.click('Start', 5);
        await t.page.keyboard.insertText('\nfirst line\nsecond line\nlast');
        await t.settle();
        same(
          (await t.blocks()).filter(Boolean),
          ['Start', 'first line', 'second line', 'last'],
          'blocks'
        );
      },
    },
    {
      id: 'desktop-site',
      title: '平板的“桌面版网站”里，删除交给浏览器，不删两遍',
      only,
      context: {
        userAgent:
          'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      },
      async run(t) {
        await t.page.addInitScript(() =>
          Object.defineProperty(navigator, 'platform', {
            get: () => 'Linux armv81',
          })
        );
        await t.open({ markdown: 'one two three' });
        await t.click('two', 2);
        // Chrome on Android deletes by itself after this, cancelled or not.
        await t.editor.evaluate((root) =>
          root.dispatchEvent(
            new InputEvent('beforeinput', {
              inputType: 'deleteContentBackward',
              bubbles: true,
              cancelable: true,
            })
          )
        );
        await t.settle();
        same(await t.markdown(), 'one two three', 'document');
      },
    },
  ],
};
