/**
 * Outlines: the current section, jumping clear of toolbars, keyboard.
 * BASE_URL=http://localhost:5293 node tests/e2e/panels-outline.mjs
 */
import { inText, open, runChecks, until } from './panels-support.mjs';
import { assert } from './support.mjs';

const current = (page) =>
  page.locator('nav, [role=navigation]').locator('[aria-current=true]').first();

/** Distance from the lowest bar over the text to the heading. */
const gap = (page, title) =>
  page.evaluate((name) => {
    const root = document.querySelector('[aria-label="Fixture"]');
    const heading = [...root.children].find((e) => e.textContent === name);
    const { top, left } = heading.getBoundingClientRect();
    const hit = document.elementFromPoint(left + 4, top + 6);
    return { top, shown: heading.contains(hit) };
  }, title);

async function jump(browser, id, query) {
  const { page, errors } = await open(browser, id, query);
  const nav = page.getByRole('navigation', { name: 'Document outline' });
  if (id === 'outline-lines') await nav.hover();
  if (id === 'outline-bar') await nav.getByRole('button').first().click();
  const item =
    id === 'outline-bar'
      ? page.getByRole('menuitemradio', { name: 'Section 3' })
      : nav.getByRole('button', { name: 'Section 3', exact: true });
  await item.click();
  await until(async () => {
    const { top, shown } = await gap(page, 'Section 3');
    return shown && top < 260;
  }, 'heading below the bars');
  await until(() => inText(page), 'caret in the text');
  if (id === 'outline-tree')
    await until(
      async () => (await current(page).innerText()) === 'Section 3',
      'current'
    );
  // A heading near the end cannot reach the top but is still the chosen one.
  if (id === 'outline-tree') {
    await nav.getByRole('button', { name: 'Section 6', exact: true }).click();
    await page.waitForTimeout(300);
    assert((await current(page).innerText()) === 'Section 6', 'last section');
  }
  assert(errors.length === 0, errors.join('\n'));
}

async function follows(browser) {
  const { page, editor } = await open(browser, 'outline-tree', 'height=600');
  await editor.locator('p').first().hover();
  await page.mouse.wheel(0, 700);
  await until(
    async () => /Section [2-4]/.test(await current(page).innerText()),
    'follows'
  );
}

async function keyboard(browser, id) {
  const { page, editor } = await open(browser, id, 'height=600&bare');
  await editor.locator('p').first().click();
  await page.keyboard.press('F6');
  await until(async () => !(await inText(page)), 'F6 enters');
  if (id !== 'outline-tree') await page.keyboard.press('Enter');
  if (id === 'outline-bar') {
    await page.getByRole('menu').waitFor();
    await page.keyboard.press('Escape');
    await until(
      async () => (await page.getByRole('menu').count()) === 0,
      'menu closed'
    );
    assert(!(await inText(page)), 'one layer at a time');
  }
  await page.keyboard.press('Escape');
  await until(() => inText(page), 'Escape leaves');
}

const ids = ['outline-tree', 'outline-lines', 'outline-bar'];
await runChecks({
  ...Object.fromEntries(
    ids.flatMap((id) => [
      [`${id} jumps inside`, (b) => jump(b, id, 'height=600')],
      [`${id} jumps on a page with a header`, (b) => jump(b, id, 'header')],
      [`${id} keyboard`, (b) => keyboard(b, id)],
    ])
  ),
  follows,
});
