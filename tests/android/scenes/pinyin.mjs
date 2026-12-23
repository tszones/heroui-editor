import { ok, same, wait } from '../editor-phone.mjs';

const story =
  'jintian zaoshang women yiqi qu gongyuan sanbu kandao henduo ren zai paobu houlai xiayu le women jiu qu kafeiting zuo le yihuir pengyou shuo ta xiang xie yipian wenzhang jieshao zhege chengshi de lishi he meishi'.split(
    ' '
  );

async function agrees(t, expected) {
  same(await t.screenText(), expected, 'on the screen');
  same((await t.markdown()).split('\n\n'), expected, 'in the document');
}

/** The same keys in the editor and in a plain text box, which is the judge. */
async function likePlain(t, press) {
  await t.open();
  await t.tapStart();
  await press();
  await t.typed(3000);
  const written = await t.screenText();
  same((await t.markdown()).split('\n\n'), written, 'screen and document');
  await t.tapElement('#plain');
  await t.keyboardUp();
  await press();
  await t.typed(3000);
  const plain = await t.page(() => document.querySelector('#plain').value);
  same(written.join('\n'), plain, 'compared with a plain text box');
  return plain;
}

const menuIs = (t, open) =>
  t.phone.until(
    (open) => Boolean(document.querySelector('[role="listbox"]')) === open,
    open
  );

const options = (t) =>
  t.page(() =>
    [...document.querySelectorAll('[role="option"]')].map((option) =>
      option.innerText.replace(/\s+/g, ' ')
    )
  );

export const pinyin = {
  id: 'pinyin',
  title: '中文拼音键盘',
  keyboard: 'chinese',
  tests: [
    {
      id: 'words',
      title: '连续打一段中文，和普通文本框逐字一致',
      async run(t) {
        const text = await likePlain(t, () => t.keyboard.pinyin(story));
        ok(text.length >= 60, `only ${text.length} characters: ${text}`);
      },
    },
    {
      id: 'middle',
      title: '点到句子中间打中文，前后的字都在',
      async run(t) {
        await t.open({ markdown: '今天去公园。\n\n明天休息。' });
        await t.tapText('去公园', 0);
        await t.keyboard.pinyin(['women']);
        await t.typed();
        await agrees(t, ['今天我们去公园。', '明天休息。']);
      },
    },
    {
      id: 'candidate',
      title: '点候选字上屏，接着打下一个词',
      async run(t) {
        await t.open({ markdown: '今天' });
        await t.tapText('今天', 2);
        await t.type('women');
        await wait(500);
        const [x, y] = t.keyboard.at(0.6, 0);
        await t.phone.tap(x, y - Math.round(54 * t.keyboard.unit));
        await wait(400);
        await t.keyboard.pinyin(['xiuxi']);
        await t.typed();
        await agrees(t, ['今天我们休息']);
      },
    },
    {
      id: 'fix-spelling',
      title: '拼音打错，退格改掉再上屏',
      async run(t) {
        await t.open({ markdown: '今天' });
        await t.tapText('今天', 2);
        await t.type('womemm');
        await t.key('backspace', 2);
        await t.type('n ');
        await t.typed();
        await agrees(t, ['今天我们']);
      },
    },
    {
      id: 'enter',
      title: '拼音没选字就按回车，和普通文本框一样',
      async run(t) {
        await likePlain(t, async () => {
          await t.keyboard.pinyin(['women']);
          await t.type('xiuxi');
          await t.key('enter');
          await t.keyboard.pinyin(['jintian']);
          await t.key('enter');
          await t.keyboard.pinyin(['gongyuan']);
        });
      },
    },
    {
      id: 'backspace',
      title: '连按退格，按几下删几个字',
      async run(t) {
        await t.open({ markdown: '今天我们去公园散步' });
        await t.tapText('公园散步', 2);
        await t.key('backspace', 3);
        await t.typed();
        await agrees(t, ['今天我们散步']);
      },
    },
    {
      id: 'replace',
      title: '长按选中一个词，直接打中文替换',
      async run(t) {
        await t.open({ markdown: '今天去公园散步' });
        await t.longPress('公园散步', 1);
        const word = await t.selected();
        ok(word.length > 0, 'nothing is selected');
        await t.keyboard.pinyin(['women']);
        await t.typed();
        await agrees(t, ['今天去公园散步'.replace(word, '我们')]);
      },
    },
    {
      id: 'undo',
      title: '打完中文点撤销和重做，接着能打',
      async run(t) {
        await t.open({ markdown: '今天' });
        await t.tapText('今天', 2);
        await t.keyboard.pinyin(['women']);
        await wait(1200);
        await t.pressUntilDone('Undo');
        await agrees(t, ['今天']);
        await t.pressUntilDone('Redo');
        await agrees(t, ['今天我们']);
        await t.keyboard.pinyin(['xiuxi']);
        await t.typed();
        await agrees(t, ['今天我们休息']);
      },
    },
    {
      id: 'slash',
      title: '中文键盘下打斜杠选块，查找的字母不留在正文里',
      async run(t) {
        await t.open({ markdown: '今天' });
        await t.tapText('今天', 2);
        await t.key('enter');
        await t.type('/');
        await t.phone.until(() =>
          Boolean(document.querySelector('[role="listbox"]'))
        );
        await t.type('quo');
        await wait(600);
        await t.tapElement('[role="option"]');
        await t.phone.until(() => !document.querySelector('[role="listbox"]'));
        await t.still();
        await t.keyboard.pinyin(['women']);
        await t.typed();
        same(await t.markdown(), '今天\n\n> 我们', 'document');
      },
    },
    {
      id: 'comma-key',
      title: '「、」在行首打开菜单，用拼音找块，选了不留；句子里不弹',
      async run(t) {
        await t.open({ language: 'zh-CN', markdown: '今天' });
        await t.tapText('今天', 2);
        await t.key('enter');
        await t.type('、');
        await menuIs(t, true);
        await t.keyboard.pinyin(['biaoti']);
        await t.typed();
        const found = await options(t);
        ok(found[0]?.startsWith('标题 1'), `the menu offers ${found}`);
        await t.tapElement('[role="option"]');
        await menuIs(t, false);
        await t.still();
        await t.keyboard.pinyin(['pingguo']);
        await t.type('、');
        ok(!(await options(t)).length, 'a menu opened inside a sentence');
        await t.keyboard.pinyin(['li']);
        await t.typed();
        ok(!(await options(t)).length, 'a menu opened inside a sentence');
        const text = await t.markdown();
        ok(/^今天\n\n# 苹果、\p{Script=Han}$/u.test(text), `document: ${text}`);
      },
    },
    {
      id: 'comma-stays',
      title: '打「、」以后接着写字，「、」留在正文里',
      async run(t) {
        await t.open({ language: 'zh-CN' });
        await t.tapStart();
        await t.type('、');
        await menuIs(t, true);
        await t.keyboard.pinyin(['women']);
        await t.typed();
        ok(!(await options(t)).length, 'the menu is still open');
        await agrees(t, ['、我们']);
      },
    },
    {
      id: 'colon-and-at',
      title: '「：」用中文名找表情，「请@」不用空格就能找人',
      async run(t) {
        const mentions = [{ id: 'lin', name: '小林' }];
        await t.open({ language: 'zh-CN', props: { mentions } });
        await t.tapStart();
        await t.type('：');
        await menuIs(t, true);
        await t.keyboard.pinyin(['kafei']);
        await t.typed();
        same(await options(t), ['☕ 咖啡'], 'the emoji menu');
        await t.tapElement('[role="option"]');
        await menuIs(t, false);
        await t.keyboard.pinyin(['women']);
        await t.type('@');
        await menuIs(t, true);
        same(await options(t), ['小林'], 'the people menu');
        await t.tapElement('[role="option"]');
        await menuIs(t, false);
        await t.typed();
        same((await t.screenText())[0].trim(), '☕我们@小林', 'on the screen');
      },
    },
  ],
};
