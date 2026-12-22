/**
 * Find and replace in all three styles.
 * BASE_URL=http://localhost:5293 node tests/e2e/panels-find.mjs
 */
import {
  inText,
  open,
  runChecks,
  selectWords,
  until,
} from './panels-support.mjs';
import { assert } from './support.mjs';

const ids = ['find-bar', 'find-dock', 'find-sidebar'];
const count = (page) =>
  page.evaluate(
    () =>
      (CSS.highlights.get('heroui-find')?.size ?? 0) +
      (CSS.highlights.get('heroui-current')?.size ?? 0)
  );
const counted = (page, value) =>
  until(async () => (await count(page)) === value, `${value} matches`);

async function flow(browser, id) {
  const { page, editor, errors } = await open(browser, id, 'height=600');
  await editor.locator('p').first().click();
  await page.keyboard.press('Control+f');
  const field = page.getByRole('textbox', { name: 'Find', exact: true });
  await until(
    () => field.evaluate((e) => e === document.activeElement),
    'focus'
  );
  await page.keyboard.type('harbor');
  // Title, one across bold text, "Harbor opens" and "harbors".
  await counted(page, 4);
  const word = page.getByRole('button', { name: 'Whole words' });
  await word.click();
  await counted(page, 3);
  await page.getByRole('button', { name: 'Match case' }).click();
  await counted(page, 1);
  await word.click();
  await counted(page, 2);
  await page.getByRole('button', { name: 'Match case' }).click();
  await counted(page, 4);
  const replace = page.getByRole('textbox', { name: 'Replace with' });
  if (!(await replace.isVisible()))
    await page
      .getByRole('search')
      .getByRole('button', { name: /replace/i })
      .first()
      .click();
  await replace.fill('port');
  const before = await editor.innerText();
  await page.getByRole('button', { name: /^(Replace all|All)$/ }).click();
  await counted(page, 0);
  assert(
    (await editor.innerText()).includes('port maps'),
    'bold match replaced'
  );
  await until(
    () => page.evaluate(() => document.activeElement.tagName === 'INPUT'),
    'focus kept'
  );
  await page.keyboard.press('Escape');
  await until(() => inText(page), 'Escape returns to the text');
  assert((await page.getByRole('search').count()) === 0, 'closed at once');
  await page.keyboard.press('Control+z');
  await until(async () => (await editor.innerText()) === before, 'one undo');
  assert(errors.length === 0, errors.join('\n'));
  await page.close();
}

async function jump(browser) {
  const { page, editor } = await open(browser, 'find-sidebar', 'height=500');
  await selectWords(page, 'Section 6');
  await page.keyboard.press('Control+f');
  await counted(page, 1);
  await page
    .getByRole('textbox', { name: 'Find', exact: true })
    .fill('section');
  await counted(page, 6);
  const results = page.getByRole('list', { name: 'Search results' });
  await results.getByRole('button').nth(5).click();
  const shown = () =>
    editor
      .locator('h3')
      .last()
      .evaluate((heading) => {
        const box = heading
          .closest('[data-editor-scroll]')
          .getBoundingClientRect();
        const { top, bottom } = heading.getBoundingClientRect();
        return top >= box.top && bottom <= box.bottom;
      });
  await until(shown, 'result is on the screen');
  await page.keyboard.press('F6');
  await until(() => inText(page), 'F6 goes to the text');
  await page.keyboard.press('Shift+F6');
  await until(
    () =>
      page.evaluate(() =>
        Boolean(document.activeElement.closest('[role=search]'))
      ),
    'and back'
  );
  await page.close();
}

/** Without a height the page scrolls, so it has to go to the match itself. */
async function pageJump(browser) {
  for (const id of ['find-bar', 'find-dock']) {
    const { page, editor } = await open(browser, id, 'header');
    await editor.locator('p').first().click();
    await page.keyboard.press('Control+f');
    await page.keyboard.type('section');
    await counted(page, 6);
    const shown = (index) =>
      editor
        .locator('h2, h3')
        .nth(index)
        .evaluate((heading) => {
          const { top, bottom } = heading.getBoundingClientRect();
          return top >= 64 && bottom <= innerHeight;
        });
    // While typing, the browser itself keeps the field on the screen.
    for (const index of [1, 2, 3, 4, 5, 0]) {
      await page.keyboard.press('Enter');
      await until(() => shown(index), `${id}: match ${index + 1} is shown`, 15);
    }
    await page.close();
  }
}

async function slowestKeys(page) {
  await page.evaluate(() => {
    window.slow = [];
    window.watch?.disconnect();
    window.watch = new PerformanceObserver((list) => {
      for (const { name, duration } of list.getEntries())
        if (name === 'keydown' || name === 'input') window.slow.push(duration);
    });
    window.watch.observe({ type: 'event', durationThreshold: 16 });
  });
  await page.keyboard.type('some new words', { delay: 60 });
  await page.waitForTimeout(400);
  return page.evaluate(() => window.slow.sort((a, b) => b - a).slice(0, 4));
}

async function typing(browser) {
  const { page, editor } = await open(
    browser,
    'find-sidebar',
    'height=600&words=10000'
  );
  await editor.locator('p').nth(1).click();
  await page.keyboard.press('Control+f');
  await page.getByRole('textbox', { name: 'Find', exact: true }).fill('the');
  await until(async () => (await count(page)) > 1500, 'many matches');
  await editor.locator('p').nth(1).click();
  await page.waitForTimeout(500);
  const beside = await slowestKeys(page);
  const matches = await count(page);
  await page.getByRole('button', { name: 'Close find' }).click();
  const alone = await slowestKeys(page);
  console.log(
    `     slowest keys beside ${matches} matches ${beside} ms, without find ${alone} ms`
  );
  assert((beside[0] ?? 0) < 250, `slowest key ${beside[0]} ms`);
  await page.close();
}

await runChecks({
  ...Object.fromEntries(ids.map((id) => [id, (b) => flow(b, id)])),
  jump,
  pageJump,
  typing,
});
