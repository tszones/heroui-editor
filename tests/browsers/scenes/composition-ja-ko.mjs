import { ok, same } from '../editor-page.mjs';

/** Kana first, then candidates with the space bar, then Enter to confirm. */
async function japanese(ime, kana, ...candidates) {
  for (let end = 1; end <= kana.length; end += 1)
    await ime.update(kana.slice(0, end));
  for (const word of candidates) await ime.update(word, 'Space');
  await ime.commit(candidates.at(-1) ?? kana, 'Enter');
}

/** A Korean syllable grows letter by letter. The next key confirms it. */
async function korean(ime, syllables, next = 'KeyR') {
  for (const [at, steps] of syllables.entries()) {
    for (const step of steps) await ime.update(step, 'KeyG');
    const isLast = at === syllables.length - 1;
    await ime.commit(steps.at(-1), isLast ? next : 'KeyR');
  }
}
const hangul = [
  ['ㅎ', '하', '한'],
  ['ㄱ', '그', '글'],
];
const title = [
  ['ㅈ', '제'],
  ['ㅁ', '모', '목'],
];
const mina = [{ id: 'mina', name: 'Mina' }];
const placeholder = 'Write something';

/** Where people write, and what the document is after 日本 or 한글 there. */
const places = [
  ['heading', '标题', '# a', (word) => `# a${word}`],
  ['bullet', '列表', '- a', (word) => `- a${word}`],
  ['check', '待办', '- [ ] a', (word) => `- [ ] a${word}`],
  ['quote', '引用', '> a', (word) => `> a${word}`],
  ['code', '行内代码', '`a`', (word) => `\`a${word}\``],
  [
    'cell',
    '表格',
    '| a | b |\n| --- | --- |\n| c | d |',
    (word) => `| a${word} | b |\n| --- | --- |\n| c | d |`,
  ],
];

const inPlace = ([id, name, markdown, expected]) => ({
  id: `place-${id}`,
  title: `日文、韩文写在${name}里`,
  async run(t) {
    for (const [write, word] of [
      [(ime) => japanese(ime, 'にほん', '二本', '日本'), '日本'],
      [(ime) => korean(ime, hangul), '한글'],
    ]) {
      await t.open({ markdown });
      await t.click('a', 1);
      await write(await t.ime());
      await t.settle();
      same((await t.markdown()).trim(), expected(word), word);
    }
  },
});

async function listed(t) {
  const options = t.page.getByRole('option');
  await options.first().waitFor();
  return options.count();
}

export const compositionJaKo = {
  id: 'composition-ja-ko',
  title: '日文、韩文输入法（模拟）',
  alone: true,
  tests: [
    ...places.map(inPlace),
    {
      id: 'japanese-half',
      title: '日文：组字中删掉一半再打，选字，回车确认不换行',
      async run(t) {
        await t.open({ markdown: '前' });
        await t.click('前', 1);
        const ime = await t.ime();
        await ime.update('にほん');
        await ime.update('にほ', 'Backspace');
        await ime.update('に', 'Backspace');
        await japanese(ime, 'にわ', '庭');
        await t.settle();
        same(await t.markdown(), '前庭', 'document');
      },
    },
    {
      id: 'japanese-cancel',
      title: '日文：组字中取消，后面照常打字',
      async run(t) {
        await t.open({ markdown: 'かな' });
        await t.click('かな', 1);
        const ime = await t.ime();
        await ime.update('にほん');
        await ime.cancel();
        await t.settle();
        same(await t.markdown(), 'かな', 'cancelled');
        await japanese(ime, 'は', '葉');
        await t.settle();
        same(await t.markdown(), 'か葉な', 'typing afterwards');
      },
    },
    {
      id: 'korean-half',
      title: '韩文：删掉半个字、整个字，再打',
      async run(t) {
        await t.open({ markdown: '앞' });
        await t.click('앞', 1);
        const ime = await t.ime();
        await ime.update('하', 'KeyK');
        await ime.update('한', 'KeyS');
        await ime.update('하', 'Backspace');
        await ime.update('ㅎ', 'Backspace');
        await ime.cancel();
        await korean(ime, hangul);
        await t.settle();
        same(await t.markdown(), '앞한글', 'document');
      },
    },
    {
      id: 'korean-enter',
      title: '韩文：回车确认最后一个字，同时换行',
      async run(t) {
        await t.open({ markdown: '- a' });
        await t.click('a', 1);
        const ime = await t.ime();
        await korean(ime, hangul, 'Enter');
        await t.press('Enter');
        await korean(ime, hangul);
        await t.settle();
        same(await t.markdown(), '- a한글\n- 한글', 'document');
      },
    },
    {
      id: 'korean-marks',
      title: '韩文：** 和 ` 直接跟在没确认的字后面',
      async run(t) {
        for (const [mark, word] of [
          ['**', '**한글**'],
          ['`', '`한글`'],
          ['~~', '~~한글~~'],
        ]) {
          await t.open();
          await t.clickStart();
          await t.type(mark);
          await korean(await t.ime(), hangul, 'Digit8');
          await t.type(mark);
          same((await t.markdown()).trim(), word, mark);
        }
      },
    },
    {
      id: 'mention',
      title: '提到人以后接着写日文、韩文',
      async run(t) {
        await t.open({ markdown: '', props: { mentions: mina } });
        await t.clickStart();
        await t.type('@Mi');
        same(await listed(t), 1, 'people');
        await t.press('Enter');
        const ime = await t.ime();
        await japanese(ime, 'さん');
        await korean(ime, hangul);
        await t.settle();
        const [text] = await t.blocks();
        same(text.replace(/\s/g, ''), '@Minaさん한글', 'text');
      },
    },
    {
      id: 'korean-slash',
      title: '韩文：打 / 和字，还没确认就看到菜单，回车选中',
      async run(t) {
        await t.open({ language: 'ko' });
        await t.clickStart();
        await t.type('/');
        const all = await listed(t);
        const ime = await t.ime();
        for (const [steps, isLast] of title.map((s, i) => [s, i === 1])) {
          for (const step of steps) {
            await ime.update(step);
            const found = await listed(t);
            ok(found < all, `${step}: ${found} of ${all} rows`);
          }
          await ime.commit(steps.at(-1), isLast ? 'Enter' : 'KeyA');
        }
        await t.press('Enter');
        await korean(ime, hangul);
        await t.settle();
        same(await t.markdown(), '# 한글', 'document');
      },
    },
    {
      id: 'wide-signs',
      title: '日文：／ ； ＠ ： 打开菜单，・ 照样是点',
      async run(t) {
        const props = { emoji: true, mentions: mina };
        const menu = t.page.getByRole('listbox');
        for (const [sign, before] of [
          ['／', ''],
          ['；', ''],
          ['：', ''],
          ['＠', ''],
          ['＠', 'メンバー'],
        ]) {
          await t.open({ language: 'ja', props });
          await t.clickStart();
          const ime = await t.ime();
          if (before) await japanese(ime, before);
          await ime.update(sign, 'Slash');
          ok(!(await menu.isVisible()), `${sign}: open before it is confirmed`);
          await ime.commit(sign, 'Enter');
          await menu.waitFor();
          same((await t.blocks())[0], before + sign, `${sign}: text`);
        }
        await t.open({ language: 'ja', props });
        await t.clickStart();
        const ime = await t.ime();
        await ime.update('・', 'Slash');
        await ime.commit('・', 'Enter');
        await japanese(ime, 'いち', '一');
        await t.press('Enter');
        same(await t.markdown(), '・一', 'a dot stays a dot');
      },
    },
    {
      id: 'japanese-slash',
      title: '日文：菜单里先组字再转换，第一次回车只确认，第二次选中',
      async run(t) {
        await t.open({ language: 'ja' });
        await t.clickStart();
        await t.type('/');
        await listed(t);
        const ime = await t.ime();
        await japanese(ime, 'みだし', '見出し');
        await listed(t);
        same(await t.markdown(), '/見出し', 'after the first Enter');
        await t.press('Enter');
        await japanese(ime, 'にほん', '日本');
        await t.settle();
        same(await t.markdown(), '# 日本', 'document');
      },
    },
    {
      id: 'placeholder',
      title: '组第一个字时，占位文字已经让开',
      async run(t) {
        for (const text of ['に', 'ㅎ']) {
          await t.open();
          await t.clickStart();
          const ime = await t.ime();
          await ime.update(text);
          await t.settle();
          ok(!(await t.page.getByText(placeholder).isVisible()), text);
          await ime.commit(text);
        }
      },
    },
  ],
};
