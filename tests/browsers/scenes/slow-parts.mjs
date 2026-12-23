import { laterParts, same } from '../editor-page.mjs';

/** One of each block, so that every part has a reason to be downloaded. */
const document = [
  '# Title',
  'Alpha needle beta',
  'Second line',
  '- one\n- two',
  '- [ ] milk\n- [x] bread',
  '```js\nlet a = 1;\n```',
  '| Name | Size |\n| --- | --- |\n| Oak | 12 |',
  '![Photo](/photo.png)',
  '[plan.pdf](https://example.com/plan.pdf "attachment 10 bytes")',
  '[trip.mp4](https://example.com/trip.mp4 "video")',
  'Last line',
].join('\n\n');
const scene = {
  markdown: document,
  uploads: true,
  props: { fullscreen: true, headingLinks: true },
};

const pasteHtml = (t, html, text) =>
  t.page.evaluate(
    ([html, text]) => {
      const data = new DataTransfer();
      data.setData('text/html', html);
      data.setData('text/plain', text);
      const paste = new ClipboardEvent('paste', {
        bubbles: true,
        cancelable: true,
      });
      Object.defineProperty(paste, 'clipboardData', { value: data });
      window.document.activeElement.dispatchEvent(paste);
    },
    [html, text]
  );

/** All at once, so that one undo takes it back however slow the page is. */
const write = (t, text) =>
  t.page.keyboard.insertText(text).then(() => t.settle());

/**
 * Puts the caret there. The document may still be scrolling to the last one, so
 * a click can land on another line: then once more.
 */
async function place(t, text, offset) {
  for (let left = 3; left > 0; left -= 1) {
    await t.click(text, offset);
    const line = await t.page.evaluate(
      () =>
        getSelection().anchorNode?.parentElement?.closest('p,h1,li,td,code')
          ?.textContent
    );
    if (line?.includes(text)) return;
    await pause(t, 200);
  }
  throw new Error(`The caret does not reach "${text}"`);
}

/** What people do in the first seconds. `|` tells where the caret is after. */
const actions = {
  type: {
    title: '在每一种块里打字',
    async run(t) {
      await place(t, 'beta', 4);
      await t.type(' and some more words');
      await t.press('Enter');
      await t.type('A new line');
      await place(t, 'two', 3);
      await t.type(' of them');
      await t.press('Enter');
      await t.type('three');
      await place(t, 'milk', 4);
      await t.type(' and eggs');
      await place(t, 'let', 1);
      await t.press('End');
      await t.press('Enter');
      await t.type('let b = 2;');
      await place(t, 'Oak', 3);
      await t.type(' tree');
      await place(t, 'Title', 5);
      await t.type(' of it');
    },
  },
  paste: {
    title: '粘贴，再接着打字',
    async run(t) {
      await place(t, 'needle', 6);
      await pasteHtml(t, '<b>bold</b> text', 'bold text');
      await t.type(' then');
      await place(t, 'two', 3);
      await pasteHtml(t, '<ul><li>x</li><li>y</li></ul>', 'x\ny');
      await t.type(' after');
      await place(t, 'Oak', 3);
      await pasteHtml(t, '<i>dark</i> wood', 'dark wood');
      await place(t, 'let', 1);
      await t.press('End');
      await pasteHtml(t, '<p>let c;</p>', 'let c;');
      await place(t, 'Second line', 11);
      await pasteHtml(t, '<h2>Pasted</h2><p>text</p>', 'Pasted\n\ntext');
      await t.type(' end');
    },
  },
  move: {
    title: '用方向键移动光标、选字，再打字',
    async run(t) {
      await place(t, 'beta', 4);
      await t.press('ArrowLeft', 'ArrowLeft');
      await t.type('X');
      await t.press('Home');
      await t.type('Y');
      await t.press('ArrowDown', 'End');
      await t.type('Z');
      await t.press('Shift+ArrowLeft', 'Shift+ArrowLeft');
      await t.type('W');
      await t.press('ArrowDown', 'ArrowDown', 'End');
      await t.type('V');
      await t.press('Backspace', 'Backspace');
      await t.press('Delete');
      await t.type('U');
    },
  },
  undo: {
    title: '撤销和重做',
    async run(t) {
      await place(t, 'beta', 4);
      await write(t, ' first');
      await place(t, 'Second line', 11);
      await write(t, ' second');
      await t.press(`${t.mod}+z`);
      await t.press(`${t.mod}+z`);
      await t.press(`${t.mod}+Shift+z`);
      await write(t, ' third');
      await place(t, 'two', 3);
      await t.press('Enter');
      await write(t, 'more');
      await t.press(`${t.mod}+z`);
    },
  },
  lists: {
    title: '列表里换行、缩进、取消列表',
    async run(t) {
      await place(t, 'two', 3);
      await t.press('Enter');
      await t.type('three');
      await t.press('Tab');
      await t.type(' in');
      await t.press('Enter');
      await t.type('four');
      await t.press('Shift+Tab');
      await t.type(' out');
      await t.press('Enter', 'Enter');
      await t.type('no list');
      await place(t, 'one', 0);
      await t.press('Backspace');
      await t.type('X');
      await place(t, 'bread', 5);
      await t.press('Enter');
      await t.type('cheese');
      await t.press('Enter', 'Enter');
      await t.type('done');
    },
  },
  menu: {
    title: '用工具栏变成列表',
    needsMenu: true,
    async run(t) {
      await place(t, 'Second line', 11);
      await t.choose(t.mainToolbarButton(/^Block type/), 'Bulleted list');
      await t.type(' a');
      await t.press('Enter');
      await t.type('b');
      await place(t, 'two', 3);
      await t.choose(t.mainToolbarButton(/^Block type/), 'Numbered list');
      await t.type(' c');
    },
  },
};

const pause = (t, ms) => t.page.waitForTimeout(ms);

async function outcome(t, run) {
  await run(t);
  return finish(t);
}

async function finish(t) {
  await t.page.waitForLoadState('networkidle');
  await pause(t, 150);
  await t.type('|');
  return t.markdown();
}

/** `held`: the part comes after the last key. `during`: while keys are pressed. */
const arrivals = {
  held: { title: '一直没到', after: null },
  during: { title: '打字途中到', after: 700 },
};

function check(name, part, action, arrival) {
  const { title, run } = actions[action];
  return {
    id: `${name}-${action}-${arrival}`,
    title: `${name} ${arrivals[arrival].title}：${title}`,
    limit: 80_000,
    skip: (browser) =>
      browser.touch && action !== 'type' && '手机没有这些键，另外测',
    async run(t) {
      await t.open(scene);
      await t.page.waitForLoadState('networkidle');
      const expected = await outcome(t, run);
      const network = await t.openOnSlowNetwork(scene, part);
      const { after } = arrivals[arrival];
      if (after) setTimeout(network.arrive, after);
      await run(t);
      network.arrive();
      same(await finish(t), expected, 'document');
    },
  };
}

// Every part on its own takes minutes, so that is for a person to ask for.
const parts = process.env.EVERY_PART
  ? laterParts.map((name) => [name, name])
  : [['all', undefined]];

export const slowParts = {
  id: 'slow-parts',
  title: '后台下载还没到就写：和全部到了以后写的结果一样',
  tests: parts.flatMap(([name, part]) =>
    Object.keys(actions).flatMap((action) =>
      Object.keys(arrivals)
        // A menu that never comes cannot be used.
        .filter((arrival) => arrival !== 'held' || !actions[action].needsMenu)
        .map((arrival) => check(name, part, action, arrival))
    )
  ),
};
