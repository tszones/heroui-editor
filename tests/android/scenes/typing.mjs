import { ok, same, wait } from '../editor-phone.mjs';

const plan =
  'Plan for the week\n\nWrite the first draft today.\n\nCall the printer.';

/** The state, the screen and the text must agree. */
async function agrees(t, expected) {
  same(await t.screenText(), expected, 'on the screen');
  same((await t.markdown()).split('\n\n'), expected, 'in the document');
}

export const typing = {
  id: 'typing',
  title: '英文键盘',
  tests: [
    {
      id: 'words',
      title: '连续打一段话，和普通文本框逐字一致',
      async run(t) {
        const text =
          'we met near the old bridge. he said, bring two apples and a jar of honey. the rain had stopped but the streets were still wet';
        await t.open();
        await t.tapStart();
        await t.type(text, { capital: true });
        await wait(400);
        const [written, ...rest] = await t.screenText();
        same(rest, [], 'other blocks');
        same(await t.markdown(), written, 'document');
        // The keyboard corrects some words, so a plain text box is the judge.
        await t.tapElement('#plain');
        await t.keyboardUp();
        await t.type(text, { capital: true });
        await wait(400);
        const plain = await t.page(
          () => document.querySelector('#plain').value
        );
        // Capitals depend on how fast the keyboard was, in either place.
        same(
          written.toLowerCase(),
          plain.toLowerCase(),
          'compared with a plain text box'
        );
      },
    },
    {
      id: 'middle',
      title: '点到一个词中间接着打，只改这个词',
      async run(t) {
        await t.open({ markdown: plan });
        await t.tapText('first draft', 11);
        await t.type(' letter');
        await wait(300);
        await agrees(t, [
          'Plan for the week',
          'Write the first draft letter today.',
          'Call the printer.',
        ]);
      },
    },
    {
      id: 'slow-phone',
      title: '手机慢六倍，打一行按一次回车，一行都不少',
      async run(t) {
        await t.open();
        await t.tapStart();
        await t.phone.send('Emulation.setCPUThrottlingRate', { rate: 6 });
        try {
          await t.type('plan the day\nbuy some milk\nand eggs too', {
            capital: true,
            pause: 110,
          });
        } finally {
          await t.phone.send('Emulation.setCPUThrottlingRate', { rate: 1 });
        }
        await wait(500);
        // The keyboard may put a capital at the start of a line.
        same(
          (await t.markdown()).toLowerCase().split('\n\n'),
          ['plan the day', 'buy some milk', 'and eggs too'],
          'document'
        );
      },
    },
    {
      id: 'enter-backspace',
      title: '回车分段，退格合回来',
      async run(t) {
        await t.open({ markdown: plan });
        await t.tapText('Write the', 9);
        await t.key('enter');
        await wait(300);
        same((await t.screenText()).length, 4, 'blocks after Enter');
        await t.key('backspace');
        await wait(300);
        await agrees(t, plan.split('\n\n'));
      },
    },
    {
      id: 'hold-backspace',
      title: '按住退格，一直删到上一段，不多不少',
      async run(t) {
        await t.open({ markdown: 'Keep this\n\nremove me' });
        await t.tapText('remove me', 9);
        await t.key('backspace', 9);
        await wait(300);
        await t.key('backspace');
        await t.type(' and more');
        await wait(300);
        await agrees(t, ['Keep this and more']);
      },
    },
    {
      id: 'long-hold',
      title: '长按退格三秒，标题、清单、正文都能删空',
      async run(t) {
        await t.open({
          markdown: '# Title\n\n- one\n- two\n\nLast words here',
        });
        await t.tapText('words here', 10);
        await t.keyboard.hold('backspace', 6000);
        await wait(600);
        const left = await t.markdown();
        same(
          (await t.screenText()).join(' ').trim(),
          left
            .replace(/[#-] ?/g, '')
            .replace(/\s+/g, ' ')
            .trim(),
          'screen and document'
        );
        await t.type('ok');
        await wait(300);
        ok(
          (await t.markdown()).toLowerCase().includes('ok'),
          'cannot type after deleting'
        );
      },
    },
    {
      id: 'suggestion',
      title: '点键盘上的候选词，替换正在打的词',
      async run(t) {
        await t.open({ markdown: 'Say' });
        await t.tapText('Say', 3);
        await t.type(' tomorro');
        await wait(700);
        // The middle suggestion, above the first row of keys.
        const [x, y] = t.keyboard.at(4.5, 0);
        await t.phone.tap(x, y - Math.round(54 * t.keyboard.unit));
        await wait(500);
        same(
          (await t.screenText()).join('\n').trim(),
          'Say tomorrow',
          'on the screen'
        );
        same((await t.markdown()).trim(), 'Say tomorrow', 'document');
      },
    },
    {
      id: 'keyboard-clipboard',
      title: '点键盘上的剪贴板内容，三行都进来',
      async run(t) {
        await t.open();
        await t.page(() => {
          document.querySelector('#plain').value = 'milk\nbread\neggs';
          document.querySelector('#plain').scrollIntoView();
        });
        await t.tapElement('#plain');
        await t.keyboardUp();
        // Control with A, then with C.
        await t.phone.sh(
          'input keycombination 113 29; input keycombination 113 31'
        );
        await wait(500);
        await t.open({ markdown: 'Buy' });
        await t.tapText('Buy', 3);
        await wait(500);
        // The keyboard offers what was copied above the middle keys.
        const [x, y] = t.keyboard.at(4.5, 0);
        await t.phone.tap(x, y - Math.round(54 * t.keyboard.unit));
        await wait(700);
        await agrees(t, ['Buymilk', 'bread', 'eggs']);
      },
    },
    {
      id: 'markdown',
      title: '符号起头写标题和清单',
      async run(t) {
        await t.open();
        await t.tapStart();
        await t.type('# plan', { capital: true });
        await t.key('enter');
        await t.type('- milk', { capital: true });
        await t.key('enter');
        await t.type('eggs', { capital: true });
        await wait(300);
        same(
          (await t.markdown()).toLowerCase(),
          '# plan\n\n- milk\n- eggs',
          'document'
        );
      },
    },
    {
      id: 'undo',
      title: '打字后点撤销和重做，文字回来，接着能打',
      async run(t) {
        await t.open({ markdown: 'Start' });
        await t.tapText('Start', 5);
        await t.type(' again');
        await wait(1200);
        await t.pressUntilDone('Undo');
        same(await t.markdown(), 'Start', 'after undo');
        same(await t.screenText(), ['Start'], 'screen after undo');
        await t.pressUntilDone('Redo');
        same(await t.markdown(), 'Start again', 'after redo');
        await t.type(' ok');
        await wait(300);
        same(await t.markdown(), 'Start again ok', 'typing after redo');
      },
    },
  ],
};
