import { ok, same } from '../editor-page.mjs';
import { focused, listen, said, walk } from '../screen-reader.mjs';

const text = 'textbox Document';
const styles = [
  { block: 'quote', id: 'line', label: 'Line', className: 'border-s-4 ps-4' },
  {
    block: 'quote',
    id: 'card',
    label: 'Card',
    className: 'rounded-xl border border-separator bg-surface px-5 py-4',
  },
];
const scene = {
  props: {
    comments: true,
    commentAuthor: 'Mina',
    blockHandle: true,
    blockStyles: { quote: styles },
  },
  panel: 'comments',
  exports: true,
};

/** Opens the menu of the table or the block, searches and picks the result. */
async function choose(t, words, ...announced) {
  await t.press(`${t.mod}+/`);
  same(await focused(t), 'textbox Search actions', `menu for ${words}`);
  await t.type(words);
  await said(t);
  await t.press('Enter');
  await t.page.getByRole('menu').waitFor({ state: 'hidden' });
  await heard(t, ...announced);
  same(await focused(t), text, `focus after ${words}`);
}

/** Announcements wait a moment, so that the last one of a burst is read. */
async function heard(t, ...lines) {
  for (const line of lines)
    await t.page
      .waitForFunction((wanted) => window.announced.includes(wanted), line)
      .catch(async () => {
        throw new Error(`"${line}" was not announced: ${await said(t)}`);
      });
  await said(t);
}

async function writeText(t) {
  await t.note('标题、加粗、链接');
  same(
    await walk(t, 'Tab', 'Tab'),
    ['button Block type: Text', text],
    'from the top of the page'
  );
  await t.type('# Harbour day');
  await heard(t, 'Changed to Heading 1');
  await t.press('Enter');
  await t.type('The boats leave two cities at dawn');
  await t.press('Control+Shift+ArrowLeft', `${t.mod}+b`);
  await heard(t, 'Bold on');
  await t.press('ArrowLeft', 'Control+ArrowLeft', 'Control+ArrowLeft');
  await t.press('Control+Shift+ArrowLeft', `${t.mod}+k`);
  same(await focused(t), 'textbox Link URL', 'link field');
  await t.type('heroui.com');
  await t.press('Enter');
  await heard(t, 'Link inserted');
  same(await focused(t), text, 'after the link');
  await t.press('End', `${t.mod}+b`, 'Enter');
}

async function writeTable(t) {
  await t.note('插入和修改表格');
  await t.type('/table');
  await t.press('Enter');
  await heard(t, 'Table inserted');
  for (const cell of ['Boat', 'Port', 'Time', 'Alma', 'Oslo', 'Dawn']) {
    await t.type(cell);
    if (cell !== 'Dawn') await t.press('Tab');
  }
  await choose(t, 'row below', 'Insert row below: done');
  await choose(t, 'delete row', 'Delete row: done');
  await choose(t, 'column right', 'Insert column right: done');
  await choose(t, 'delete column', 'Delete column: done');
  await t.press('Shift+ArrowLeft');
  await heard(t, 'Selected cells: 1 by 2');
  await choose(t, 'merge', 'Merged cells: 1 by 2');
}

/** From the last row of the table to the text below it. */
async function leaveTable(t) {
  for (let row = 0; row < 4; row++) {
    const inside = await t.page.evaluate(() =>
      Boolean(getSelection().anchorNode?.parentElement?.closest('table'))
    );
    if (!inside) return;
    await t.press('ArrowDown');
  }
  throw new Error('Arrow Down does not leave the table');
}

async function moveAndStyle(t) {
  await t.note('选中整块、移动、换款式');
  await t.type('> Bring a warm coat');
  await heard(t, 'Changed to Quote');
  await t.press('Escape');
  await heard(t, 'Quote selected: Bring a warm coat');
  await t.press('Control+Shift+ArrowUp');
  await heard(t, 'Moved to 3 of 4');
  await t.press('Enter', 'Alt+F10');
  same(await focused(t), 'radio Line', 'styles of the quote');
  await t.press('ArrowRight', 'Space');
  same(await walk(t, 'Escape'), [text], 'after the styles');
  await t.press(`${t.mod}+End`);
}

async function addImage(t) {
  await t.note('图片大小和图注');
  // The end of the document is the last cell in Firefox.
  await leaveTable(t);
  await t.type('/image');
  await t.press('Enter');
  same(await focused(t), 'textbox Image URL', 'image dialog');
  await t.type('/photo.png');
  await t.press('Tab');
  await t.type('A harbour');
  await t.press('Enter');
  await heard(t, 'Image inserted');
  await t.press('ArrowUp');
  await heard(t, 'Image selected: A harbour');
  // The controls load with the first image that is selected.
  await t.page.locator('[data-image-handle]').first().waitFor();
  const [slider] = await walk(t, 'Tab');
  same(slider, 'slider Image width', 'Tab on an image');
  await t.press('Home', 'PageUp', 'PageUp');
  same(await walk(t, 'Escape'), [text], 'after the width');
  await t.type('At');
  same(await focused(t), 'textbox Caption', 'caption');
  // Undo closes the caption, and must not take the focus with it.
  await t.press(`${t.mod}+z`);
  if ((await focused(t)) === 'textbox Caption') await t.press(`${t.mod}+z`);
  same(await focused(t), text, 'after undo');
  await t.type('At noon');
  await t.press('Enter');
  await t.type('See both cities');
}

async function replaceWords(t) {
  await t.note('查找和替换');
  // The search starts at the caret.
  await t.press(`${t.mod}+Home`, `${t.mod}+h`);
  same(await focused(t), 'textbox Find', 'find bar');
  await t.type('cities');
  await heard(t, '1 of 2');
  await t.page.getByRole('textbox', { name: 'Replace with' }).waitFor();
  for (let stop = 0; stop < 8; stop++) {
    if ((await focused(t)) === 'textbox Replace with') break;
    await t.press('Tab');
  }
  await t.type('towns');
  same(
    await walk(t, 'Tab', 'Tab'),
    ['button Replace', 'button Replace all'],
    'the buttons beside it'
  );
  await t.press('Enter');
  await heard(t, 'Replaced: 2. No matches');
  same(await walk(t, 'Escape'), [text], 'after find and replace');
}

async function comment(t) {
  await t.note('评论');
  await t.press(`${t.mod}+End`, 'Control+Shift+ArrowLeft');
  await t.toolbar.getByRole('button', { name: 'Comment' }).waitFor();
  await t.press('Alt+F10');
  for (let stop = 0; stop < 16; stop++) {
    if ((await focused(t)) === 'button Comment') break;
    await t.press('ArrowRight');
  }
  await t.press('Enter');
  same(await focused(t), 'textbox Write a comment', 'comment field');
  await t.type('Which two?');
  await t.press('Enter');
  await heard(t, 'Comment inserted');
  same(await focused(t), text, 'after the comment');
}

/** The page's own button, after the comments beside the document. */
async function exportIt(t) {
  await t.note('导出');
  for (let stop = 0; stop < 16; stop++) {
    if ((await focused(t)) === 'button Export as Markdown') break;
    await t.press('Tab');
  }
  await t.press('Enter');
  return t.page.getByRole('textbox', { name: 'Plain text' }).inputValue();
}

const written = [
  '# Harbour day',
  '',
  'The boats leave [two ](https://heroui.com)towns at **dawn**',
  '',
  '> Bring a warm coat',
];

export const writeDocument = {
  id: 'write-document',
  title: '只用键盘写完一篇文档',
  tests: [
    {
      id: 'whole',
      title:
        '标题、加粗、链接、表格、移动、款式、图片、替换、评论、导出，不碰鼠标',
      only: (browser) => !browser.touch,
      // About 250 keys, one after the other.
      limit: 100_000,
      skip: (browser) =>
        browser.apple ? 'WebKit 默认不让 Tab 停在按钮上' : undefined,
      async run(t) {
        await t.open(scene);
        await listen(t);
        await writeText(t);
        await writeTable(t);
        await leaveTable(t);
        await moveAndStyle(t);
        await addImage(t);
        await replaceWords(t);
        await comment(t);
        const markdown = await exportIt(t);
        same(markdown.split('\n').slice(0, 5), written, 'export');
        ok(/Alma/.test(markdown), 'the table is missing');
        ok(/!\[A harbour\]\(\/photo\.png/.test(markdown), 'no image');
        ok(/See both towns/.test(markdown), 'the last line is missing');
      },
    },
  ],
};
