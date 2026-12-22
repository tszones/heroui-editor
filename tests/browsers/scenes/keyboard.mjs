import { ok, same } from '../editor-page.mjs';
import { focused, hasRing, walk } from '../screen-reader.mjs';

const text = 'textbox Document';
const plain = 'textarea Plain text';
const only = (browser) => !browser.touch;
// Safari leaves buttons out of the Tab order unless its owner turns that on.
const skip = (browser) =>
  browser.apple ? 'WebKit 默认不让 Tab 停在按钮上' : undefined;

const start = (t, markdown, props) =>
  t.open({ markdown, props: { blockHandle: false, ...props } });

export const keyboard = {
  id: 'keyboard',
  title: '只用键盘',
  tests: [
    {
      id: 'toolbar-one-stop',
      title: '工具条只占一个 Tab，记得上次的按钮',
      only,
      skip,
      async run(t) {
        await start(t, 'Alpha');
        same(await walk(t, 'Tab'), ['button Block type: Text'], 'first stop');
        ok(await hasRing(t), 'the focused button has no ring');
        await t.press('End', 'ArrowLeft');
        const last = await focused(t);
        same(last, 'button Link', 'arrow keys');
        same(
          await walk(t, 'Tab', 'Shift+Tab', 'Home', 'Tab', 'Tab'),
          [text, last, 'button Block type: Text', text, plain],
          'stops'
        );
      },
    },
    {
      id: 'toolbar-shortcut',
      title: 'Alt+F10 去工具条，Escape 回来接着写',
      only,
      async run(t) {
        await start(t, 'Alpha');
        await t.caretAtEnd();
        same(
          await walk(t, 'Alt+F10', 'ArrowRight', 'ArrowLeft'),
          [
            'button Block type: Text',
            'button Insert',
            'button Block type: Text',
          ],
          'stops'
        );
        await t.press('Escape');
        // The first Escape may close a tooltip.
        if ((await focused(t)) !== text) await t.press('Escape');
        await t.type(' beta');
        same(await t.markdown(), 'Alpha beta', 'document');
      },
    },
    {
      id: 'leave-text',
      title: 'Tab 离开正文，不掉进正文里的按钮',
      only,
      async run(t) {
        await start(t, 'Alpha\n\n```js\ncode\n```\n\nOmega');
        await t.caretAtEnd();
        same(
          await walk(t, 'Tab', 'Shift+Tab'),
          [plain, text],
          'after and back'
        );
        await t.type('!');
        ok((await t.markdown()).endsWith('Omega!'), 'the caret moved');
      },
    },
    {
      id: 'escape',
      title: '按两次 Escape 离开正文，回车回来，焦点不丢',
      only,
      async run(t) {
        await start(t, 'Alpha\n\nBeta', { blockSelection: true });
        await t.caretAtEnd();
        await t.press('Escape', 'Escape');
        same(await focused(t), 'group Document', 'outside the text');
        ok(await hasRing(t), 'the box around the text has no ring');
        same(await walk(t, 'Tab'), [plain], 'Tab goes on');
        await t.caretAtEnd();
        await t.press('Escape', 'Escape', 'Enter');
        await t.type('!');
        same(await t.markdown(), 'Alpha\n\nBeta!', 'document');
      },
    },
    {
      id: 'release-tab',
      title: '列表里 Tab 缩进，Escape 之后 Tab 离开',
      only,
      async run(t) {
        await start(t, '- one\n- two');
        await t.caretAtEnd();
        same(await walk(t, 'Tab'), [text], 'Tab in a list');
        same(await t.markdown(), '- one\n    - two', 'indented');
        same(await walk(t, 'Escape', 'Tab'), [text, plain], 'after Escape');
        same(await t.markdown(), '- one\n    - two', 'unchanged');
      },
    },
    {
      id: 'block-controls',
      title: '选中代码块后 Tab 到它的按钮，按键不会改正文',
      only,
      skip,
      async run(t) {
        const markdown = 'Alpha\n\n```js\ncode\n```';
        await start(t, markdown, { blockSelection: true });
        await t.caretAtEnd();
        await t.press('Escape', 'Tab');
        ok(
          (await focused(t)).startsWith('button Code language'),
          `focus is on ${await focused(t)}`
        );
        same(await walk(t, 'Tab'), ['button Copy code'], 'second button');
        await t.press('Backspace', 'Delete');
        same(await t.markdown(), markdown, 'document');
        same(await walk(t, 'Escape'), [text], 'Escape');
        await t.press('Backspace');
        same(await t.markdown(), 'Alpha', 'the block was not selected');
      },
    },
    {
      id: 'link',
      title: 'Ctrl+K 加链接，没有选字也可以',
      only,
      async run(t) {
        await start(t, 'See the site');
        await t.caretAtEnd();
        await t.press('Control+Shift+ArrowLeft', `${t.mod}+k`);
        await t.page.getByRole('textbox', { name: 'Link URL' }).waitFor();
        await t.type('heroui.com');
        await t.press('Enter');
        same(await focused(t), text, 'after Enter');
        same(
          await t.markdown(),
          'See the [site](https://heroui.com)',
          'document'
        );
        await t.press('Home', `${t.mod}+k`);
        same(await focused(t), 'textbox Link URL', 'without a selection');
        same(await walk(t, 'Escape'), [text], 'after Escape');
      },
    },
    {
      id: 'link-slow-computer',
      title: '电脑慢时选字马上按 Ctrl+K，打的字也进链接框',
      only: (browser) => only(browser) && browser.type.name() === 'chromium',
      async run(t) {
        const client = await t.page.context().newCDPSession(t.page);
        await start(t, 'See the site');
        await t.caretAtEnd();
        await client.send('Emulation.setCPUThrottlingRate', { rate: 5 });
        const { keyboard: keys } = t.page;
        await keys.press('Control+Shift+ArrowLeft');
        await keys.press(`${t.mod}+k`);
        await t.page.getByRole('textbox', { name: 'Link URL' }).waitFor();
        await keys.type('heroui.com');
        await keys.press('Enter');
        await client.send('Emulation.setCPUThrottlingRate', { rate: 1 });
        await t.settle();
        same(
          await t.markdown(),
          'See the [site](https://heroui.com)',
          'document'
        );
      },
    },
    {
      id: 'find',
      title: '关掉查找后，光标在找到的那一处',
      only,
      async run(t) {
        await start(t, 'one apple\n\ntwo apple');
        await t.caretAtEnd();
        await t.press(`${t.mod}+f`);
        await t.type('apple');
        await t.press('Enter', 'Escape');
        same(await focused(t), text, 'after Escape');
        await t.type('pear');
        same(await t.markdown(), 'one apple\n\ntwo pear', 'document');
      },
    },
  ],
};
