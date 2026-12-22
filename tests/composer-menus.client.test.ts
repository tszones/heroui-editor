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
