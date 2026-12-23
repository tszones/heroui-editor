import { same } from '../editor-page.mjs';
import { listen, said } from '../screen-reader.mjs';

const only = (browser) => !browser.touch;

/** Presses keys and compares everything that was announced. */
async function expectSaid(t, keys, expected) {
  await t.press(...keys);
  same(await said(t), expected, `announced after ${keys.join(', ')}`);
}

async function start(t, markdown, props) {
  await t.open({ markdown, props });
  await t.caretAtEnd();
  await listen(t);
}

export const announcements = {
  id: 'announcements',
  title: '读屏播报',
  tests: [
    {
      id: 'writing',
      title: '改格式、换类型、撤销各说一句，打字不说',
      only,
      async run(t) {
        await start(t, 'Alpha');
        await t.type(' beta gamma.');
        same(await said(t), [], 'announced while typing');
        await expectSaid(t, [`${t.mod}+b`], ['Bold on']);
        await expectSaid(t, [`${t.mod}+b`], ['Bold off']);
        const digit = t.browser.apple ? 'Meta+Alt+2' : 'Control+Alt+2';
        await expectSaid(t, [digit], ['Changed to Heading 2']);
        await expectSaid(t, [`${t.mod}+z`], ['Undone']);
        await expectSaid(t, [`${t.mod}+Shift+z`], ['Redone']);
        await expectSaid(t, ['Enter'], []);
        await t.type('- item');
        same(await said(t), ['Changed to Bulleted list'], 'list');
        await expectSaid(t, ['Enter', 'Tab'], ['Level 2']);
      },
    },
    {
      id: 'blocks',
      title: '选中、移动、复制、删除整块各说一句',
      only,
      async run(t) {
        await start(t, 'Alpha\n\n---\n\nBeta', { blockHandle: true });
        await expectSaid(t, ['Escape'], ['Text selected: Beta']);
        await expectSaid(t, [`${t.mod}+Shift+ArrowUp`], ['Moved to 2 of 3']);
        await expectSaid(t, [`${t.mod}+d`], ['Duplicated']);
        await expectSaid(t, ['Shift+ArrowUp'], ['2 blocks selected']);
        await expectSaid(t, ['Delete'], ['2 blocks deleted']);
        await expectSaid(t, [`${t.mod}+z`], ['Undone']);
      },
    },
    {
      id: 'insert',
      title: '插入表格说一次',
      only,
      async run(t) {
        await start(t, '');
        await t.type('/table');
        await t.page.getByRole('option').first().waitFor();
        await said(t);
        await expectSaid(t, ['Enter'], ['Table inserted']);
      },
    },
    {
      id: 'cells',
      title: '给选中的几个格子加粗，也说一句',
      only,
      async run(t) {
        await t.open({ markdown: '| a | b |\n| - | - |\n| c | d |' });
        await t.click('c', 1);
        await listen(t);
        await t.press('Shift+ArrowRight', 'Shift+ArrowRight');
        // The count waits, so that dragging over cells says one size.
        await t.page.waitForTimeout(400);
        same(await said(t), ['Selected cells: 1 by 2'], 'the selection');
        await expectSaid(t, [`${t.mod}+b`], ['Bold on']);
        await expectSaid(t, [`${t.mod}+b`], ['Bold off']);
      },
    },
    {
      id: 'empty-menu',
      title: '斜杠菜单没有匹配时说一次',
      only,
      async run(t) {
        await start(t, '');
        await t.type('/tab');
        await t.page.getByRole('option').first().waitFor();
        await said(t);
        await t.type('xyz');
        same(await said(t), ['No results'], 'announced after /tabxyz');
      },
    },
    {
      id: 'find',
      title: '查找打完字才说，只说一次；替换说换了几处',
      only,
      async run(t) {
        await start(t, 'one apple\n\ntwo apple');
        await t.press('Control+Home', `${t.mod}+f`);
        await t.type('apple');
        await t.page.waitForTimeout(900);
        same(await said(t), ['1 of 2'], 'announced after typing');
        await t.press('Enter');
        await t.page.waitForTimeout(900);
        same(await said(t), ['2 of 2'], 'announced for the next match');
        await t.page.getByRole('button', { name: 'Toggle replace' }).click();
        await t.page.getByRole('textbox', { name: 'Replace with' }).fill('fig');
        await t.page.getByRole('button', { name: 'Replace all' }).click();
        await t.page.waitForTimeout(900);
        same(await said(t), ['Replaced: 2. No matches'], 'replace all');
      },
    },
  ],
};
