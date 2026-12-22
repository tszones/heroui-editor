/**
 * Images in unusual places and of unusual shapes.
 * BASE_URL=http://localhost:5423 node tests/e2e/image-place-flow.mjs
 */
import {
  assertFits,
  block,
  box,
  captionText,
  compose,
  documentOf,
  image,
  lanes,
  near,
  paragraph,
  runScenarios,
  saved,
  TOOLBAR,
} from './image-support.mjs';
import { assert, launchBrowser } from './support.mjs';

const editors = (...blocks) => ({
  editors: [{ state: documentOf(...blocks) }],
});
const cell = (...children) =>
  block('tablecell', children, {
    backgroundColor: null,
    colSpan: 1,
    rowSpan: 1,
    headerState: 0,
  });
const table = (...cells) => block('table', [block('tablerow', cells)]);
/** Every image in the saved document, however deep. */
const images = async (page, index) => {
  const found = [];
  const walk = (node) => {
    if (node.type === 'image') found.push(node);
    for (const child of node.children ?? []) walk(child);
  };
  for (const node of await saved(page, index)) walk(node);
  return found;
};
const types = async (page) => (await saved(page)).map((node) => node.type);

const places = {
  columns: (node) =>
    lanes('columns', [node, paragraph('Left')], [paragraph('Right')]),
  toggle: (node) =>
    lanes('collapsible', [paragraph('Summary')], [node, paragraph('Inside')]),
  table: (node) => table(cell(node, paragraph('A')), cell(paragraph('B'))),
};

const scenarios = {
  async 'width, caption and undo work inside columns, toggles and tables'(
    open
  ) {
    for (const [name, place] of Object.entries(places)) {
      const { page, picture, figure } = await open(
        editors(place(image({ displayWidth: 50 })), paragraph('After'))
      );
      await picture.click();
      const outer = await box(figure);
      near((await box(picture)).width, outer.width / 2, 1.5, `${name} at 50%`);
      const grip = page.locator('[data-image-handle=end]');
      await grip.focus();
      await page.keyboard.press('ArrowLeft');
      await page.waitForTimeout(60);
      const [smaller] = await images(page);
      assert(
        smaller.displayWidth < 50,
        `${name}: width ${smaller.displayWidth}`
      );
      near(
        (await box(picture)).width,
        (outer.width * smaller.displayWidth) / 100,
        1.5,
        `${name} after a step`
      );
      await picture.click();
      await page.keyboard.type('Note');
      const [captioned] = await images(page);
      assert(captionText(captioned) === 'Note', `${name}: caption`);
      await page.keyboard.press('Enter');
      await page.keyboard.type('next');
      assert(
        captionText((await images(page))[0]) === 'Note',
        `${name}: Enter leaves the caption`
      );
      await assertFits(page, name);
    }
  },

  async 'a picture put into a list or a table cell keeps the rest'(open) {
    const list = block(
      'list',
      [
        block('listitem', [paragraph('One').children[0]], { value: 1 }),
        block('listitem', [paragraph('Two').children[0]], { value: 2 }),
      ],
      { listType: 'bullet', tag: 'ul', start: 1 }
    );
    const { page, editor } = await open({
      editors: [
        {
          upload: true,
          state: documentOf(list, table(cell(paragraph('Cell')))),
        },
      ],
    });
    const paste = () =>
      editor.evaluate((root) => {
        const data = new DataTransfer();
        data.items.add(
          new File([new Uint8Array(8)], 'a.png', { type: 'image/png' })
        );
        root.dispatchEvent(window.pasteEvent(data));
      });
    await editor.locator('li').first().click();
    await page.keyboard.press('End');
    await paste();
    await page.waitForTimeout(150);
    await editor.locator('td').first().click();
    await page.keyboard.press('End');
    await paste();
    await page.waitForTimeout(150);
    assert((await images(page)).length === 2, 'two images');
    const text = await page.evaluate(() =>
      window.documentIo.exportText(window.editors[0])
    );
    for (const word of ['One', 'Two', 'Cell'])
      assert(text.includes(word), `${word} is still there`);
    const inCell = (await saved(page)).find((node) => node.type === 'table');
    assert(
      JSON.stringify(inCell).includes('"image"'),
      'the second one is in the cell'
    );
  },

  async 'blocks started from a caption go below the image'(open) {
    const { page, figure } = await open(
      editors(image({}, 'Harbour'), paragraph('After'))
    );
    const inCaption = async () => {
      await figure.locator('figcaption p').click();
      await page.keyboard.press('End');
    };
    await inCaption();
    await page.keyboard.type(' /tab');
    await page.waitForTimeout(150);
    assert(
      !(await page.locator('[role=listbox]').isVisible()),
      'no slash menu'
    );
    for (let i = 0; i < 5; i++) await page.keyboard.press('Backspace');
    await page.keyboard.press('Home');
    await page.keyboard.type('# ');
    assert(captionText((await images(page))[0]) === '# Harbour', 'stays text');
    await page.keyboard.press('Control+Alt+2');
    await page.evaluate(() =>
      window.documentIo.insertTable(window.editors[0], 2, 2)
    );
    await page.waitForTimeout(100);
    assert(
      (await types(page)).join() === 'image,table,paragraph',
      `a table goes below: ${await types(page)}`
    );
    assert(
      captionText((await images(page))[0]) === '# Harbour',
      'caption kept'
    );
  },

  async 'pasted blocks become lines of the caption'(open) {
    const { page, figure, editor } = await open(
      editors(image({}, 'Harbour'), paragraph('After'))
    );
    const contents = [
      { 'text/html': '<h2>Title</h2><ul><li><b>one</b></li></ul>' },
      { 'text/plain': '## Title\n\n- **one**' },
    ];
    for (const content of contents) {
      await figure.locator('figcaption p').click();
      await page.keyboard.press('End');
      await page.waitForTimeout(60);
      await editor.evaluate((_root, data) => {
        const transfer = new DataTransfer();
        for (const [type, value] of Object.entries(data))
          transfer.setData(type, value);
        document.activeElement.dispatchEvent(window.pasteEvent(transfer));
      }, content);
      await page.waitForTimeout(80);
      assert((await types(page)).join() === 'image,paragraph', 'no new blocks');
      const { children } = (await images(page))[0].$slots.caption;
      const inside = children
        .map((child) => child.text ?? child.type)
        .join('|');
      assert(inside === 'HarbourTitle|linebreak|one', inside);
      assert(children.at(-1).format === 1, 'bold is kept');
      await page.keyboard.press('Control+z');
    }
  },

  async 'a picture that does not load can still be replaced or removed'(open) {
    const { page, figure, editor } = await open(
      editors(
        paragraph('Before'),
        image({ src: '/picture/missing.png', altText: 'Lost map' }, 'Map'),
        paragraph('After')
      )
    );
    await figure.getByText('Lost map').first().waitFor();
    await figure.locator('[data-image-frame]').click();
    await page.locator(TOOLBAR).waitFor();
    assert(
      (await page.locator('[data-image-handle]').count()) === 0,
      'nothing to resize'
    );
    await page.keyboard.press('Delete');
    assert((await types(page)).join() === 'paragraph,paragraph', 'removed');
    await editor.press('Control+z');
    assert(captionText((await images(page))[0]) === 'Map', 'undo');
  },

  async 'two editors keep to themselves'(open) {
    const state = documentOf(paragraph('Text'), image({ displayWidth: 60 }));
    const { page } = await open({ editors: [{ state }, { state }] });
    const pictures = page.locator('figure img');
    await pictures.nth(0).click();
    await page.locator(TOOLBAR).waitFor();
    await pictures.nth(1).click();
    await page.waitForTimeout(250);
    assert((await page.locator(TOOLBAR).count()) === 1, 'one toolbar');
    await page.keyboard.type('Second');
    const [first] = await images(page, 0);
    const [second] = await images(page, 1);
    assert(captionText(first) === '', 'the first is untouched');
    assert(captionText(second) === 'Second', 'the second has the caption');
  },

  async 'clicking a picture ends a composition first'(open) {
    const { page, picture, editor } = await open(
      editors(paragraph('你好'), image(), paragraph('后文'))
    );
    await editor.locator('p').first().click();
    await page.keyboard.press('End');
    // Chrome commits the open text itself when a mouse button goes down.
    await compose(page, ['z', 'zh', 'zhong'], '中');
    await picture.click();
    await page.waitForTimeout(150);
    await page.keyboard.type('x');
    const [first, node] = await saved(page);
    const text = first.children.map((child) => child.text).join('');
    assert(text === '你好中', `the text: ${text}`);
    assert(captionText(node) === 'x', `caption: ${captionText(node)}`);
  },
};

await runScenarios(launchBrowser, scenarios);
