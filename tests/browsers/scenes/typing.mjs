import { ok, same } from '../editor-page.mjs';

export const typing = {
  id: 'typing',
  title: '打字',
  tests: [
    {
      id: 'paragraphs',
      title: '打字、换行、删除',
      async run(t) {
        await t.open();
        await t.clickStart();
        await t.type('First line');
        await t.press('Enter');
        await t.type('Second linee');
        await t.press('Backspace');
        same(await t.markdown(), 'First line\n\nSecond line', 'document');
        await t.press('Home', 'Backspace');
        same(await t.markdown(), 'First lineSecond line', 'joined');
      },
    },
    {
      id: 'empty-space',
      title: '点正文下面的空白处也能打字',
      async run(t) {
        await t.open({ props: { className: 'h-96' } });
        const area = t.page.locator('[data-editor-canvas]');
        const { width, height } = await area.boundingBox();
        await area.click({ position: { x: width / 2, y: height - 16 } });
        await t.type('Here');
        same(await t.markdown(), 'Here', 'document');
      },
    },
    {
      id: 'soft-break',
      title: 'Shift+Enter 在段内换行',
      async run(t) {
        await t.open();
        await t.clickStart();
        await t.type('one');
        await t.press('Shift+Enter');
        await t.type('two');
        same(await t.blocks(), ['one\ntwo'], 'blocks');
      },
    },
    {
      id: 'early-shortcuts',
      title: '写作部分下载完之前打的 Markdown 符号',
      async run(t) {
        const arrive = await t.openEarly();
        await t.caretAtEnd();
        await t.type('## Plan');
        await t.press('Enter');
        await t.type('- **one** item');
        same(await t.blocks(), ['## Plan', '- **one** item'], 'before');
        arrive();
        await t.editor.locator('h2').waitFor();
        await t.type('!');
        same(await t.markdown(), '## Plan\n\n- **one** item!', 'after');
      },
    },
    {
      id: 'early-code-fence',
      title: '下载期间只转换新输入的间隔号，不改文档里原有的间隔号',
      async run(t) {
        const arrive = await t.openEarly({ markdown: '···' });
        await t.caretAtEnd();
        await t.type(' ');
        await t.press('Enter');
        await t.type('···js x');
        arrive();
        await t.editor.locator('code[data-language="js"]').waitFor();
        same(await t.editor.locator('code').count(), 1, 'only the new fence');
        same((await t.blocks())[0].trim(), '···', 'old text');
      },
    },
    {
      id: 'quote-enter',
      title: '引用标记后回车原样换段，只有空格确认引用',
      async run(t) {
        const network = await t.openOnSlowNetwork({}, 'writing');
        await t.caretAtEnd();
        await t.type('>');
        await t.press('Enter');
        await t.type('next');
        same(await t.blocks(), ['>', 'next'], 'before loading');
        await t.press('Enter');
        await t.type('》');
        network.arrive();
        await t.type('　');
        await t.editor.locator('blockquote').waitFor();
        await t.type('quoted');
        await t.press('Enter');
        await t.type('＞');
        await t.press('Enter');
        await t.type('end');
        same(
          await t.blocks(),
          ['>', 'next', 'quoted', '＞', 'end'],
          'after loading'
        );
      },
    },
    {
      id: 'fence-before-body',
      title: '写作模块晚到时不把插入到旧正文前的间隔号当作围栏',
      async run(t) {
        const network = await t.openOnSlowNetwork(
          { markdown: 'body' },
          'writing'
        );
        await t.caretAtEnd();
        await t.press('Home');
        await t.type('··· ');
        await t.press('End', 'Enter');
        await t.type('# ready');
        network.arrive();
        await t.editor.locator('h1').waitFor();
        same(await t.blocks(), ['··· body', 'ready'], 'kept existing prose');
      },
    },
    ...['···js', '```'].map((marker) => ({
      id: marker === '```' ? 'fence-ticks-enter' : 'fence-dots-enter',
      title: `下载写作模块期间按回车确认 ${marker} 后继续输入`,
      async run(t) {
        const network = await t.openOnSlowNetwork({}, 'writing');
        await t.caretAtEnd();
        await t.type(marker);
        await t.press('Enter');
        await t.type('x');
        network.arrive();
        await t.editor.locator('code').waitFor();
        await t.type('y');
        const language = marker.slice(3);
        same(await t.markdown(), '```' + language + '\nxy\n```', 'code');
      },
    })),
    {
      id: 'markdown-shortcuts',
      title: '用 Markdown 符号起头',
      async run(t) {
        await t.open();
        await t.caretAtEnd();
        await t.type('## Plan');
        await t.press('Enter');
        await t.type('- one');
        await t.press('Enter');
        await t.type('two');
        await t.press('Enter', 'Enter');
        await t.type('Some **bold** text');
        same(
          await t.markdown(),
          '## Plan\n\n- one\n- two\n\nSome **bold** text',
          'document'
        );
      },
    },
    {
      id: 'delete-word',
      title: '按词删除',
      async run(t) {
        await t.open({ markdown: 'keep remove' });
        await t.click('keep remove', 11);
        await t.press(t.browser.apple ? 'Alt+Backspace' : 'Control+Backspace');
        same((await t.markdown()).trim(), 'keep', 'document');
        await t.type('added');
        same(await t.selectedText(), '', 'selection');
      },
    },
    {
      id: 'emoji',
      title: '一次删掉一个完整的表情符号',
      async run(t) {
        await t.open();
        await t.clickStart();
        await t.page.keyboard.insertText('a👩‍👩‍👧b');
        await t.press('Backspace', 'Backspace');
        same(await t.markdown(), 'a', 'document');
      },
    },
    {
      id: 'fast',
      title: '连续快速打字不丢字、不乱序',
      async run(t) {
        const text = 'The quick brown fox jumps over the lazy dog. '.repeat(4);
        await t.open({ markdown: '# Title\n\nStart: ' });
        await t.caretAtEnd();
        await t.page.keyboard.type(text);
        await t.settle();
        same(
          (await t.blocks())[1].replace(/\s+/g, ' ').trim(),
          `Start: ${text}`.trim(),
          'text'
        );
      },
    },
    {
      id: 'arrows',
      title: '用方向键跨段移动',
      async run(t) {
        await t.open({ markdown: 'alpha\n\nbeta' });
        await t.click('alpha', 5);
        await t.press('ArrowRight');
        await t.type('X');
        await t.press('ArrowLeft', 'ArrowLeft');
        await t.type('Y');
        same(await t.markdown(), 'alphaY\n\nXbeta', 'document');
      },
    },
    {
      id: 'shrink',
      title: '删掉很多行以后，编辑器变回原来的高度',
      async run(t) {
        for (const className of ['', 'min-h-96', 'h-96']) {
          await t.open({ markdown: 'one\n\ntwo', props: { className } });
          const height = () => t.editor.evaluate((root) => root.offsetHeight);
          const before = await height();
          await t.click('two', 3);
          const keys = Array.from({ length: 15 });
          await t.press(...keys.map(() => 'Enter'));
          ok((await height()) > before, `"${className}" did not grow`);
          await t.press(...keys.map(() => 'Backspace'));
          same(await height(), before, `height with "${className}"`);
        }
      },
    },
  ],
};
