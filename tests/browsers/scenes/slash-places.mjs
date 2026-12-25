import { ok, same } from '../editor-page.mjs';

const listbox = (t) => t.page.getByRole('listbox');

/** Types into the menu and takes the option with this name. */
async function take(t, typed, name) {
  await t.type(typed);
  await t.page.getByRole('option', { name }).first().waitFor();
  await t.press('Enter');
  await listbox(t).waitFor({ state: 'hidden' });
  await t.settle();
}

async function names(t) {
  await listbox(t).waitFor();
  return listbox(t).getByRole('option').allInnerTexts();
}

/** Puts the caret in front of `mark` and takes the mark away. */
async function caretAt(t, mark = '|') {
  await t.click(mark, 1);
  await t.press('Backspace');
}

const undoAll = async (t, expected) => {
  for (let i = 0; i < 12 && (await t.markdown()) !== expected; i += 1)
    await t.press(`${t.mod}+z`);
  same(await t.markdown(), expected, 'after undoing everything');
};

export const slashPlaces = {
  id: 'slash-places',
  title: '句子中间、列表、标题和格子里的斜杠菜单',
  tests: [
    {
      id: 'sentence',
      title: '句子中间打 /：整句留着，标题另起一行，撤到底回原样',
      async run(t) {
        const before = 'We met at | noon.\n\nNext line';
        await t.open({ markdown: before });
        await caretAt(t);
        await take(t, '/heading 2', /^Heading 2/);
        await t.type('Plan');
        same(
          await t.markdown(),
          'We met at  noon.\n\n## Plan\n\nNext line',
          'document'
        );
        await undoAll(t, before);
      },
    },
    {
      id: 'list',
      title: '列表里打 /：换成待办另起一条，表格放在两条之间',
      async run(t) {
        await t.open({ markdown: '- one\n- two' });
        await t.click('one', 3);
        await t.type(' ');
        await take(t, '/check', /^Check/);
        await t.type('call');
        same(await t.markdown(), '- one \n\n- [ ] call\n\n- two', 'document');
        await t.type(' ');
        await take(t, '/div', /^Divider/);
        const text = await t.markdown();
        ok(
          /call \n\n(---|\*\*\*)\n\n- two$/.test(text),
          `the divider is between the entries: ${text}`
        );
      },
    },
    {
      id: 'heading-quote',
      title: '标题和引用里打 /，原来那行不变',
      async run(t) {
        await t.open({ markdown: '# Title\n\n> Said' });
        await t.click('Title', 5);
        await t.type(' ');
        await take(t, '/text', /^Text/);
        await t.type('Body');
        await t.click('Said', 4);
        await t.type(' ');
        await take(t, '/bul', /^Bullet/);
        await t.type('point');
        same(
          await t.markdown(),
          '# Title \n\nBody\n\n> Said \n\n- point',
          'document'
        );
      },
    },
    {
      id: 'table-cell',
      title: '格子里打 /：只给放得进去的，不给表格和分栏',
      async run(t) {
        await t.open({ markdown: '| a | b |\n| --- | --- |\n| cell | d |' });
        await t.click('cell', 2);
        await t.press('End');
        await t.type(' /');
        const offered = (await names(t)).join('\n');
        ok(/Bullet/.test(offered), `lists are offered: ${offered}`);
        ok(
          !/^(Table|Two columns|Callout|Card|Toggle)/m.test(offered),
          `what a cell cannot hold is offered: ${offered}`
        );
        await take(t, 'bul', /^Bullet/);
        await t.type('point');
        const cell = t.editor.getByRole('cell', { name: /cell/ }).first();
        same(
          (await cell.innerText()).replace(/\s+/g, ' ').trim(),
          'cell point',
          'the cell'
        );
        same(await cell.getByRole('listitem').count(), 1, 'entries');
      },
    },
    {
      id: 'collapsible',
      title: '折叠块的标题和正文里都能打 /',
      async run(t) {
        await t.open();
        await t.clickStart();
        await take(t, '/toggle', /^(Toggle|Collapsible)/);
        await t.type('Details ');
        await take(t, '/heading 3', /^Heading 3/);
        await t.type('Inside');
        await t.press('Enter');
        await t.type('and more ');
        await take(t, '/num', /^Numbered/);
        await t.type('first');
        const text = (await t.editor.innerText()).replace(/\s+/g, ' ').trim();
        same(text, 'Details Inside and more first', 'text');
        same(
          await t.editor.getByRole('heading', { name: 'Inside' }).count(),
          1,
          'the heading is in the body'
        );
      },
    },
    {
      id: 'ordinary-slashes',
      title: '网址、日期、and/or、分数里的斜杠不出菜单',
      async run(t) {
        await t.open();
        await t.clickStart();
        for (const text of [
          'and/or ',
          'https://example.com/table ',
          '2026/12/23 ',
          '12/24 ',
          'km/h ',
          '登录页/表格 ',
          'this / that ',
        ]) {
          await t.type(text);
          await t.page.waitForTimeout(80);
          same(await listbox(t).count(), 0, `menus after "${text}"`);
        }
      },
    },
    {
      id: 'escape',
      title: '句子中间按 Esc 关掉，接着打也不再弹',
      async run(t) {
        await t.open({ markdown: 'Pick one' });
        await t.caretAtEnd();
        await t.type(' /he');
        await listbox(t).waitFor();
        await t.press('Escape');
        await listbox(t).waitFor({ state: 'hidden' });
        await t.type('ad');
        same(await listbox(t).count(), 0, 'menus');
        same(await t.markdown(), 'Pick one /head', 'document');
        await t.type(' /tab');
        await listbox(t).waitFor();
      },
    },
    {
      id: 'chinese',
      title: '中文输入法：句子里空一格打「、」，拼音搜到的那项插在下一行',
      alone: true,
      async run(t) {
        await t.open({ markdown: '今天开会' });
        await t.caretAtEnd();
        const ime = await t.ime();
        await t.type(' ');
        await ime.update('、');
        await ime.commit('、');
        await listbox(t).waitFor();
        await ime.update('h');
        await ime.update('h2');
        await ime.commit('h2', 'Enter');
        await t.settle();
        same(await t.markdown(), '今天开会 、h2', 'still only typed');
        await t.page.getByRole('option', { name: /^Heading 2/ }).waitFor();
        await t.press('Enter');
        await ime.update('jihua');
        await ime.commit('计划');
        await t.settle();
        same(await t.markdown(), '今天开会 \n\n## 计划', 'document');
      },
    },
    {
      id: 'chinese-list-comma',
      title: '中文里的顿号「苹果、香蕉」不出菜单',
      alone: true,
      async run(t) {
        await t.open();
        await t.caretAtEnd();
        const ime = await t.ime();
        await ime.update('pingguo');
        await ime.commit('苹果');
        await ime.update('、');
        await ime.commit('、');
        await ime.update('xiangjiao');
        await ime.commit('香蕉');
        await t.settle();
        same(await listbox(t).count(), 0, 'menus');
        same(await t.markdown(), '苹果、香蕉', 'document');
      },
    },
  ],
};
