import { ok, same } from '../editor-page.mjs';

const text = 'Alpha needle beta\n\nSecond line';
const objects = [
  '# Title',
  'Some text',
  '![Photo](/photo.png)',
  '[plan.pdf](https://example.com/plan.pdf "attachment 10 bytes")',
  '[trip.mp4](https://example.com/trip.mp4 "video")',
].join('\n\n');
const everything = {
  markdown: objects,
  uploads: true,
  props: { fullscreen: true, headingLinks: true },
};

/**
 * Once nothing is on its way: a browser never tries again what broke off
 * halfway, so the parts that were would stay in the notice.
 */
async function goOffline(t) {
  await t.page.waitForLoadState('networkidle');
  await t.page.context().setOffline(true);
}

/** A video that cannot play has a message of its own. */
const notice = (t) =>
  t.page.getByRole('alert').filter({ has: t.page.getByRole('button') });
const saved = (t) =>
  t.page.evaluate(() => JSON.stringify(window.scene.state ?? ''));

/** The document is there, takes text, and the host still hears about it. */
async function stillWrites(t) {
  await t.click('Some text', 9);
  await t.type(' goes on');
  same(
    await t.markdown(),
    objects.replace('Some text', 'Some text goes on'),
    'document'
  );
  ok((await saved(t)).includes('goes on'), 'the change was not reported');
}

const lost = (how, title) => ({
  id: `every-part-${how}`,
  title,
  losesFiles: true,
  async run(t) {
    const network = await t.openOnSlowNetwork(everything);
    network[how]();
    await notice(t).waitFor();
    if (!t.touch) await t.page.locator('[data-image-frame]').hover();
    await stillWrites(t);
    await t.page.locator('[data-image-frame] img').click();
    await notice(t).getByText('Image').waitFor();
    same(await notice(t).count(), 1, 'notices');
    await notice(t).getByRole('button', { name: 'Close' }).click();
    await notice(t).waitFor({ state: 'detached' });
    await t.click('goes on', 7);
    await t.type('!');
    ok((await t.markdown()).includes('goes on!'), 'typing stopped');
  },
});

export const slowNet = {
  id: 'slow-net',
  title: '网慢、断网、网站换了版本',
  tests: [
    lost('cut', '每一部分都没下载到：正文还在，能继续写'),
    lost('gone', '网站换了版本，每个下载地址都没了：正文还在，能继续写'),
    {
      id: 'offline-and-back',
      title: '断网时点图片，连上以后自己接着打开',
      losesFiles: true,
      async run(t) {
        await t.open({ markdown: objects });
        await goOffline(t);
        await t.page.locator('[data-image-frame] img').click();
        await notice(t).getByText('Image').waitFor();
        await stillWrites(t);
        await t.page.locator('[data-image-frame] img').click();
        await notice(t).getByRole('button', { name: 'Try again' }).click();
        await notice(t).waitFor();
        await t.page.context().setOffline(false);
        await t.page.getByRole('toolbar', { name: 'Image' }).waitFor();
        await notice(t).waitFor({ state: 'detached' });
      },
    },
    {
      id: 'back-in-steps',
      title: '浏览器说连上了，其实过一会儿才通：还是自己接着打开',
      losesFiles: true,
      async run(t) {
        await t.open({ markdown: objects });
        await goOffline(t);
        await t.page.locator('[data-image-frame] img').click();
        await notice(t).getByText('Image').waitFor();
        const nothing = (route) => route.abort('internetdisconnected');
        await t.page.route('**/*', nothing);
        await t.page.context().setOffline(false);
        await t.page.waitForTimeout(1000);
        await t.page.unroute('**/*', nothing);
        await t.page.getByRole('toolbar', { name: 'Image' }).waitFor();
        await notice(t).waitFor({ state: 'detached' });
      },
    },
    {
      id: 'formula-and-diagram',
      title: '断网时写公式和流程图：不说写错了，连上以后自己画出来',
      losesFiles: true,
      async run(t) {
        await t.open();
        await t.clickStart();
        await goOffline(t);
        await t.type('/equation');
        await t.press('Enter');
        const dialog = t.page.getByRole('dialog');
        await dialog.getByRole('textbox').fill('x^2');
        await dialog.getByRole('button', { name: 'Insert' }).click();
        await dialog.waitFor({ state: 'detached' });
        const formula = t.editor.locator('[data-lexical-decorator]');
        await formula.getByText('x^2').waitFor();
        await t.press('Control+End', 'Enter');
        await t.type('```mermaid ');
        await t.type('graph TD; A-->B');
        await t.page.waitForTimeout(800);
        same(await t.editor.locator('[data-invalid]').count(), 0, 'invalid');
        same(await t.page.getByText('Diagram error').count(), 0, 'errors');
        await t.page.context().setOffline(false);
        await formula.locator('.katex').waitFor();
        await t.page.locator('svg[id^=heroui-mermaid]').waitFor();
      },
    },
    {
      id: 'zoom',
      title: '断网时鼠标碰过图片，连上以后还能放大',
      losesFiles: true,
      async run(t) {
        await t.open({ markdown: objects, props: { readOnly: true } });
        await goOffline(t);
        const picture = t.page.locator('[data-image-zoom]');
        await picture.click();
        await t.page.waitForTimeout(300);
        await t.page.context().setOffline(false);
        await picture.click();
        await t.page.getByRole('dialog').waitFor();
      },
    },
    {
      id: 'find',
      title: '查找栏还没到就打字：字进查找框，不进正文',
      skip: (browser) => browser.touch && '手机上没有 Ctrl+F',
      async run(t) {
        const network = await t.openOnSlowNetwork({ markdown: text });
        await t.click('beta', 4);
        await t.press(`${t.mod}+f`);
        await t.type('need');
        same(await t.markdown(), text, 'document before');
        network.arrive();
        await t.page.getByRole('search').waitFor();
        await t.type('le');
        const field = t.page.getByRole('textbox', { name: 'Find' });
        same(await field.inputValue(), 'needle', 'search text');
        await t.page.getByRole('search').getByText('1 of 1').waitFor();
        same(await t.markdown(), text, 'document after');
      },
    },
    {
      id: 'find-left',
      title: '查找栏还没到就回去写字：到了也不抢光标',
      skip: (browser) => browser.touch && '手机上没有 Ctrl+F',
      async run(t) {
        const network = await t.openOnSlowNetwork({ markdown: text });
        await t.click('beta', 4);
        await t.press(`${t.mod}+f`);
        await t.click('Second line', 11);
        await t.type(' and');
        // Long enough for the notice that it is still loading.
        await t.page.getByText('Loading…').waitFor();
        await t.type(' some');
        network.arrive();
        await t.page.getByRole('search').waitFor();
        await t.type(' more');
        same(await t.markdown(), `${text} and some more`, 'document');
      },
    },
    {
      id: 'dialog-left',
      title: '对话框还没到就回去写字：不再弹出来抢光标',
      async run(t) {
        const network = await t.openOnSlowNetwork({ markdown: text });
        await t.click('beta', 4);
        await t.mainToolbarButton('Insert image').click();
        await t.page.getByText('Loading…').waitFor();
        await t.click('Second line', 11);
        await t.type(' and');
        await t.page.getByText('Loading…').waitFor({ state: 'detached' });
        network.arrive();
        await t.page.waitForTimeout(1000);
        same(await t.page.getByRole('dialog').count(), 0, 'dialogs');
        await t.type(' more');
        same(await t.markdown(), `${text} and more`, 'document');
      },
    },
    {
      id: 'link',
      title: '链接框还没到就输地址按回车：到了以后加上链接',
      skip: (browser) => browser.touch && '手机上没有 Ctrl+K',
      async run(t) {
        const network = await t.openOnSlowNetwork({ markdown: text });
        await t.select('needle');
        await t.press(`${t.mod}+k`);
        await t.type('https://example.com');
        await t.press('Enter');
        same(await t.markdown(), text, 'document before');
        network.arrive();
        const linked = text.replace('needle', '[needle](https://example.com)');
        await t.editor.locator('a').waitFor();
        same(await t.markdown(), linked, 'document after');
      },
    },
    {
      id: 'paste-then-write',
      title:
        '粘贴的内容还没到就接着写：到了以后在原来的地方，光标留在写字的地方',
      async run(t) {
        const network = await t.openOnSlowNetwork({ markdown: text });
        await t.click('beta', 4);
        await t.pasteBold('one');
        await t.type(' after ');
        await t.pasteBold('two');
        await t.click('Second line', 11);
        await t.type(' and');
        network.arrive();
        await t.editor.locator('strong').nth(1).waitFor();
        await t.type(' more');
        same(
          await t.markdown(),
          'Alpha needle beta**one** after **two**\n\nSecond line and more',
          'document'
        );
      },
    },
    {
      id: 'paste-then-leave',
      title: '粘贴的内容还没到就去了别的输入框：到了也不抢光标',
      async run(t) {
        const network = await t.openOnSlowNetwork({ markdown: text });
        await t.select('needle');
        await t.pasteBold('thread');
        await t.page.locator('#plain').click();
        await t.type('note');
        network.arrive();
        await t.editor.locator('strong').waitFor();
        await t.type(' more');
        same(await t.page.locator('#plain').inputValue(), 'note more', 'field');
        same(
          await t.markdown(),
          text.replace('needle', '**thread**'),
          'document'
        );
      },
    },
    {
      id: 'files',
      title:
        '接收文件的部分还没到就拖进、贴进图片和附件：一个不少，位置对，光标不动',
      async run(t) {
        const network = await t.openOnSlowNetwork({
          markdown: 'Alpha\n\nBeta\n\nGamma',
          uploads: true,
        });
        await t.giveFiles('drop', ['plan.pdf', 'a.png'], 'Alpha');
        await t.click('Beta', 4);
        await t.giveFiles('paste', ['b.pdf']);
        await t.click('Gamma', 5);
        await t.type(' goes');
        // Longer than a paste of text waits.
        await t.page.waitForTimeout(2300);
        network.arrive();
        await t.page.getByText('b.pdf').waitFor();
        await t.page.getByText('plan.pdf').waitFor();
        await t.type(' on');
        await t.page.waitForTimeout(500);
        const order = (await t.markdown())
          .split('\n\n')
          .map((block) => /plan\.pdf|b\.pdf|!\[/.exec(block)?.[0] ?? block);
        same(
          order.join(' '),
          'Alpha ![ plan.pdf Beta b.pdf Gamma goes on',
          'blocks'
        );
        same((await t.blocks()).length, 6, 'blocks with empty lines');
      },
    },
    {
      id: 'tab-in-list',
      title: '快捷键还没到就在列表里按 Tab：马上缩进，后面打的字不丢',
      losesFiles: true,
      async run(t) {
        const network = await t.openOnSlowNetwork({
          markdown: '- one\n- two',
        });
        await t.click('two', 3);
        await t.press('Tab');
        await t.type(' more');
        same(await t.markdown(), '- one\n    - two more', 'document');
        network.cut();
        await t.press('Shift+Tab');
        await t.type(' text');
        same(await t.markdown(), '- one\n- two more text', 'without network');
      },
    },
    {
      id: 'heading-key',
      title: '快捷键还没到就按「变成标题」：到了以后变成标题',
      skip: (browser) => browser.touch && '手机上没有这个快捷键',
      async run(t) {
        const network = await t.openOnSlowNetwork({ markdown: text });
        await t.click('beta', 4);
        await t.press(`${t.mod}+Alt+2`);
        await t.type('!');
        network.arrive();
        await t.editor.locator('h2').waitFor();
        same(await t.markdown(), `## ${text.replace('beta', 'beta!')}`, 'text');
      },
    },
  ],
};
