import { expect, test } from 'bun:test';
import { openPage, read, serveComposer } from './composer-client.page.ts';

serveComposer('issue-client.fixture.tsx');

test('an issue saves what somebody changes, not what was opened', async () => {
  const { context, page, errors } = await openPage();
  const view = page.getByRole('region', { name: 'Page' });
  const saved = () => read<string[]>(page, 'fixture.saved');
  await view.getByRole('textbox', { name: 'Add a description' }).waitFor();
  await page.waitForTimeout(1300);
  expect(await saved()).toEqual([]);
  const progress = view.getByRole('progressbar', { name: 'Tasks done' });
  expect(await progress.getAttribute('aria-valuenow')).toBe('1');

  const title = view.getByRole('textbox', { name: 'Title' });
  await title.press('End');
  await page.keyboard.type('!');
  await page.waitForFunction('fixture.saved.length === 1');
  expect((await saved())[0]).toStartWith('Pause a plan!: {');
  // Enter goes on to the text.
  await title.press('Enter');
  await page.keyboard.type('Soon. ');
  await page.waitForFunction('fixture.saved.length === 2');
  expect((await saved())[1]).toContain('Soon. ');

  // The arrow key leaves the text for the box, the space bar ticks it.
  await view.getByText('Say so on the invoice').click();
  for (const key of ['Home', 'ArrowLeft', 'Space'])
    await page.keyboard.press(key, { delay: 60 });
  await page.waitForFunction('fixture.saved.length === 3');
  expect(await progress.getAttribute('aria-valuenow')).toBe('2');
  expect(errors).toEqual([]);
  await context.close();
}, 30_000);

test('a template puts the caret where the text is missing', async () => {
  const { context, page } = await openPage();
  const view = page.getByRole('region', { name: 'Form' });
  const create = view.getByRole('button', { name: 'Create issue' });
  const choose = async (name: string) => {
    await view.getByRole('button', { name }).click();
    await view.getByRole('heading').first().waitFor();
  };
  const text = view.getByRole('textbox', { name: 'Description' });
  await text.click();
  await choose('Bug');
  await page.waitForTimeout(200);
  await page.keyboard.type('It stays grey');
  // Without a title there is nothing to create.
  expect(await create.isDisabled()).toBe(true);
  await view.getByRole('textbox', { name: 'Title' }).fill('Pay button');
  await text.press('Control+Enter');
  await page.waitForFunction('fixture.created.length === 1');
  const [issue] = await read<string[]>(page, 'fixture.created');
  expect(issue).toStartWith(
    'Pay button\n### What happens\n\n- It stays grey\n\n### What should happen'
  );
  // The next one starts from nothing, and the same template can be chosen.
  await view.getByRole('heading').first().waitFor({ state: 'detached' });
  expect(await view.getByRole('textbox', { name: 'Title' }).inputValue()).toBe(
    ''
  );
  await choose('Bug');
  await context.close();
}, 30_000);
