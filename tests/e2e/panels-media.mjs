/**
 * Image toolbars and upload progress: size, position, description, several
 * files, retry and cancel.
 * BASE_URL=http://localhost:5293 node tests/e2e/panels-media.mjs
 */
import { inText, open, runChecks, until } from './panels-support.mjs';
import { assert } from './support.mjs';

const panel = (page) =>
  page.locator('[data-editor-image-toolbar][data-state=open]');
const picture = '/samples/hills.webp';
const at = (name) => `${picture}?${name}`;
const clean = (errors) => {
  const own = errors.filter((text) => !text.includes('404'));
  assert(own.length === 0, own.join('\n'));
};

const stored = (page) =>
  page.evaluate(() => {
    const { children } = window.fixture.editor.getEditorState().toJSON().root;
    return children.find(({ type }) => type === 'image') ?? {};
  });
const has = (page, check, message) =>
  until(async () => check(await stored(page)), message);

const start = async (browser, id) => {
  const opened = await open(browser, id, 'height=700&image');
  await opened.editor.locator('img').click();
  await panel(opened.page).waitFor();
  return opened;
};

async function bar(browser) {
  const { page, editor, errors } = await start(browser, 'image-bar');
  await page.getByRole('button', { name: '40% of the text width' }).click();
  await has(page, ({ displayWidth }) => displayWidth === 40, 'width');
  await page.getByRole('button', { name: 'Align end' }).click();
  await has(page, ({ align }) => align === 'end', 'position');
  const box = await editor.locator('img').boundingBox();
  const area = await editor.boundingBox();
  assert(box.width < area.width * 0.45, `narrow: ${box.width}`);
  assert(box.x > area.x + area.width / 2, 'at the end');
  // One undo for each change, after one Escape.
  await page.keyboard.press('Alt+F10');
  await page.keyboard.press('Escape');
  await until(() => inText(page), 'back in the text');
  await page.keyboard.press('Control+z');
  await has(
    page,
    ({ align, displayWidth }) => !align && displayWidth === 40,
    'undo position'
  );
  await page.keyboard.press('Control+z');
  await has(page, ({ displayWidth }) => !displayWidth, 'undo width');
  clean(errors);
}

async function corner(browser) {
  const { page, editor, errors } = await start(browser, 'image-corner');
  assert(
    (await panel(page).getAttribute('data-side')) === 'inside',
    'on the picture'
  );
  await page.keyboard.press('Alt+F10');
  await page.keyboard.press('Enter');
  await has(page, ({ displayWidth }) => displayWidth === 100, 'text width');
  const more = page.getByRole('button', { name: 'More image tools' });
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await page.getByRole('menu').waitFor();
  await page.keyboard.press('Escape');
  await until(
    async () => (await page.getByRole('menu').count()) === 0,
    'the menu closes first'
  );
  assert((await panel(page).count()) === 1, 'the buttons stay');
  await more.click();
  await page.getByRole('menuitem', { name: 'Remove image' }).click();
  await until(async () => (await editor.locator('img').count()) === 0, 'gone');
  await until(async () => (await panel(page).count()) === 0, 'closed');
  clean(errors);
}

const pixel = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64'
);

async function details(browser) {
  const { page, editor, errors } = await start(browser, 'image-details');
  const alt = page.getByRole('textbox', { name: 'Alt text' });
  await alt.fill('Boats at dawn');
  // Tab goes from the description to the slider, not out of the card.
  await page.keyboard.press('Tab');
  await has(page, ({ altText }) => altText === 'Boats at dawn', 'description');
  await page.keyboard.press('ArrowLeft');
  await has(page, ({ displayWidth }) => displayWidth === 95, 'slider');
  // The slider follows a width that was set elsewhere.
  await page.evaluate(() =>
    window.fixture.editor.update(() => {
      const { ImageNode } = window.fixture.api;
      const image = window.fixture.editor
        .getEditorState()
        ._nodeMap.values()
        .find((node) => node instanceof ImageNode);
      image.setImage({ displayWidth: 60 });
    })
  );
  await until(
    async () => (await panel(page).getByRole('slider').inputValue()) === '60',
    'the slider follows'
  );
  await page.keyboard.press('ArrowRight');
  await has(page, ({ displayWidth }) => displayWidth === 65, 'from there');
  await page.keyboard.press('Shift+Tab');
  await alt.press('Enter');
  await until(() => inText(page), 'Enter goes back to the text');
  await editor.locator('img').click();
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'new.png', mimeType: 'image/png', buffer: pixel });
  await until(
    () => page.evaluate(() => Boolean(window.uploads['new.png'])),
    'the file is sent'
  );
  await page.evaluate((src) => window.uploads['new.png'].finish(src), at('n'));
  await has(page, ({ src }) => src === at('n'), 'another file');
  await has(page, ({ displayWidth }) => displayWidth === 65, 'keeps its size');
  clean(errors);
}

const drop = (page, names) =>
  page.evaluate(
    async ([files, src]) => {
      const blob = await (await fetch(src)).blob();
      const root = document.querySelector('[aria-label="Fixture"]');
      root.focus();
      const data = new DataTransfer();
      for (const name of files)
        data.items.add(new File([blob], name, { type: 'image/webp' }));
      const line = root.querySelectorAll('p')[1];
      const { x, y } = line.getBoundingClientRect();
      line.dispatchEvent(
        new DragEvent('drop', {
          bubbles: true,
          cancelable: true,
          dataTransfer: data,
          clientX: x + 5,
          clientY: y + 8,
        })
      );
    },
    [names, picture]
  );

const upload = (id) => async (browser) => {
  const { page, editor, errors } = await open(browser, id, 'height=700');
  const area = page.getByRole('region', { name: 'Uploads' });
  const tell = (name, action, value) =>
    page.evaluate(
      ([file, method, input]) => window.uploads[file][method](input),
      [name, action, value]
    );
  const press = (name, which) =>
    area.getByRole('button', { name })[which]().click();
  await drop(page, ['a.png', 'b.png', 'c.png', 'd.png']);
  await area.waitFor();
  await tell('a.png', 'progress', 0.5);
  await tell('b.png', 'finish', at('b'));
  await tell('a.png', 'finish', at('a'));
  await tell('c.png', 'fail');
  await press(/Try again/, 'first');
  await page.waitForTimeout(100);
  await tell('c.png', 'finish', at('c'));
  await until(async () => {
    const sources = await editor
      .locator('img')
      .evaluateAll((all) => all.map((img) => img.getAttribute('src')));
    return ['a', 'b', 'c'].every((name, i) => sources[i] === at(name));
  }, 'the pictures keep the order of the files');
  // A finished file keeps its picture while the others go on.
  const blank = await area
    .locator('img')
    .evaluateAll((all) => all.filter((img) => !img.getAttribute('src')).length);
  assert(blank === 0, `${blank} thumbnails without a picture`);
  await press(/^Cancel/, 'last');
  await until(
    () => page.evaluate(() => window.uploads['d.png'].signal.aborted),
    'cancel stops the request'
  );
  assert((await editor.locator('img').count()) === 3, 'its image goes');
  await until(async () => (await area.count()) === 0, 'the panel leaves');
  clean(errors);
};

await runChecks({
  'image-bar': bar,
  'image-corner': corner,
  'image-details': details,
  'upload-list': upload('upload-list'),
  'upload-line': upload('upload-line'),
  'upload-thumbnails': upload('upload-thumbnails'),
});
