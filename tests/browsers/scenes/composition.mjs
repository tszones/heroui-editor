import { ok, same } from '../editor-page.mjs';

/** Type pinyin and pick the word, the way a Chinese input method does. */
async function write(ime, pinyin, word, code = 'Space') {
  for (let end = 1; end <= pinyin.length; end += 1)
    await ime.update(pinyin.slice(0, end));
  await ime.commit(word, code);
}

export const composition = {
  id: 'composition',
  title: '中文输入法组字',
  alone: true,
  tests: [
    {
      id: 'empty',
      title: '在空文档里组字',
      async run(t) {
        await t.open();
        await t.clickStart();
        const ime = await t.ime();
        await ime.update('ni');
        await t.settle();
        ok(
          !(await t.page.getByText('Write something').isVisible()),
          'the placeholder still shows behind the pinyin'
        );
        await ime.commit('你好');
        await write(ime, 'shijie', '世界');
        await t.settle();
        same(await t.markdown(), '你好世界', 'document');
      },
    },
    {
      id: 'middle',
      title: '在一段中间组字',
      async run(t) {
        await t.open({ markdown: '前面后面' });
        await t.click('前面后面', 2);
        const ime = await t.ime();
        await write(ime, 'zhongjian', '中间');
        await write(ime, 'hai', '还');
        await t.settle();
        same(await t.markdown(), '前面中间还后面', 'document');
      },
    },
    {
      id: 'replace',
      title: '选中文字后组字，直接替换',
      async run(t) {
        await t.open({ markdown: 'keep this word' });
        await t.select('this');
        const ime = await t.ime();
        await write(ime, 'zhe', '这');
        await t.settle();
        same(await t.markdown(), 'keep 这 word', 'document');
      },
    },
    {
      id: 'replace-blocks',
      title: '跨段选中后组字，直接替换',
      async run(t) {
        await t.open({ markdown: 'first one\n\nsecond two' });
        await t.drag(['first one', 6], ['second two', 7]);
        const ime = await t.ime();
        await write(ime, 'he', '和');
        await t.settle();
        same(await t.markdown(), 'first 和two', 'document');
      },
    },
    {
      id: 'cancel',
      title: '组字中按 Esc 取消，原文不变',
      async run(t) {
        await t.open({ markdown: 'before after' });
        await t.click('before after', 7);
        const ime = await t.ime();
        await ime.update('ni');
        await ime.cancel();
        await t.settle();
        same(await t.markdown(), 'before after', 'document');
        await t.type('x');
        same(await t.markdown(), 'before xafter', 'typing afterwards');
      },
    },
    {
      id: 'bold-edge',
      title: '紧挨着粗体组字',
      async run(t) {
        await t.open({ markdown: 'a **bold** z' });
        await t.click('bold', 4);
        const ime = await t.ime();
        await write(ime, 'zi', '字');
        await t.settle();
        const text = (await t.blocks())[0];
        same(text, 'a bold字 z', 'text');
      },
    },
    {
      id: 'code-fence',
      title: '选词空格只上屏三个间隔号，再按空格才创建代码块',
      async run(t) {
        await t.open();
        await t.caretAtEnd();
        const ime = await t.ime();
        await ime.update('···');
        await ime.cancel();
        await t.settle();
        same(await t.markdown(), '', 'cancelled');
        await write(ime, 'dian', '···');
        await t.settle();
        same(await t.markdown(), '···', 'committed');
        await t.press(' ');
        await write(ime, 'zi', '字');
        await t.settle();
        same(await t.markdown(), '```\n字\n```', 'code');
      },
    },
    {
      id: 'heading-shortcut',
      title: '打「# 」后马上组字',
      async run(t) {
        await t.open();
        await t.clickStart();
        await t.type('# ');
        const ime = await t.ime();
        await write(ime, 'biaoti', '标题');
        await t.press('Enter');
        await write(ime, 'zhengwen', '正文');
        await t.settle();
        same(await t.markdown(), '# 标题\n\n正文', 'document');
      },
    },
    {
      id: 'list',
      title: '在列表里组字和换行',
      async run(t) {
        await t.open({ markdown: '- 一' });
        await t.caretAtEnd();
        const ime = await t.ime();
        await write(ime, 'dian', '点');
        await t.press('Enter');
        await write(ime, 'er', '二');
        await t.settle();
        same(await t.markdown(), '- 一点\n- 二', 'document');
      },
    },
    {
      id: 'code',
      title: '在代码块里组字',
      async run(t) {
        await t.open({ markdown: '```js\n// note\n```' });
        await t.click('// note', 7);
        const ime = await t.ime();
        await write(ime, 'zhushi', '注释');
        await t.settle();
        same(await t.markdown(), '```js\n// note注释\n```', 'document');
      },
    },
    {
      id: 'enter',
      title: '按回车上屏拼音，不会多出一段',
      async run(t) {
        await t.open({ markdown: '开始' });
        await t.caretAtEnd();
        const ime = await t.ime();
        await ime.update('ok');
        await ime.commit('ok', 'Enter');
        await t.settle();
        same(await t.markdown(), '开始ok', 'document');
      },
    },
    {
      id: 'slash',
      title: '斜杠菜单打开时组字，回车只上屏不选中',
      async run(t) {
        await t.open();
        await t.clickStart();
        await t.type('/');
        const menu = t.page.getByRole('listbox');
        await menu.waitFor();
        const ime = await t.ime();
        await ime.update('biao');
        await ime.commit('表', 'Enter');
        await t.settle();
        same(await t.markdown(), '/表', 'document');
      },
    },
    {
      id: 'toolbar-closed',
      title: '组字时选中工具条不弹出来',
      async run(t) {
        await t.open({ markdown: 'select me please' });
        await t.select('me');
        await t.toolbar.waitFor();
        const ime = await t.ime();
        await ime.update('wo');
        await t.page.waitForTimeout(250);
        ok(!(await t.toolbar.isVisible()), 'the toolbar covers the pinyin');
        await ime.commit('我');
      },
    },
    {
      id: 'comment-field',
      title: '评论框里按回车上屏，不会直接发出',
      async run(t) {
        await t.open({
          markdown: 'comment on this',
          props: { comments: true },
          panel: 'comments',
        });
        await t.select('this');
        await t.toolbar.getByRole('button', { name: 'Comment' }).click();
        const field = t.page.getByRole('textbox', { name: 'Write a comment' });
        await field.waitFor();
        const ime = await t.ime();
        await ime.update('hao');
        await ime.commit('好', 'Enter');
        await t.settle();
        same(await field.inputValue(), '好', 'field');
      },
    },
    {
      id: 'undo',
      title: '撤销组字输入',
      async run(t) {
        await t.open({ markdown: '原文' });
        await t.caretAtEnd();
        await t.page.waitForTimeout(400);
        const ime = await t.ime();
        await write(ime, 'duoyu', '多余');
        await t.settle();
        await t.press(`${t.mod}+z`);
        same(await t.markdown(), '原文', 'document');
      },
    },
    {
      id: 'undo-sentences',
      title: '连着组字写两句，一次退一句，不是一个词一退',
      async run(t) {
        await t.open();
        await t.clickStart();
        const ime = await t.ime();
        const sentence = [
          ['jintian', '今天'],
          ['xiawu', '下午'],
          ['kaihui', '开会'],
        ];
        for (const [pinyin, word] of sentence) await write(ime, pinyin, word);
        await write(ime, '。', '。');
        for (const [pinyin, word] of sentence) await write(ime, pinyin, word);
        await t.settle();
        same(await t.markdown(), '今天下午开会。今天下午开会', 'document');
        await t.press(`${t.mod}+z`);
        same(await t.markdown(), '今天下午开会。', 'after one undo');
        await t.press(`${t.mod}+z`);
        same(await t.markdown(), '', 'after two');
        await t.press(`${t.mod}+Shift+z`, `${t.mod}+Shift+z`);
        same(await t.markdown(), '今天下午开会。今天下午开会', 'after redo');
      },
    },
  ],
};
