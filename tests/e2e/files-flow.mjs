/**
 * Video and file blocks: picker, drop, progress, failure, network loss, undo.
 * BASE_URL=http://localhost:5433 node tests/e2e/files-flow.mjs
 */
import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { assert, launchBrowser, trackErrors } from './support.mjs';

const base = process.env.BASE_URL ?? 'http://127.0.0.1:5273';
const shots = process.env.SHOTS;
if (shots) mkdirSync(shots, { recursive: true });
const fixture =
  '/@fs' + fileURLToPath(new URL('./files-fixture.html', import.meta.url));
const clip = readFileSync(
  new URL('../fixtures/files/demo.mp4', import.meta.url)
);
const pdf = {
  name: 'Quarterly plan.pdf',
  mimeType: 'application/pdf',
  buffer: Buffer.alloc(48213, 'a'),
};
const mp4 = { name: 'demo.mp4', mimeType: 'video/mp4', buffer: clip };

/** Holds each upload until the test answers it. */
async function openFixture(browser, query = '', options = {}) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    ...options,
  });
  const page = await context.newPage();
  page.setDefaultTimeout(6_000);
  // Playwright intercepts pickers only while someone listens. Start before the
  // first key press, or a busy machine loses the picker.
  page.on('filechooser', () => {});
  const errors = trackErrors(page);
  const waiting = [];
  await page.route('**/fixture-upload?*', (route) => waiting.push(route));
  await page.route('**/fixture-files/**', (route) => {
    const video = route.request().url().endsWith('.mp4');
    return route.fulfill({
      contentType: video ? 'video/mp4' : 'application/octet-stream',
      body: video ? clip : 'file',
    });
  });
  await page.goto(`${base}${fixture}?${query}`);
  const editor = page.locator('[contenteditable]').first();
  // The first page waits for the dev server to compile.
  await editor.waitFor({ timeout: 45_000 });
  await page.waitForTimeout(500);
  const answer = async (status = 200) => {
    for (let i = 0; i < 50 && !waiting.length; i++)
      await page.waitForTimeout(50);
    const route = waiting.shift();
    assert(route, 'an upload request is waiting');
    const name = new URL(route.request().url()).searchParams.get('name');
    await route.fulfill({
      status,
      contentType: 'application/json',
      body: JSON.stringify({ url: `/fixture-files/${encodeURI(name)}` }),
    });
  };
  const state = () => page.evaluate(() => window.fixture.state());
  const shot = async (name) =>
    shots && page.screenshot({ path: `${shots}/${name}.png` });
  return { context, page, editor, errors, waiting, answer, state, shot };
}

async function insert({ page, editor }, query, option, files) {
  // Not a click: the middle of the editor may be the block from before.
  await editor.focus();
  await page.waitForTimeout(80);
  await page.keyboard.press('Control+End');
  await page.keyboard.type(`/${query}`);
  await page.getByRole('option', { name: option }).waitFor();
  const chooser = page.waitForEvent('filechooser');
  await page.keyboard.press('Enter');
  await (await chooser).setFiles(files);
}

const kinds = async (state) => (await state()).map(({ type }) => type).join();

async function videoAndFile(t) {
  const { page, state, answer, shot } = t;
  await insert(t, 'video', 'Video', mp4);
  const card = page.getByRole('progressbar');
  await card.waitFor();
  assert(
    (await page.evaluate(() => window.fixture.pending())) === 1,
    'pending'
  );
  await answer();
  const video = page.locator('video');
  await video.waitFor();
  await page.waitForFunction(
    () => document.querySelector('video').readyState >= 1
  );
  const [node] = await state();
  assert(
    node.src === '/fixture-files/demo.mp4' && node.width === 320,
    `video saved: ${JSON.stringify(node)}`
  );
  await insert(t, 'file', 'File', pdf);
  await answer();
  await page.getByRole('link', { name: /Quarterly plan\.pdf 47 KB/ }).waitFor();
  assert(
    (await kinds(state)) === 'video,attachment,paragraph',
    `order: ${await kinds(state)}`
  );
  await video.hover();
  await page.getByRole('button', { name: 'Video width: 100%' }).click();
  await page.getByRole('menuitemradio', { name: '50%' }).click();
  const share = await video.evaluate(
    (element) =>
      element.getBoundingClientRect().width /
      element.closest('figure').getBoundingClientRect().width
  );
  assert(Math.abs(share - 0.5) < 0.02, `half width: ${share}`);
  await shot('video-and-file');
  await page.keyboard.press('Control+z');
  await page.waitForTimeout(100);
  assert(!(await state())[0].displayWidth, 'one undo restores the width');
  await page.keyboard.press('Control+Shift+z');
  await page.waitForTimeout(100);
}

async function surviveReload({ page, state }) {
  const before = await state();
  const html = await page.evaluate(() => window.fixture.html());
  await page.reload();
  await page.getByRole('link', { name: /Quarterly plan/ }).waitFor();
  assert(
    JSON.stringify(await state()) === JSON.stringify(before),
    'reload keeps the document'
  );
  await page.evaluate((source) => window.fixture.load(source), html);
  await page.waitForTimeout(200);
  const again = (await state()).filter(({ type }) => type !== 'paragraph');
  const blocks = before.filter(({ type }) => type !== 'paragraph');
  assert(
    JSON.stringify(again) === JSON.stringify(blocks),
    `HTML round trip: ${JSON.stringify(again)} from ${html}`
  );
}

async function failures(t) {
  const { page, state, answer, shot, context, waiting } = t;
  await insert(t, 'file', 'File', pdf);
  await answer(500);
  await page.getByRole('alert').getByText('Upload failed.').waitFor();
  await shot('failed');
  await page.getByRole('button', { name: 'Try again' }).click();
  await answer();
  await page.getByRole('link', { name: /Quarterly plan/ }).waitFor();

  await insert(t, 'file', 'File', { ...pdf, name: 'offline.pdf' });
  for (let i = 0; i < 40 && !waiting.length; i++) await page.waitForTimeout(50);
  await context.setOffline(true);
  await waiting.shift().abort('internetdisconnected');
  await page.getByRole('alert').getByText("You're offline").waitFor();
  await shot('offline');
  await context.setOffline(false);
  await answer();
  await page.getByRole('link', { name: /offline\.pdf/ }).waitFor();

  await insert(t, 'file', 'File', { ...pdf, name: 'cancelled.pdf' });
  await page.getByRole('button', { name: 'Cancel upload' }).click();
  await page.waitForTimeout(150);
  assert(
    !(await state()).some(({ name }) => name === 'cancelled.pdf'),
    'cancel removes the block'
  );
  assert((await page.getByRole('progressbar').count()) === 0, 'no progress');
}

async function undoDuringUpload(t) {
  const { page, state, answer } = t;
  await insert(t, 'file', 'File', { ...pdf, name: 'late.pdf' });
  await page.keyboard.type('typed while uploading');
  await answer();
  await page.getByRole('link', { name: /late\.pdf/ }).waitFor();
  assert(
    await page.evaluate(() =>
      document.activeElement?.hasAttribute('contenteditable')
    ),
    'typing keeps the focus'
  );
  await page.keyboard.type(' and after');
  const text = JSON.stringify(await state());
  assert(text.includes('typed while uploading and after'), 'caret stays');
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Control+z');
    await page.waitForTimeout(60);
    const file = (await state()).find(({ name }) => name === 'late.pdf');
    if (!file) break;
    assert(file.src && !file.upload, `address survives undo ${i}`);
  }
  const left = (await state()).some(({ name }) => name === 'late.pdf');
  assert(!left, 'undo reaches the time before the file');
}

async function keyboardOnly(t) {
  const { page, state, answer } = t;
  await insert(t, 'file', 'File', pdf);
  await answer();
  await page.getByRole('link', { name: /Quarterly/ }).waitFor();
  await page.keyboard.press('ArrowUp');
  await page.locator('figure [data-selected]').waitFor();
  await page.keyboard.press('Tab');
  // The link, or in Firefox, which skips links in editable content, a button.
  const focused = await page.evaluate(() => {
    const { activeElement } = document;
    return activeElement?.closest('figure') ? activeElement.tagName : 'outside';
  });
  assert(/^(A|BUTTON)$/.test(focused), `Tab enters the file: ${focused}`);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(80);
  await page.keyboard.press('Backspace');
  await page.waitForTimeout(80);
  assert(!(await kinds(state)).includes('attachment'), 'Backspace removes it');
}

async function dropped(t) {
  const { page, editor, state, answer } = t;
  await editor.click();
  const data = await page.evaluateHandle(() => {
    const transfer = new DataTransfer();
    transfer.items.add(new File(['a'], 'one.zip', { type: 'application/zip' }));
    transfer.items.add(new File(['b'], 'two.txt', { type: 'text/plain' }));
    return transfer;
  });
  await editor.dispatchEvent('drop', { dataTransfer: data });
  await answer();
  await answer();
  await page.getByRole('link', { name: /two\.txt/ }).waitFor();
  const names = (await state()).map(({ name }) => name).filter(Boolean);
  assert(names.join() === 'one.zip,two.txt', `drop order: ${names}`);
}

/** Both uploads listen for drops, and neither may lose a file. */
async function droppedWithImages(t) {
  const { page, editor, state, answer } = t;
  const drop = async (...files) => {
    const data = await page.evaluateHandle((list) => {
      const transfer = new DataTransfer();
      for (const [name, type] of list)
        transfer.items.add(new File(['a'], name, { type }));
      return transfer;
    }, files);
    await editor.dispatchEvent('drop', { dataTransfer: data });
    for (const _ of files) await answer();
  };
  await editor.click();
  await drop(['photo.png', 'image/png'], ['plan.pdf', 'application/pdf']);
  await page.getByRole('link', { name: /plan\.pdf/ }).waitFor();
  const names = (await state()).map(({ name }) => name).filter(Boolean);
  assert(names.join() === 'photo.png,plan.pdf', `mixed drop: ${names}`);
  await drop(['alone.png', 'image/png']);
  await page.waitForFunction(() =>
    window.fixture.state().some(({ src }) => src?.endsWith('alone.png'))
  );
  const alone = (await state()).find(({ src }) => src?.endsWith('alone.png'));
  assert(alone.type === 'image', `a picture stays a picture: ${alone.type}`);
}

async function withoutUploader({ page, editor }) {
  const chunks = await page.evaluate(() =>
    performance
      .getEntriesByType('resource')
      .map(({ name }) => name)
      .filter((name) =>
        /file-uploads|file-view|video-view|upload-card/.test(name)
      )
  );
  assert(chunks.length === 0, `nothing extra is downloaded: ${chunks}`);
  await editor.click();
  await page.keyboard.type('/');
  await page.getByRole('option', { name: 'Table' }).waitFor();
  assert(
    (await page.getByRole('option', { name: /^(Video|File)/ }).count()) === 0,
    'no upload items without uploadFile'
  );
}

async function onPhone(t) {
  const { page, state, answer, shot } = t;
  await insert(t, 'video', 'Video', mp4);
  await answer();
  const video = page.locator('video');
  await video.waitFor();
  await insert(t, 'file', 'File', {
    ...pdf,
    name: 'A-very-long-file-name-without-any-spaces-2026-12-22-final.pdf',
  });
  await answer();
  await page.getByRole('link', { name: /final\.pdf/ }).waitFor();
  const width = page.getByRole('button', { name: /^Video width/ });
  await width.tap();
  await page.getByRole('menuitemradio', { name: '75%' }).tap();
  await page.waitForTimeout(200);
  const [node] = await state();
  assert(node.displayWidth === 75, `width by touch: ${JSON.stringify(node)}`);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - innerWidth
  );
  assert(overflow <= 0, `no sideways scroll: ${overflow}`);
  await shot('phone');
}

const phone = {
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
};

const only = process.env.ONLY;
const all = [
  ['video and file', '', [videoAndFile, surviveReload]],
  ['failures', '', [failures]],
  ['undo during upload', '', [undoDuringUpload]],
  ['keyboard', '', [keyboardOnly]],
  ['drop', '', [dropped]],
  ['drop with images', 'images', [droppedWithImages]],
  ['without uploadFile', 'plain', [withoutUploader]],
  ['phone', '', [onPhone], phone],
];

const browser = await launchBrowser();
await (await openFixture(browser)).context.close();
let failed = 0;
await Promise.all(
  all
    .filter(([name]) => !only || name === only)
    .map(async ([name, query, steps, options]) => {
      let t;
      try {
        t = await openFixture(browser, query, options);
        for (const step of steps) await step(t);
        const errors = t.errors.filter(
          (text) => !/Failed to load resource/.test(text)
        );
        assert(errors.length === 0, `console: ${errors.join('\n')}`);
        console.log('ok', name);
      } catch (error) {
        failed++;
        console.log('FAIL', name, String(error).slice(0, 900));
        await t?.shot(`fail-${name.replaceAll(' ', '-')}`);
      }
      await t?.context.close();
    })
);
await browser.close();
process.exit(failed ? 1 : 0);
