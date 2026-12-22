/**
 * Toolbars never scroll sideways with a mouse. Every width from 360 to 1200 is
 * tried on every fixed toolbar, then the menu, the keyboard and a phone.
 *
 * BASE_URL=http://localhost:5274 node tests/e2e/toolbar-overflow.mjs
 */
import { assert, launchBrowser, trackErrors } from './support.mjs';

const base = process.env.BASE_URL ?? 'http://localhost:5274';
const styles = [
  'toolbar-full',
  'toolbar-labeled',
  'toolbar-compact',
  'toolbar-document',
  'toolbar-island',
  'toolbar-swipe',
];

async function openStyle(page, id) {
  if (!page.url().endsWith('/components'))
    await page.goto(`${base}/components`);
  const card = page.locator(`.style-card[data-style="${id}"]`).last();
  await card.scrollIntoViewIfNeeded();
  await card.locator('[data-editor-toolbar] button:visible').first().waitFor();
  return card.locator('[data-editor-toolbar]').first();
}

async function openDefault(page) {
  await page.goto(`${base}/playground`);
  const toolbar = page.locator('[data-editor-toolbar]').first();
  await toolbar.locator('button:visible').first().waitFor();
  return toolbar;
}

/** Sets the width of the toolbar's own frame and reads every frame drawn. */
function sweep(toolbar, widths) {
  return toolbar.evaluate(async (element, sizes) => {
    const frame = () => new Promise((done) => requestAnimationFrame(done));
    // After the observers of this frame, so this is what gets painted.
    const painted = () =>
      frame().then(() => new Promise((done) => setTimeout(done)));
    const read = () => {
      const box = element.getBoundingClientRect();
      const nodes = [element, ...element.querySelectorAll('*')];
      const buttons = [...element.querySelectorAll('button')].filter(
        (button) => button.getClientRects().length
      );
      const all = [...element.querySelectorAll('[data-toolbar-item]')];
      return {
        scrolls: nodes.some(
          (node) =>
            node.clientWidth > 0 &&
            node.scrollWidth > node.clientWidth + 1 &&
            /auto|scroll/.test(getComputedStyle(node).overflowX)
        ),
        cut: buttons
          .filter((button) => {
            const own = button.getBoundingClientRect();
            return own.left < box.left - 1 || own.right > box.right + 1;
          })
          .map((button) => button.ariaLabel ?? button.textContent),
        hidden: all.filter((item) => item.hidden && item.dataset.priority)
          .length,
        more: element.querySelectorAll('[data-toolbar-more]').length,
      };
    };
    const seen = [];
    element.style.flex = 'none';
    for (const width of sizes) {
      element.style.width = `${width}px`;
      await painted();
      const first = read();
      await painted();
      seen.push({ width, first, settled: read() });
    }
    element.style.width = '';
    return seen;
  }, widths);
}

const up = Array.from({ length: 43 }, (_, index) => 360 + index * 20);

async function verifyWidths(name, toolbar) {
  const result = await sweep(toolbar, [...up, ...up.toReversed()]);
  for (const { width, first, settled } of result) {
    const at = `${name} at ${width}`;
    assert(!settled.scrolls, `${at}: scrolls sideways`);
    assert(!settled.cut.length, `${at}: cuts off ${settled.cut}`);
    assert(
      JSON.stringify(first) === JSON.stringify(settled),
      `${at}: changes after it was drawn`
    );
    assert(settled.more <= settled.hidden, `${at}: a menu with nothing in it`);
  }
  const growing = result.slice(0, up.length).map((r) => r.settled.hidden);
  const shrinking = result.slice(up.length).map((r) => r.settled.hidden);
  assert(
    growing.every((count, index) => !index || count <= growing[index - 1]),
    `${name}: a wider toolbar hides more: ${growing}`
  );
  assert(
    growing.join() === shrinking.toReversed().join(),
    `${name}: growing and shrinking end up different`
  );
  return `${growing[0]} hidden at 360, ${growing.at(-1)} at 1200`;
}

const setWidth = (toolbar, width) =>
  toolbar.evaluate((element, value) => {
    element.style.width = value ? `${value}px` : '';
  }, width);

async function verifyMenu(page) {
  const toolbar = await openDefault(page);
  await page.locator('[contenteditable="true"] p').first().click();
  await setWidth(toolbar, 420);
  const more = toolbar.locator('[data-toolbar-more]');
  await more.click();
  const menu = page.locator('[data-toolbar-menu]');
  await menu.getByRole('button', { name: 'Strikethrough' }).click();
  assert(await menu.isVisible(), 'a toggle keeps the menu open');
  assert(
    (await menu
      .getByRole('button', { name: 'Strikethrough' })
      .getAttribute('aria-pressed')) === 'true',
    'the toggle in the menu shows its state'
  );
  await menu.getByRole('button', { name: 'Align start' }).click();
  await page.getByRole('menuitem', { name: 'Align center' }).click();
  await page.getByRole('menu').waitFor({ state: 'detached' });
  await page.keyboard.press('Escape');
  await menu.waitFor({ state: 'detached' });
  assert(
    await page.locator('[contenteditable="true"] [style*="center"]').count(),
    'a menu inside the menu works'
  );
  await more.click();
  await menu.getByRole('button', { name: 'Find and replace' }).click();
  await menu.waitFor({ state: 'detached' });
  await page.waitForTimeout(300);
  assert(
    await page.evaluate(() => document.activeElement?.tagName === 'INPUT'),
    'find opens from the menu with the cursor in its field'
  );
  await more.focus();
  await page.keyboard.press('Enter');
  await menu.getByRole('button', { name: 'Link', exact: true }).focus();
  await page.keyboard.press('Enter');
  await menu.waitFor({ state: 'detached' });
  await page.waitForTimeout(300);
  assert(
    await page.evaluate(() => document.activeElement?.tagName === 'INPUT'),
    'the link field opens from the menu with the keyboard'
  );
}

async function verifyKeyboard(page) {
  const toolbar = await openDefault(page);
  await setWidth(toolbar, 1200);
  const focused = () =>
    page.evaluate(() => {
      const active = document.activeElement;
      return {
        inside: Boolean(active?.closest('[data-editor-toolbar]')),
        label: active?.getAttribute('aria-label'),
        more: active?.hasAttribute('data-toolbar-more'),
      };
    });
  await toolbar.getByRole('button', { name: 'Find and replace' }).focus();
  await setWidth(toolbar, 420);
  await page.waitForTimeout(100);
  assert((await focused()).more, 'focus goes to the menu with its button');
  await page.keyboard.press('Enter');
  const menu = page.locator('[data-toolbar-menu]');
  await menu.waitFor();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Escape');
  await menu.waitFor({ state: 'detached' });
  assert((await focused()).more, 'Escape returns to the menu button');
  await setWidth(toolbar, 1200);
  await page.waitForTimeout(100);
  const { inside, label } = await focused();
  assert(inside, `focus stays in the toolbar when it grows, not on ${label}`);
  await toolbar.getByRole('button', { name: 'Bold' }).focus();
  await setWidth(toolbar, 420);
  await page.waitForTimeout(100);
  assert((await focused()).label === 'Bold', 'a button that stays keeps focus');
}

async function verifyPhone(name, toolbar) {
  const rows = await toolbar.evaluate((element) =>
    [element, ...element.querySelectorAll('*')]
      .filter(
        (node) =>
          node.clientWidth > 0 &&
          node.scrollWidth > node.clientWidth + 1 &&
          /auto|scroll/.test(getComputedStyle(node).overflowX)
      )
      .map((node) => {
        const style = getComputedStyle(node);
        return {
          bar: node.offsetHeight - node.clientHeight,
          width: style.scrollbarWidth,
          fades: style.maskImage !== 'none',
        };
      })
  );
  for (const row of rows) {
    assert(row.width === 'none' && row.bar <= 2, `${name}: shows a scroll bar`);
    assert(row.fades, `${name}: no fade where the row goes on`);
  }
  assert(
    (await toolbar.locator('[data-toolbar-more]').count()) === 0,
    `${name}: a phone swipes and has no menu`
  );
  return `${rows.length} rows swipe`;
}

const browser = await launchBrowser({
  ignoreDefaultArgs: ['--hide-scrollbars'],
});
let failed = 0;

async function run(name, options, check) {
  const context = await browser.newContext(options);
  const page = await context.newPage();
  page.setDefaultTimeout(30_000);
  const errors = trackErrors(page);
  try {
    const note = await check(page);
    assert(!errors.length, errors.join('; '));
    console.log('PASS', name, note ?? '');
  } catch (error) {
    failed += 1;
    console.log(
      'FAIL',
      name,
      '-',
      error.message.split('\n').slice(0, 4).join(' ')
    );
  }
  await context.close();
}

const desktop = { viewport: { width: 1440, height: 900 } };
const phone = {
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
};
const tasks = [
  () =>
    run('default widths', desktop, async (page) =>
      verifyWidths('default', await openDefault(page))
    ),
  () =>
    run('default phone', phone, async (page) =>
      verifyPhone('default', await openDefault(page))
    ),
  () => run('menu', desktop, verifyMenu),
  () => run('keyboard', desktop, verifyKeyboard),
  // One page for all styles: opening it is the slow part.
  () =>
    run('style widths', desktop, async (page) => {
      const notes = [];
      for (const id of styles)
        notes.push(
          `\n  ${id}: ${await verifyWidths(id, await openStyle(page, id))}`
        );
      return notes.join('');
    }),
  () =>
    run('style phones', phone, async (page) => {
      const notes = [];
      for (const id of styles)
        notes.push(
          `\n  ${id}: ${await verifyPhone(id, await openStyle(page, id))}`
        );
      return notes.join('');
    }),
];
await Promise.all(
  Array.from({ length: 3 }, async () => {
    for (let next = tasks.shift(); next; next = tasks.shift()) await next();
  })
);
await browser.close();
process.exitCode = failed ? 1 : 0;
