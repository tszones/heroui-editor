/**
 * Word documents in the editor: chosen from the menu, dropped and pasted, what
 * the writer is told, and undo. Starts nothing itself: run `bun run dev` first.
 *
 *   BASE_URL=http://127.0.0.1:5273 BROWSER=firefox bun tests/e2e/word-files.mjs
 */
import assert from 'node:assert/strict';
import { docx, p, picture, png, r, style, styled } from '../docx-files.ts';
import {
  open as openPage,
  page,
  run,
  until as soon,
  types,
} from './defined-block-support.mjs';

const open = (query = '') => openPage(query, 'word-files');
const text = () =>
  page.evaluate(() => window.tools.exportText(window.editor).trim());
/** The reader is downloaded with the first file, slowly on a busy machine. */
async function until(check, message) {
  const end = Date.now() + Number(process.env.WAIT ?? 15_000);
  while (Date.now() < end) {
    if (await check()) return;
    await page.waitForTimeout(100);
  }
  await soon(check, message);
}
const shows = (part) =>
  until(async () => (await text()).includes(part), `no "${part}"`);
const undo = () => page.keyboard.press('ControlOrMeta+z');

const report = docx({
  body:
    styled('h', 'Report') +
    p(r('First ') + r('bold', '<w:b/>')) +
    p(picture('pic', 100, 50, 'Plan')) +
    '<w:tbl><w:tr><w:tc><w:p/></w:tc><w:tc><w:p/></w:tc></w:tr></w:tbl>',
  styles: style('h', 'heading 1'),
  relations: [['pic', 'image', 'media/plan.png']],
  files: { 'word/media/plan.png': png },
});
const base64 = (bytes) => Buffer.from(bytes).toString('base64');
const file = (name, bytes = report, type = '') => ({
  name,
  type,
  data: base64(bytes),
});

/** Sends the event a browser sends, with real files in it. */
async function send(kind, files, at) {
  const box = await page.locator('[contenteditable="true"]').boundingBox();
  await page.evaluate(
    ([kind, files, x, y]) => {
      const transfer = new DataTransfer();
      for (const { name, type, data } of files) {
        const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
        transfer.items.add(new File([bytes], name, { type }));
      }
      const target =
        document.elementFromPoint(x, y)?.closest('p, h1, [contenteditable]') ??
        document.querySelector('[role="textbox"]');
      const init = { bubbles: true, cancelable: true, clientX: x, clientY: y };
      const event =
        kind === 'drop'
          ? new DragEvent('drop', { ...init, dataTransfer: transfer })
          : new ClipboardEvent('paste', init);
      // Firefox drops the data handed to the constructor.
      if (kind === 'paste')
        Object.defineProperty(event, 'clipboardData', { value: transfer });
      target.dispatchEvent(event);
    },
    [kind, files, at?.x ?? box.x + 60, at?.y ?? box.y + 30]
  );
}

async function checkDropIntoEmpty() {
  await open();
  await send('drop', [file('report.docx')]);
  await shows('First bold');
  assert.deepEqual((await types()).slice(0, 4), [
    'heading',
    'paragraph',
    'image',
    'table',
  ]);
  const opened = await page.evaluate(() => window.tools.opened);
  assert.equal(opened[0].file, 'report.docx');
  await until(
    async () => !(await page.getByRole('status').allTextContents()).join(''),
    'the notice stays'
  );
  await undo();
  await until(async () => (await text()) === '', 'one undo is not enough');
}

/** The rest of the text stays, and the blocks go where they were dropped. */
async function checkDropBetween() {
  await open();
  await page.keyboard.type('Above');
  await page.keyboard.press('Enter');
  await page.keyboard.type('Below');
  const line = await page.getByText('Above').boundingBox();
  await send('drop', [file('report.docx')], {
    x: line.x + line.width - 1,
    y: line.y + line.height / 2,
  });
  await shows('First bold');
  const lines = (await text()).split('\n').filter(Boolean);
  assert.equal(lines[0], 'Above');
  assert.equal(lines[1], 'Report');
  assert.equal(lines.at(-1), 'Below');
  await undo();
  await until(
    async () => (await text()).replace(/\s+/g, ' ') === 'Above Below',
    'undo took too much or too little'
  );
}

async function checkMenu() {
  await open();
  await page.keyboard.type('Intro');
  await page.keyboard.press('Enter');
  await page.keyboard.type('/word');
  const chooser = page.waitForEvent('filechooser');
  await page
    .getByRole('option', { name: /Word document/ })
    .first()
    .waitFor();
  await page.keyboard.press('Enter');
  await (await chooser).setFiles({
    name: 'report.docx',
    mimeType: '',
    buffer: Buffer.from(report),
  });
  await shows('First bold');
  assert.match(await text(), /^Intro\s+Report/);
  assert.doesNotMatch(await text(), /\/word/);
  await page.keyboard.type('After');
  await shows('After');
}

async function checkPaste() {
  await open();
  await send('paste', [file('report.docx')]);
  await shows('First bold');
}

/** Each kind of bad file has a sentence, and nothing in the text changes. */
async function checkProblems() {
  await open();
  await page.keyboard.type('Kept');
  const broken = report.slice(0, report.length - 200);
  const old = new Uint8Array(600);
  old.set([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
  old.set(Buffer.from('WordDocument', 'utf16le'), 512);
  const locked = new Uint8Array(old);
  locked.set(Buffer.from('EncryptedPackage', 'utf16le'), 520);
  for (const [name, bytes, words] of [
    ['broken.docx', broken, /damaged/],
    ['old.doc', old, /old Word document/],
    ['locked.docx', locked, /password/],
    ['notes.docx', Buffer.from('hello'), /not a Word document/],
  ]) {
    await send('drop', [file(name, bytes)]);
    const alert = page.getByRole('alert');
    await until(
      async () => words.test((await alert.allTextContents()).join()),
      `no words for ${name}`
    );
    await page.getByRole('button', { name: 'Close' }).click();
    await alert.waitFor({ state: 'detached' });
  }
  assert.equal(await text(), 'Kept');
}

/** Pictures go where the pictures of the editor go. */
async function checkUploads() {
  await open('?uploads');
  // The part that stores files is a download of its own.
  await page.waitForLoadState('networkidle');
  await send('drop', [
    file('report.docx'),
    file('data.bin', new Uint8Array(9)),
  ]);
  await shows('First bold');
  await until(
    async () =>
      (await page.evaluate(() => window.tools.uploads.toSorted().join())) ===
      'data.bin,plan.png',
    'not every file was stored'
  );
  const saved = await page.evaluate(() =>
    JSON.stringify(window.editor.getEditorState())
  );
  assert.match(saved, /\/fixture\/plan\.png/);
  assert.doesNotMatch(saved, /data:image/);
}

async function checkOwnFiles() {
  await open();
  const paragraph = (words) => ({
    type: 'paragraph',
    version: 1,
    children: [{ type: 'text', version: 1, text: words }],
  });
  const saved = { root: { type: 'root', children: [paragraph('From JSON')] } };
  const bytes = Buffer.from(JSON.stringify(saved));
  await send('drop', [file('a.json', bytes, 'application/json')]);
  await shows('From JSON');
}

async function checkReadOnly() {
  await openPage('?readonly', 'word-files').catch(() => undefined);
  await send('drop', [file('report.docx')], { x: 300, y: 60 }).catch(
    () => undefined
  );
  await page.waitForTimeout(500);
  assert.equal(await text(), '');
}

async function checkChinese() {
  await open('?lang=zh');
  await page.keyboard.type('/word');
  await page
    .getByRole('option', { name: /Word 文档/ })
    .first()
    .waitFor();
  await page.keyboard.press('Escape');
  await send('drop', [file('notes.docx', Buffer.from('hello'))]);
  await page.getByText('这不是 Word 文档').waitFor();
}

await run({
  dropIntoEmpty: checkDropIntoEmpty,
  dropBetween: checkDropBetween,
  menu: checkMenu,
  paste: checkPaste,
  problems: checkProblems,
  uploads: checkUploads,
  ownFiles: checkOwnFiles,
  readOnly: checkReadOnly,
  chinese: checkChinese,
});
