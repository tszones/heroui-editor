import { expect, test } from 'bun:test';
import {
  open,
  sent,
  serveComposer,
  set,
  state,
} from './composer-client.page.ts';

serveComposer();

test('Enter sends and empties the editor, Shift+Enter starts a new line', async () => {
  const { page, text, errors } = await open();
  await page.keyboard.press('Enter');
  expect(await sent(page)).toEqual([]);
  await page.keyboard.type('**one** ');
  await page.keyboard.press('Shift+Enter');
  await page.keyboard.type('two');
  await page.keyboard.press('Enter');
  await page.waitForFunction('fixture.sent.length === 1');
  const [message] = await sent(page);
  expect(message.text).toBe('one \n\ntwo');
  expect(message.markdown).toBe('**one** \n\ntwo');
  expect((await text.innerText()).trim()).toBe('');
  // The caret stays for the next message, and undo leaves the sent one alone.
  await page.evaluate('fixture.undo()');
  await page.keyboard.type('three');
  await page.keyboard.press('Enter');
  await page.waitForFunction('fixture.sent.length === 2');
  expect((await sent(page))[1].text).toBe('three');
  expect(errors).toEqual([]);
  await page.close();
}, 30_000);

test('the Enter that picks a word in an input method never sends', async () => {
  const { context, page, text } = await open();
  const client = await context.newCDPSession(page);
  const compose = (value: string) =>
    client.send('Input.imeSetComposition', {
      text: value,
      selectionStart: value.length,
      selectionEnd: value.length,
    });
  const enter = { key: 'Enter', code: 'Enter', nativeVirtualKeyCode: 13 };
  for (const [typing, word] of [
    ['ni hao', '你好'],
    ['にほん', '日本'],
  ]) {
    await compose(typing);
    // Browsers report key code 229 for every key the input method takes.
    await client.send('Input.dispatchKeyEvent', {
      type: 'rawKeyDown',
      windowsVirtualKeyCode: 229,
      ...enter,
    });
    await client.send('Input.insertText', { text: word });
    await client.send('Input.dispatchKeyEvent', {
      type: 'keyUp',
      windowsVirtualKeyCode: 13,
      ...enter,
    });
  }
  expect(await sent(page)).toEqual([]);
  expect((await text.innerText()).trim()).toBe('你好日本');
  // Safari ends the word first and then reports the key, still with 229.
  await text.dispatchEvent('keydown', {
    key: 'Enter',
    code: 'Enter',
    keyCode: 229,
    bubbles: true,
    cancelable: true,
  });
  expect(await sent(page)).toEqual([]);
  await page.keyboard.press('Enter');
  await page.waitForFunction('fixture.sent.length === 1');
  expect((await sent(page))[0].text).toBe('你好日本');
  await context.close();
}, 30_000);

test('lists and code keep their own lines', async () => {
  const { context, page } = await open();
  await page.keyboard.type('- milk');
  await page.keyboard.press('Shift+Enter');
  await page.keyboard.type('eggs');
  await page.keyboard.press('Shift+Enter');
  await page.keyboard.press('Enter');
  await page.waitForFunction('fixture.sent.length === 1');
  expect((await sent(page))[0].markdown).toBe('- milk\n- eggs');

  await page.keyboard.type('```js ');
  await page.keyboard.type('a()');
  await page.keyboard.press('Enter');
  await page.keyboard.type('b()');
  expect(await sent(page)).toHaveLength(1);
  await page.keyboard.press('Control+Enter');
  await page.waitForFunction('fixture.sent.length === 2');
  expect((await sent(page))[1].markdown).toBe('```js\na()\nb()\n```');
  await context.close();
}, 30_000);

test('longer text sends with Ctrl+Enter only, and so does a phone keyboard', async () => {
  const { context, page } = await open();
  await set(page, { sendOn: 'mod-enter' });
  await page.keyboard.type('one');
  await page.keyboard.press('Enter');
  await page.keyboard.type('two');
  expect(await sent(page)).toEqual([]);
  await page.keyboard.press('Control+Enter');
  await page.waitForFunction('fixture.sent.length === 1');
  expect((await sent(page))[0].text).toBe('one\n\ntwo');
  await context.close();

  const phone = await open({ hasTouch: true, isMobile: true });
  await phone.page.keyboard.type('one');
  await phone.page.keyboard.press('Enter');
  await phone.page.keyboard.type('two');
  expect(await sent(phone.page)).toEqual([]);
  await phone.page.getByRole('button', { name: 'Send' }).tap();
  await phone.page.waitForFunction('fixture.sent.length === 1');
  await phone.context.close();
}, 30_000);

test('one message at a time: stopping is no error, failing brings the text back', async () => {
  const { context, page, text } = await open();
  await page.evaluate('fixture.hold = true');
  await page.keyboard.type('first');
  await page.keyboard.press('Enter');
  await page.waitForFunction('fixture.replies.length === 1');
  expect(await state(page)).toMatchObject({ isSending: true, canSend: false });
  await page.keyboard.type('second');
  await page.keyboard.press('Enter');
  expect(await sent(page)).toHaveLength(1);
  await page.getByRole('button', { name: 'Stop' }).click();
  await page.waitForFunction('fixture.aborted === 1');
  expect(await state(page)).toMatchObject({ isSending: false, error: false });
  expect((await text.innerText()).trim()).toBe('second');

  await text.press('Enter');
  await page.waitForFunction('fixture.replies.length === 2');
  await page.evaluate("fixture.replies[1].reject(new Error('offline'))");
  await page.waitForFunction("document.body.innerText.includes('offline')");
  expect((await text.innerText()).trim()).toBe('second');
  expect(await state(page)).toMatchObject({ canSend: true });

  // What has been typed since matters more than what failed.
  await text.press('Enter');
  await page.waitForFunction('fixture.replies.length === 3');
  await page.keyboard.type('third');
  await page.evaluate("fixture.replies[2].reject(new Error('offline'))");
  await page.waitForFunction("document.body.innerText.includes('offline')");
  expect((await text.innerText()).trim()).toBe('third');
  await context.close();
}, 30_000);

test('a form keeps the text locked until it is stored', async () => {
  const { context, page, text } = await open();
  await page.evaluate('fixture.hold = true');
  await set(page, { clearOn: 'success' });
  await page.keyboard.type('comment');
  await page.keyboard.press('Enter');
  await page.waitForFunction('fixture.replies.length === 1');
  await page.keyboard.type('lost?');
  expect((await text.innerText()).trim()).toBe('comment');
  await page.evaluate("fixture.replies[0].reject(new Error('offline'))");
  await page.waitForFunction("document.body.innerText.includes('offline')");
  // The caret is back where it was.
  await page.keyboard.type(' again');
  await page.keyboard.press('Enter');
  await page.waitForFunction('fixture.replies.length === 2');
  await page.evaluate('fixture.replies[1].resolve()');
  await page.waitForFunction(
    "document.querySelector('[role=textbox]').innerText.trim() === ''"
  );
  expect((await sent(page))[1].text).toBe('comment again');
  await context.close();
}, 30_000);

test('unsent text survives a reload, per place, until it is sent', async () => {
  const { context, page, text } = await open();
  const ready = () => page.getByRole('textbox', { name: 'Message' }).waitFor();
  await set(page, { draft: 'a' });
  await page.keyboard.type('half a thought');
  await page.reload();
  await ready();
  await set(page, { draft: 'a' });
  await page.waitForFunction(
    "document.querySelector('[role=textbox]').innerText.includes('thought')"
  );
  await set(page, { draft: 'b' });
  await page.waitForFunction(
    "document.querySelector('[role=textbox]').innerText.trim() === ''"
  );
  await set(page, { draft: 'a' });
  await text.press('End');
  await page.keyboard.type('!');
  await page.keyboard.press('Enter');
  await page.waitForFunction('fixture.sent.length === 1');
  expect((await sent(page))[0].text).toBe('half a thought!');
  await page.reload();
  await ready();
  expect(await page.evaluate('localStorage.length')).toBe(0);
  await page.evaluate(
    "localStorage.setItem('heroui-editor:draft:a', '{broken')"
  );
  await set(page, { draft: 'a' });
  await text.click();
  await page.keyboard.type('fine');
  expect((await text.innerText()).trim()).toBe('fine');
  await context.close();
}, 30_000);

test('files go along: checked, uploaded, retried, dropped on the whole box', async () => {
  const { context, page, text, errors } = await open();
  const give = (
    event: 'paste' | 'drop',
    name: string,
    type: string,
    size = 3
  ) =>
    page.evaluate(
      ({ event, name, type, size }) => {
        const data = new DataTransfer();
        data.items.add(new File(['x'.repeat(size)], name, { type }));
        const target = document.querySelector(
          event === 'paste' ? '[role=textbox]' : '[data-state]'
        );
        if (!target) throw new Error('no target');
        const options = { bubbles: true, cancelable: true };
        const drag = { ...options, dataTransfer: data };
        if (event === 'drop') {
          target.dispatchEvent(new DragEvent('dragover', drag));
          const frame = target.closest('[data-editor-frame]');
          if (!(frame instanceof HTMLElement) || !('dropping' in frame.dataset))
            throw new Error('not marked');
        }
        const sentEvent =
          event === 'paste'
            ? new ClipboardEvent('paste', { ...options, clipboardData: data })
            : new DragEvent('drop', drag);
        target.dispatchEvent(sentEvent);
        return sentEvent.defaultPrevented;
      },
      { event, name, type, size }
    );
  const rows = () => page.locator('li').allInnerTexts();

  expect(await give('paste', 'shot.png', 'image/png')).toBe(true);
  expect(await give('drop', 'notes.txt', 'text/plain')).toBe(true);
  await give('drop', 'big.txt', 'text/plain', 2000);
  await give('drop', 'app.exe', 'application/x-msdownload');
  expect((await rows()).map((row) => row.trim())).toEqual([
    'shot.png uploading',
    'notes.txt uploading',
    'big.txt failed size',
    'app.exe failed type',
  ]);
  expect(await page.locator('[data-dropping]').count()).toBe(0);
  // Nothing leaves while a file is missing.
  await text.press('Enter');
  expect(await sent(page)).toEqual([]);
  expect(errors).toEqual([]);
  await context.close();

  const next = await open();
  await next.page.evaluate(() => {
    const data = new DataTransfer();
    data.items.add(new File(['x'], 'a.txt', { type: 'text/plain' }));
    document.querySelector('[role=textbox]')?.dispatchEvent(
      new ClipboardEvent('paste', {
        bubbles: true,
        cancelable: true,
        clipboardData: data,
      })
    );
  });
  await next.page.evaluate("fixture.uploads['a.txt'].resolve()");
  await next.page.getByText('https://files.test/a.txt').waitFor();
  // A file alone is a message too.
  await next.text.press('Enter');
  await next.page.waitForFunction('fixture.sent.length === 1');
  expect((await sent(next.page))[0]).toMatchObject({
    text: '',
    files: ['a.txt'],
  });
  expect(await next.page.locator('li').count()).toBe(0);
  await next.context.close();
}, 30_000);

test('mentions arrive by identifier, once each', async () => {
  const { context, page } = await open();
  await page.keyboard.type('Ask ');
  await page.evaluate("fixture.mention('u1', 'Mina')");
  await page.evaluate("fixture.mention('u2', 'Leo')");
  await page.evaluate("fixture.mention('u1', 'Mina')");
  await page.keyboard.press('Enter');
  await page.waitForFunction('fixture.sent.length === 1');
  const [{ mentions, text }] = await sent(page);
  expect(mentions).toEqual(['u1', 'u2']);
  expect(text).toBe('Ask @Mina @Leo @Mina');
  await context.close();
}, 30_000);
