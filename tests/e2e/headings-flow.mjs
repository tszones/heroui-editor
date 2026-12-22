/**
 * Heading levels in every menu, and links to headings.
 * BASE_URL=http://localhost:5433 node tests/e2e/headings-flow.mjs
 */
import { fileURLToPath } from 'node:url';
import { assert, launchBrowser, trackErrors } from './support.mjs';

const base = process.env.BASE_URL ?? 'http://127.0.0.1:5273';
const fixture =
  '/@fs' + fileURLToPath(new URL('./files-fixture.html', import.meta.url));

async function open(browser, query, options = {}) {
  const [search, hash = ''] = query.split('#');
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    ...options,
  });
  const page = await context.newPage();
  page.setDefaultTimeout(8_000);
  const errors = trackErrors(page);
  // The real clipboard is shared by the pages that run side by side.
  await page.addInitScript(() => {
    navigator.clipboard.writeText = async (text) => {
      window.copied = text;
    };
  });
  await page.goto(
    `${base}${fixture}?plain&handle&${search}${hash && `#${hash}`}`
  );
  const editor = page.locator('[contenteditable]').first();
  await editor.waitFor({ timeout: 45_000 });
  await page.waitForTimeout(400);
  if (!query.includes('#')) await editor.focus();
  const tags = () =>
    page.evaluate(() =>
      window.fixture.state().map(({ tag, type }) => tag ?? type)
    );
  return { context, page, editor, errors, tags };
}

const headingsIn = async (page, role) =>
  (await page.getByRole(role).allTextContents())
    .map((text) => /Heading (\d)/.exec(text)?.[1])
    .filter(Boolean)
    .join('');

async function menus({ page, editor }, expected) {
  await page.keyboard.type('/heading');
  await page.getByRole('option').first().waitFor();
  assert(
    (await headingsIn(page, 'option')) === expected,
    `slash menu: ${await headingsIn(page, 'option')}`
  );
  await page.keyboard.press('Escape');
  for (let i = 0; i < 8; i++) await page.keyboard.press('Backspace');
  await page.keyboard.type('Title');
  await page
    .getByRole('button', { name: /^Block type/ })
    .first()
    .click();
  await page.getByRole('menuitemradio').first().waitFor();
  assert(
    (await headingsIn(page, 'menuitemradio')) === expected,
    `toolbar: ${await headingsIn(page, 'menuitemradio')}`
  );
  await page.keyboard.press('Escape');
  await editor.focus();
  await page.keyboard.press('Alt+Shift+B');
  await page.keyboard.press('Enter');
  await page.getByRole('menuitem').first().waitFor();
  for (const [name, role] of [
    ['Turn into', 'menuitemradio'],
    ['Insert below', 'menuitem'],
  ]) {
    await page.getByRole('menuitem', { name, exact: true }).click();
    const submenu = page.getByRole('menu', { name, exact: true });
    await submenu.getByRole(role).first().waitFor();
    const found = await headingsIn(submenu, role);
    assert(found === expected, `block handle, ${name}: ${found}`);
  }
  await page.keyboard.press('Escape');
}

async function shortcut({ page, editor, tags }, digit, expected) {
  await editor.focus();
  await page.keyboard.press(`Control+Alt+Digit${digit}`);
  await page.waitForTimeout(80);
  assert(
    (await tags())[0] === expected,
    `Ctrl+Alt+${digit}: ${(await tags())[0]}`
  );
}

const clipboard = (page) => page.evaluate(() => window.copied);
const copyButton = (page) =>
  page.getByRole('button', { name: 'Copy link to section' });
const fromTop = (page, id) =>
  page.evaluate((name) => {
    const box = document.getElementById(name).getBoundingClientRect();
    const frame = document.querySelector('[data-editor-canvas]');
    return box.top - frame.getBoundingClientRect().top;
  }, id);

async function copiesLinks({ page, editor }) {
  const second = page.locator('#install-2');
  const ids = await editor.evaluate((root) =>
    [...root.querySelectorAll('[id]')].map(({ id }) => id)
  );
  assert(
    ids.join() ===
      'release-notes,install,升级说明,install-2,what-to-check-when',
    `ids: ${ids}`
  );
  await second.scrollIntoViewIfNeeded();
  await second.hover();
  await copyButton(page).click();
  await page.getByRole('status').getByText('Copied').waitFor();
  assert(
    (await clipboard(page)).endsWith('#install-2'),
    `copied: ${await clipboard(page)}`
  );
  assert(
    await editor.evaluate((root) => root === document.activeElement),
    'the caret stays in the document'
  );
  await page.mouse.move(5, 5);
  await page
    .locator('.absolute button svg.lucide-check')
    .waitFor({ state: 'detached' });
  // Keyboard: the section around the caret, from body text.
  await page.getByText('升级说明, line 3', { exact: true }).click();
  await page.keyboard.press('Alt+Shift+K');
  await page.waitForTimeout(150);
  const url = new URL(await clipboard(page));
  assert(decodeURIComponent(url.hash) === '#升级说明', `shortcut: ${url.hash}`);
  // Renaming the first one frees its id for the second.
  await page.locator('#install').click();
  await page.keyboard.press('End');
  await page.keyboard.type(' first');
  await page.waitForTimeout(100);
  assert((await page.locator('#install-first').count()) === 1, 'new text');
  assert((await page.locator('#install-2').count()) === 0, 'number moves up');
}

async function opensLink({ page }) {
  await page.waitForTimeout(300);
  const top = await fromTop(page, 'install-2');
  assert(top >= 0 && top < 140, `opened at the section: ${top}`);
}

async function byTouch({ page }) {
  const heading = page.locator('#升级说明');
  await heading.scrollIntoViewIfNeeded();
  await heading.tap();
  await copyButton(page).tap();
  await page.waitForTimeout(150);
  assert(
    decodeURIComponent(await clipboard(page)).endsWith('#升级说明'),
    'copied by touch'
  );
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - innerWidth
  );
  assert(overflow <= 0, `no sideways scroll: ${overflow}`);
}

async function withoutLinks({ page }) {
  assert((await page.locator('h2[id]').count()) === 0, 'no ids');
  const loaded = await page.evaluate(() =>
    performance
      .getEntriesByType('resource')
      .some(({ name }) => /heading-link-layer|heading-ids/.test(name))
  );
  assert(!loaded, 'nothing extra is downloaded');
}

const phone = {
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
};
const chinese = encodeURIComponent('升级说明');

const runs = [
  ['copy links', 'article&links', copiesLinks],
  ['open a link', 'article&links#install-2', opensLink],
  ['open a link, read only', 'article&links&readonly#install-2', opensLink],
  [
    'open a Chinese link with a prefix',
    `article&links=a-#a-${chinese}`,
    async ({ page }) => {
      const top = await fromTop(page, 'a-升级说明');
      assert(top >= 0 && top < 140, `opened at the section: ${top}`);
    },
  ],
  ['links on a phone', 'article&links', byTouch, phone],
  ['without links', 'article', withoutLinks],
  [
    'default levels',
    '',
    async (t) => {
      await menus(t, '1234');
      await shortcut(t, 5, 'paragraph');
      await shortcut(t, 4, 'h4');
    },
  ],
  [
    'all levels',
    'levels=1,2,3,4,5,6',
    async (t) => {
      await menus(t, '123456');
      await shortcut(t, 6, 'h6');
    },
  ],
  [
    'levels 2 and 3',
    'levels=2,3',
    async (t) => {
      await menus(t, '23');
      await shortcut(t, 1, 'paragraph');
      await shortcut(t, 3, 'h3');
    },
  ],
];

const browser = await launchBrowser();
await (await open(browser, '')).context.close();
let failed = 0;
await Promise.all(
  runs.map(async ([name, query, run, options]) => {
    const t = await open(browser, query, options);
    try {
      await run(t);
      assert(t.errors.length === 0, `console: ${t.errors.join('\n')}`);
      console.log('ok', name);
    } catch (error) {
      failed++;
      console.log('FAIL', name, String(error).slice(0, 700));
      const path = `${process.env.SHOTS}/fail-${name.replaceAll(' ', '-')}.png`;
      if (process.env.SHOTS) await t.page.screenshot({ path });
    }
    await t.context.close();
  })
);
await browser.close();
process.exit(failed ? 1 : 0);
