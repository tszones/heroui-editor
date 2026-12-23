/**
 * Files that are still uploading: everything already works on the picture.
 * BASE_URL=http://localhost:5423 node tests/e2e/image-upload-flow.mjs
 */
import {
  box,
  captionText,
  documentOf,
  image,
  paragraph,
  runScenarios,
  saved,
  TOOLBAR,
} from './image-support.mjs';
import { assert, launchBrowser } from './support.mjs';

const upload = (...blocks) => ({
  editors: [{ upload: true, state: documentOf(...blocks) }],
});
const handle = (page, side) => page.locator(`[data-image-handle=${side}]`);

/** Pastes generated PNG files, as a screenshot tool or a file manager does. */
const paste = (page, ...sizes) =>
  page.evaluate(async (all) => {
    const data = new DataTransfer();
    for (const [width, height] of all) {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d');
      context.fillStyle = 'teal';
      context.fillRect(0, 0, width, height);
      const blob = await new Promise((done) => canvas.toBlob(done));
      const name = `${width}x${height}.png`;
      data.items.add(new File([blob], name, { type: 'image/png' }));
    }
    document.activeElement.dispatchEvent(window.pasteEvent(data));
  }, sizes);

const finish = (page, index, url) =>
  page.evaluate(([i, value]) => window.uploads[i].resolve(value), [index, url]);
const images = async (page) =>
  (await saved(page)).filter((node) => node.type === 'image');
const caret = async (page, editor) => {
  await editor.locator('p').first().click();
  await page.keyboard.press('End');
};

const scenarios = {
  async 'a pasted file shows at once and is stored when it is done'(open) {
    const { page, editor, picture } = await open(
      upload(paragraph('Before'), paragraph(''))
    );
    await caret(page, editor);
    await paste(page, [640, 360]);
    await picture.waitFor({ state: 'visible' });
    assert((await picture.getAttribute('src')).startsWith('blob:'), 'preview');
    const [pending] = await images(page);
    assert(pending.src.startsWith('data:image/gif'), 'no local address saved');
    await page.getByText('Uploading…').waitFor();
    await finish(page, 0, '/picture/640x360-stored.svg');
    await page.getByText('Uploading…').waitFor({ state: 'detached' });
    const [done] = await images(page);
    assert(done.src === '/picture/640x360-stored.svg', 'address saved');
    assert(done.width === 640 && done.height === 360, 'size saved');
    // Undo removes the picture, not only the address it got later.
    await page.keyboard.press('Control+z');
    assert((await images(page)).length === 0, 'one undo step');
    await page.keyboard.press('Control+y');
    await page.waitForTimeout(100);
    const [again] = await images(page);
    assert(again.src === '/picture/640x360-stored.svg', 'redo keeps it stored');
  },

  async 'a file chosen in the dialog goes straight into the document'(open) {
    const { page, editor, picture } = await open(
      upload(paragraph('Before'), paragraph(''))
    );
    await editor.locator('p').last().click();
    await page.keyboard.type('/image');
    await page.getByRole('option', { name: 'Image' }).first().waitFor();
    await page.keyboard.press('Enter');
    const dialog = page.getByRole('dialog', { name: 'Insert image' });
    await dialog.getByLabel('Alt text').fill(' A hill ');
    const [chooser] = await Promise.all([
      page.waitForEvent('filechooser'),
      dialog.getByRole('button', { name: 'Or choose a file' }).click(),
    ]);
    await chooser.setFiles({
      name: 'hill.svg',
      mimeType: 'image/svg+xml',
      buffer: Buffer.from(
        '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="48"/>'
      ),
    });
    await dialog.waitFor({ state: 'detached' });
    await picture.waitFor();
    assert((await picture.getAttribute('src')).startsWith('blob:'), 'preview');
    await page.getByText('Uploading…').waitFor();
    await finish(page, 0, '/picture/640x480-hill.svg');
    await page.getByText('Uploading…').waitFor({ state: 'detached' });
    const [node] = await images(page);
    assert(node.src === '/picture/640x480-hill.svg', 'address saved');
    assert(node.altText === 'A hill', `alt text: ${node.altText}`);
  },

  async 'the picture never disappears when the stored one takes over'(open) {
    const { page, editor, picture } = await open(upload(paragraph('Before')));
    await caret(page, editor);
    await paste(page, [640, 360]);
    await picture.waitFor({ state: 'visible' });
    await page.waitForTimeout(200);
    const before = await box(picture);
    await page.evaluate(() => {
      window.frames_ = [];
      const note = () => {
        const img = document.querySelector('figure img');
        const { width, height } = img?.getBoundingClientRect() ?? {};
        window.frames_.push([Boolean(img?.complete), width, height]);
        window.watching = requestAnimationFrame(note);
      };
      note();
    });
    await finish(page, 0, '/picture/640x360-stored.svg');
    await page.waitForFunction(
      () =>
        !document.querySelector('figure img')?.src.startsWith('blob:') &&
        window.frames_.length > 20
    );
    const frames = await page.evaluate(() => window.frames_);
    for (const [complete, width, height] of frames) {
      assert(complete, 'always a loaded picture');
      assert(width === before.width && height === before.height, 'same size');
    }
  },

  async 'resizing, captioning and typing go on during the upload'(open) {
    const { page, editor, picture } = await open(
      upload(paragraph('Before'), paragraph('After'))
    );
    await caret(page, editor);
    await paste(page, [1600, 900]);
    await picture.waitFor({ state: 'visible' });
    await picture.click();
    await page.keyboard.type('Still uploading');
    const [captioned] = await images(page);
    assert(captionText(captioned) === 'Still uploading', 'caption');
    const grip = await box(handle(page, 'end'));
    const y = grip.top + grip.height / 2;
    await page.mouse.move(grip.left + 8, y);
    await page.mouse.down();
    await page.mouse.move(grip.left - 120, y, { steps: 6 });
    const during = await box(picture);
    // The file is done in the middle of the drag.
    await finish(page, 0, '/picture/1600x900-stored.svg');
    await page.waitForTimeout(400);
    const after = await box(picture);
    assert(after.width === during.width, 'the drag is not disturbed');
    await page.mouse.move(grip.left - 160, y, { steps: 4 });
    const last = await box(picture);
    await page.mouse.up();
    await page.waitForTimeout(100);
    const [node] = await images(page);
    assert(node.src === '/picture/1600x900-stored.svg', 'stored');
    assert(captionText(node) === 'Still uploading', 'caption kept');
    assert((await box(picture)).width === last.width, 'width kept');
  },

  async 'progress shows on the image and in a list of uploads'(open) {
    const { page, editor } = await open(upload(paragraph('')));
    await caret(page, editor);
    await paste(page, [640, 360], [320, 200]);
    await page.getByText('Uploading…').first().waitFor();
    const list = () =>
      page.evaluate(() =>
        window.uploadList.items.map(({ name, status, progress }) => ({
          name,
          status,
          progress,
        }))
      );
    assert(!(await page.getByText('%').count()), 'nothing until it is known');
    await page.evaluate(() => window.uploads[0].progress(0.426));
    await page.getByText('43%').waitFor();
    const running = await list();
    assert(
      running.map(({ progress }) => progress).join() === '0.43,' &&
        running.map(({ name }) => name).join() === '640x360.png,320x200.png',
      JSON.stringify(running)
    );
    await finish(page, 0, '/picture/640x360-done.svg');
    await page.getByText('43%').waitFor({ state: 'detached' });
    assert(
      (await list()).map(({ status }) => status).join() === 'done,uploading',
      'one done, one running'
    );
    // Taking a finished upload off the list leaves its picture alone.
    await page.evaluate(() => {
      const { items, dismiss } = window.uploadList;
      dismiss(items[0].key);
    });
    await page.waitForTimeout(50);
    assert((await list()).map(({ name }) => name).join() === '320x200.png');
    assert((await images(page)).length === 2, 'both pictures stay');
  },

  async 'a failed upload can be tried again or removed'(open) {
    const { page, editor, picture } = await open(upload(paragraph('Before')));
    await caret(page, editor);
    await paste(page, [400, 300]);
    await picture.waitFor({ state: 'visible' });
    await page.evaluate(() => window.uploads[0].reject(new Error('offline')));
    await page.getByRole('alert').getByText('Upload failed').waitFor();
    assert(await picture.isVisible(), 'the picture is still there');
    await page.getByRole('button', { name: 'Try again' }).click();
    await page.waitForFunction(() => window.uploads.length === 2);
    await page.evaluate(() => window.uploads[1].reject(new Error('offline')));
    await page.getByRole('alert').waitFor();
    await page.evaluate(() => {
      const { items, retry } = window.uploadList;
      retry(items[0].key);
    });
    await page.waitForFunction(() => window.uploads.length === 3);
    await page.evaluate(() => window.uploads[2].reject(new Error('offline')));
    await page
      .getByRole('alert')
      .getByRole('button', { name: 'Remove image' })
      .click();
    assert((await images(page)).length === 0, 'removed');
    const left = await page.evaluate(() => window.uploadList.items.length);
    assert(left === 0, 'nothing left in the list');
  },

  async 'deleting the image stops its upload, undo starts it again'(open) {
    const { page, editor, picture } = await open(
      upload(paragraph('Before'), paragraph('After'))
    );
    await caret(page, editor);
    await paste(page, [400, 300]);
    await picture.click();
    await page.keyboard.press('Backspace');
    await page.waitForTimeout(50);
    assert(
      await page.evaluate(() => window.uploads[0].signal.aborted),
      'aborted'
    );
    await page.keyboard.press('Control+z');
    await page.waitForFunction(() => window.uploads.length === 2);
    await finish(page, 1, '/picture/400x300-again.svg');
    await page.waitForTimeout(300);
    assert(
      (await images(page))[0].src === '/picture/400x300-again.svg',
      'stored after undo'
    );
  },

  async 'several files keep their order'(open) {
    const { page, editor } = await open(
      upload(paragraph('Before'), paragraph('After'))
    );
    await caret(page, editor);
    await paste(page, [300, 200], [310, 200], [320, 200]);
    await page.waitForFunction(() => window.uploads.length === 3);
    for (const index of [2, 0, 1])
      await finish(page, index, `/picture/${300 + index * 10}x200-n.svg`);
    await page.waitForTimeout(500);
    const types = (await saved(page)).map((node) => node.type).join();
    assert(types === 'paragraph,image,image,image,paragraph', types);
    const widths = (await images(page)).map((node) => node.width).join();
    assert(widths === '300,310,320', widths);
  },

  async 'a new file for an image keeps everything else'(open) {
    const { page, picture } = await open(
      upload(
        image(
          { displayWidth: 50, align: 'center', link: 'https://example.com/' },
          'Kept'
        ),
        paragraph('After')
      )
    );
    await picture.click();
    await page.locator(TOOLBAR).waitFor();
    await page.getByRole('button', { name: 'Replace' }).click();
    await page.locator(`${TOOLBAR} input[type=file]`).setInputFiles({
      name: 'new.png',
      mimeType: 'image/png',
      buffer: Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
        'base64'
      ),
    });
    await page.waitForFunction(() => window.uploads.length === 1);
    assert((await images(page))[0].src.includes('sea'), 'old one until then');
    await finish(page, 0, '/picture/900x900-new.svg');
    await page.waitForTimeout(400);
    const [node] = await images(page);
    assert(node.src === '/picture/900x900-new.svg', 'replaced');
    assert(node.width === 900 && node.height === 900, 'new size');
    assert(node.displayWidth === 50 && node.align === 'center', 'layout');
    assert(node.link === 'https://example.com/', 'link');
    assert(captionText(node) === 'Kept', 'caption');
    await page.keyboard.press('Control+z');
    await page.waitForTimeout(100);
    assert((await images(page))[0].src.includes('sea'), 'undo goes back');
  },

  async 'a document saved during an upload says it did not finish'(open) {
    const { page, figure, editor } = await open(upload(paragraph('Before')));
    await caret(page, editor);
    await paste(page, [400, 300]);
    await figure.locator('img').waitFor();
    const state = documentOf(...(await saved(page)));
    const again = await open({ editors: [{ state }] });
    await again.figure.getByText('Upload did not finish').first().waitFor();
    const shown = await again.figure.innerText();
    assert(!shown.includes('data:'), 'no data address on screen');
  },
};

await runScenarios(launchBrowser, scenarios);
