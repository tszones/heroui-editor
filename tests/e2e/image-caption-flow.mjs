/**
 * Captions: typing, Chinese input, and the way in and out with the keyboard.
 * BASE_URL=http://localhost:5423 node tests/e2e/image-caption-flow.mjs
 */
import {
  box,
  captionText,
  compose,
  documentOf,
  image,
  paragraph,
  runScenarios,
  saved,
} from './image-support.mjs';
import { assert, launchBrowser } from './support.mjs';

const editors = (...blocks) => ({
  editors: [{ state: documentOf(...blocks) }],
});
const small = (fields, caption) =>
  image(
    { src: '/picture/300x200-tree.svg', width: 300, height: 200, ...fields },
    caption
  );
const equal = (actual, expected, message) =>
  assert(
    actual === expected,
    `${message}: ${JSON.stringify(actual)} instead of ${JSON.stringify(expected)}`
  );
const texts = async (page) =>
  (await saved(page))
    .map((node) =>
      node.type === 'image'
        ? `[${captionText(node)}]`
        : (node.children ?? []).map((child) => child.text).join('')
    )
    .join('/');
/** `image`, `caption` or `text`: what the caret or selection is in. */
const where = (page) =>
  page.evaluate(() => {
    const editor = window.editors[0];
    const { _selection: selection } = editor.getEditorState();
    if (selection?._nodes) return 'image';
    const { anchorNode } = getSelection();
    const element =
      anchorNode instanceof Element ? anchorNode : anchorNode?.parentElement;
    return element?.closest('figcaption') ? 'caption' : 'text';
  });

const scenarios = {
  async 'typing on a selected image writes its caption'(open) {
    const { page, picture } = await open(
      editors(paragraph('Before'), small({}), paragraph('After'))
    );
    await picture.click();
    await page.keyboard.type('Old harbour, 1998');
    equal(await texts(page), 'Before/[Old harbour, 1998]/After', 'caption');
    equal(await where(page), 'caption', 'caret');
  },

  async 'Chinese input starts and continues a caption'(open) {
    const { page, picture } = await open(
      editors(small({}), paragraph('After'))
    );
    await picture.click();
    await compose(page, ['m', 'ma', 'mat', "ma'tou"], '码头');
    equal(await texts(page), '[码头]/After', 'first word');
    await compose(page, ['q', 'qing', "qing'chen"], '清晨');
    equal(await texts(page), '[码头清晨]/After', 'second word');
    await page.keyboard.press('Control+z');
    await page.keyboard.press('Control+z');
    await page.keyboard.press('Control+z');
    equal(await texts(page), '[]/After', 'undo');
  },

  async 'the placeholder hides during composition'(open) {
    const { page, picture, figure } = await open(
      editors(small({}), paragraph('After'))
    );
    await picture.click();
    await page.waitForTimeout(600);
    await page.getByRole('button', { name: 'Caption' }).click();
    const shown = () =>
      figure.evaluate((element) => {
        const caption = element.querySelector('figcaption');
        const { content, display } = getComputedStyle(caption, '::before');
        return /^(none|"")$/.test(content) || display === 'none' ? '' : content;
      });
    equal(await where(page), 'caption', 'caret');
    equal(await shown(), '"Write a caption"', 'empty');
    await compose(page, ['n', 'ni']);
    equal(await shown(), '', 'composing');
  },

  async 'Enter leaves the caption, Shift+Enter breaks the line'(open) {
    const { page, figure } = await open(
      editors(small({}, 'One'), paragraph('After'))
    );
    await figure.locator('figcaption').click();
    await page.keyboard.press('End');
    await page.keyboard.press('Shift+Enter');
    await page.keyboard.type('Two');
    const [first] = await saved(page);
    equal(
      first.$slots.caption.children.map((child) => child.type).join(),
      'text,linebreak,text',
      'line break'
    );
    await page.keyboard.press('Enter');
    await page.keyboard.type('Next');
    equal(await texts(page), '[OneTwo]/Next/After', 'new paragraph');
  },

  async 'Enter uses the empty line that is already there'(open) {
    const { page, figure } = await open(
      editors(small({}, 'One'), paragraph(''))
    );
    await figure.locator('figcaption').click();
    await page.keyboard.press('Enter');
    await page.keyboard.type('Next');
    equal(await texts(page), '[One]/Next', 'reuses the paragraph');
  },

  async 'Backspace empties the caption and keeps the image'(open) {
    const { page, figure } = await open(
      editors(small({}, 'ab'), paragraph('After'))
    );
    await figure.locator('figcaption').click();
    await page.keyboard.press('End');
    await page.keyboard.press('Backspace');
    await page.keyboard.press('Backspace');
    equal(await where(page), 'caption', 'still in the empty caption');
    await page.keyboard.press('Backspace');
    equal(await where(page), 'image', 'image selected');
    equal((await saved(page))[0].$slots, undefined, 'caption gone');
    // Holding the key repeats it, and must not reach the image.
    await page.keyboard.down('Backspace');
    await page.keyboard.up('Backspace');
    equal(await texts(page), 'After', 'a new press deletes the image');
    await page.keyboard.press('Control+z');
    equal(await texts(page), '[]/After', 'undo brings it back');
  },

  async 'holding Backspace stops at the image'(open) {
    const { page, figure } = await open(
      editors(small({}, 'abc'), paragraph('After'))
    );
    await figure.locator('figcaption').click();
    await page.keyboard.press('End');
    for (let i = 0; i < 12; i++) await page.keyboard.down('Backspace');
    await page.keyboard.up('Backspace');
    equal(await texts(page), '[]/After', 'image stays');
  },

  async 'arrow keys walk through image and caption'(open) {
    const { page, editor } = await open(
      editors(paragraph('Before'), small({}, 'Caption'), paragraph('After'))
    );
    await editor.locator('p').first().click();
    const down = [];
    for (let i = 0; i < 3; i++) {
      await page.keyboard.press('ArrowDown');
      down.push(await where(page));
    }
    equal(down.join(), 'image,caption,text', 'down');
    const up = [];
    for (let i = 0; i < 3; i++) {
      await page.keyboard.press('ArrowUp');
      up.push(await where(page));
    }
    equal(up.join(), 'caption,image,text', 'up');
  },

  async 'no stray caret beside a selected image, no frame on a caption'(open) {
    const { page, picture } = await open(
      editors(paragraph('Before'), small({}, 'Tree'), paragraph('After'))
    );
    const styleOf = (selector, name) =>
      page.locator(selector).evaluate((e, n) => getComputedStyle(e)[n], name);
    const caret = () => styleOf('[data-lexical-editor]', 'caretColor');
    await picture.click();
    await page.waitForTimeout(50);
    equal(await caret(), 'rgba(0, 0, 0, 0)', 'caret with the image selected');
    await page.keyboard.type('!');
    assert((await caret()) !== 'rgba(0, 0, 0, 0)', 'caret in the caption');
    equal(
      await styleOf('figcaption [data-lexical-slot]', 'outlineStyle'),
      'none',
      'frame around the caption'
    );
  },

  async 'left and right leave the caption at its ends'(open) {
    const { page, figure } = await open(
      editors(paragraph('Before'), small({}, 'ab'), paragraph('After'))
    );
    await figure.locator('figcaption').click();
    await page.keyboard.press('Home');
    await page.keyboard.press('ArrowLeft');
    equal(await where(page), 'image', 'left at the start');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('End');
    await page.keyboard.press('ArrowRight');
    equal(await where(page), 'text', 'right at the end');
    await page.keyboard.type('X');
    equal(await texts(page), 'Before/[ab]/XAfter', 'caret below');
  },

  async 'a caption left empty closes, a written one stays'(open) {
    const { page, picture, editor, figure } = await open(
      editors(small({}), paragraph('After'))
    );
    await picture.click();
    await page.waitForTimeout(600);
    await page.getByRole('button', { name: 'Caption' }).click();
    const opened = await box(figure);
    await editor.locator(':scope > p').last().click();
    await page.waitForTimeout(100);
    equal((await saved(page))[0].$slots, undefined, 'closed');
    assert((await box(figure)).height < opened.height, 'space is given back');
    equal(await where(page), 'text', 'click lands in the text');
  },

  async 'a caption keeps formatting and stays one block'(open) {
    const { page, figure } = await open(
      editors(small({}, 'word'), paragraph('After'))
    );
    await figure.locator('figcaption').click();
    await page.keyboard.press('Home');
    await page.keyboard.type('# ');
    await page.keyboard.press('Shift+End');
    await page.keyboard.press('Control+b');
    const caption = (await saved(page))[0].$slots.caption;
    equal(caption.type, 'paragraph', 'no heading in a caption');
    equal(caption.children.at(-1).format, 1, 'bold');
  },

  async 'the text toolbar and links work in a caption'(open) {
    const { page, figure } = await open(
      editors(image({}, 'Harbour'), paragraph('After'))
    );
    await figure.locator('figcaption p').dblclick();
    const bar = page.locator(
      '[data-editor-floating-toolbar][data-state="open"]:not([data-editor-image-toolbar])'
    );
    await bar.getByRole('button', { name: 'Bold', exact: true }).click();
    await page.waitForTimeout(80);
    const caption = async () =>
      (await saved(page))[0].$slots.caption.children[0];
    assert((await caption()).format === 1, 'bold');
    const painted = await page.evaluate(() =>
      [...CSS.highlights.keys()].filter((name) => name.includes('selection'))
    );
    assert(!painted.length, `selection drawn once: ${painted}`);
    await bar.getByRole('button', { name: 'Link', exact: true }).click();
    await page.keyboard.type('example.com');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(100);
    const link = await caption();
    assert(
      link.type === 'link' && link.url === 'https://example.com',
      `link: ${JSON.stringify(link)}`
    );
    assert(link.children[0].text === 'Harbour', 'same text');
  },

  async 'a read-only document shows the caption and takes no typing'(open) {
    const { page, picture, figure } = await open({
      editors: [
        {
          readOnly: true,
          state: documentOf(small({ link: 'https://example.com/a' }, 'Still')),
        },
      ],
    });
    equal(await figure.locator('figcaption').innerText(), 'Still', 'caption');
    const link = figure.locator('a');
    equal(await link.getAttribute('href'), 'https://example.com/a', 'link');
    equal(await link.getAttribute('rel'), 'noopener noreferrer', 'rel');
    await picture.hover();
    equal(await page.locator('[data-image-handle]').count(), 0, 'no handles');
  },
};

await runScenarios(launchBrowser, scenarios);
