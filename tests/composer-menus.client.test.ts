import { expect, test } from 'bun:test';
import { open, read, sent, serveComposer } from './composer-client.page.ts';

serveComposer();

test('Enter in an open menu picks and does not send', async () => {
  const { context, page, text, errors } = await open();
  const menu = page.getByRole('option');
  await page.keyboard.type('/');
  await menu.first().waitFor();
  expect(await menu.allInnerTexts()).toEqual(['summarize', 'clear']);
  await page.keyboard.press('Enter');
  await menu.first().waitFor({ state: 'detached' });
  expect(await text.innerText()).toBe('Summarize this: ');
  expect(await sent(page)).toEqual([]);

  // Only a line that starts with a slash is a command.
  await page.keyboard.type('and /');
  await page.waitForTimeout(150);
  expect(await menu.count()).toBe(0);
  await page.keyboard.type(' @');
  await menu.first().waitFor();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await menu.first().waitFor({ state: 'detached' });
  expect(await sent(page)).toEqual([]);
  await page.keyboard.press('Enter');
  await page.waitForFunction('fixture.sent.length === 1');
  expect((await sent(page))[0]).toMatchObject({
    text: 'Summarize this: and / @Leo',
    mentions: ['leo'],
  });

  await page.keyboard.type('/cl');
  await menu.first().waitFor();
  await page.keyboard.press('Enter');
  await page.waitForFunction('fixture.ran.length === 1');
  expect((await text.innerText()).trim()).toBe('');
  expect(await sent(page)).toHaveLength(1);
  expect(errors).toEqual([]);
  await context.close();
}, 30_000);

test('a name written with an input method: one Enter for the word, one for the menu', async () => {
  const { context, page } = await open();
  const client = await context.newCDPSession(page);
  await page.keyboard.type('@');
  await page.getByRole('option').first().waitFor();
  await client.send('Input.imeSetComposition', {
    text: 'ai',
    selectionStart: 2,
    selectionEnd: 2,
  });
  await client.send('Input.dispatchKeyEvent', {
    type: 'rawKeyDown',
    windowsVirtualKeyCode: 229,
    key: 'Enter',
    code: 'Enter',
  });
  await client.send('Input.insertText', { text: '爱' });
  await page.getByRole('option', { name: '爱子', selected: true }).waitFor();
  expect(await sent(page)).toEqual([]);
  await page.keyboard.press('Enter');
  await page.getByRole('option').first().waitFor({ state: 'detached' });
  expect(await sent(page)).toEqual([]);
  await page.keyboard.press('Enter');
  await page.waitForFunction('fixture.sent.length === 1');
  expect(await read<string[]>(page, 'fixture.sent[0].mentions')).toEqual([
    'aiko',
  ]);
  await context.close();
}, 30_000);

test('the / key of a Chinese input method opens the commands', async () => {
  const { context, page, text, errors } = await open();
  const client = await context.newCDPSession(page);
  const menu = page.getByRole('option');
  const compose = async (sign: string) => {
    await client.send('Input.imeSetComposition', {
      text: sign,
      selectionStart: sign.length,
      selectionEnd: sign.length,
    });
    await client.send('Input.insertText', { text: sign });
  };
  // Some input methods write the sign in a composition, others at once.
  for (const type of [compose, (sign: string) => page.keyboard.type(sign)]) {
    await type('、');
    await menu.first().waitFor();
    await page.keyboard.press('Enter');
    await menu.first().waitFor({ state: 'detached' });
    expect(await text.innerText()).toBe('Summarize this: ');
    // In a sentence it is a comma for lists.
    await type('苹果、');
    await type('梨');
    await page.waitForTimeout(150);
    expect(await menu.count()).toBe(0);
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.press('Delete');
    await type('、');
    await menu.first().waitFor();
    await page.keyboard.press('Escape');
    await menu.first().waitFor({ state: 'detached' });
    expect(await text.innerText()).toBe('、');
    await page.keyboard.press('Backspace');
  }
  expect(await sent(page)).toEqual([]);
  expect(errors).toEqual([]);
  await context.close();
}, 30_000);

test('a mouse that rests on a menu leaves the highlight to the arrow keys', async () => {
  const { context, page, errors } = await open();
  const options = page.getByRole('option');
  const lit = () =>
    options.evaluateAll((all) =>
      all.map((option) => option.getAttribute('aria-selected')).join()
    );
  // The first menu is made of the menu parts, the second is the ready one.
  for (const trigger of ['/', '#']) {
    await page.keyboard.type(trigger);
    await options.nth(1).waitFor();
    const box = await options.nth(1).boundingBox();
    if (!box) throw new Error('The menu is not there.');
    const spot = {
      clientX: Math.round(box.x) + 9,
      clientY: Math.round(box.y) + 9,
    };
    await page.mouse.move(spot.clientX, spot.clientY);
    expect(await lit()).toStartWith('false,true');
    await page.keyboard.press('ArrowUp');
    expect(await lit()).toStartWith('true,false');
    // Safari reports the resting mouse again after the list has scrolled.
    await options.nth(1).dispatchEvent('pointermove', spot);
    await page.waitForTimeout(50);
    expect(await lit()).toStartWith('true,false');
    await page.mouse.move(spot.clientX + 2, spot.clientY);
    expect(await lit()).toStartWith('false,true');
    await page.keyboard.press('Escape');
    await options.first().waitFor({ state: 'detached' });
    await page.keyboard.press('Backspace');
  }
  expect(errors).toEqual([]);
  await context.close();
}, 30_000);
