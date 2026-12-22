import { same, wait } from '../editor-phone.mjs';

async function asDesktopSite(t, work) {
  await t.phone.desktopSite(true);
  try {
    await work();
  } finally {
    await t.phone.desktopSite(false);
  }
}

async function agrees(t, expected) {
  same((await t.screenText()).join('\n'), expected, 'on the screen');
  same(await t.markdown(), expected, 'in the document');
}

export const tablet = {
  id: 'tablet',
  title: '平板和“桌面版网站”',
  tests: [
    {
      id: 'backspace',
      title: '在一句话中间连按退格，按几下删几个字',
      run: (t) =>
        asDesktopSite(t, async () => {
          await t.open({ markdown: 'one two three four' });
          await t.tapText('three', 3);
          await t.key('backspace', 4);
          await t.type('ab');
          await wait(300);
          await agrees(t, 'one twoabee four');
        }),
    },
    {
      id: 'suggestion',
      title: '在词中间点候选词，后面的字不丢',
      run: (t) =>
        asDesktopSite(t, async () => {
          await t.open({ markdown: "it's too large" });
          await t.tapText('too', 2);
          await wait(600);
          const [x, y] = t.keyboard.at(1.5, 0);
          await t.phone.tap(x, y - Math.round(54 * t.keyboard.unit));
          await wait(600);
          const text = await t.markdown();
          same(text.startsWith("it's "), true, text);
          same(text.endsWith(' large'), true, text);
          await agrees(t, text);
        }),
    },
  ],
};
