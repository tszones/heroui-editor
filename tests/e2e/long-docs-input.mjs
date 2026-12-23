/**
 * The same parts with an input method, the keyboard alone, a phone and a text
 * from right to left.
 *
 *   BASE_URL=http://127.0.0.1:5273 node tests/e2e/long-docs-input.mjs
 */
import assert from 'node:assert/strict';
import {
  editor,
  open as openPage,
  page,
  read,
  run,
  until,
} from './defined-block-support.mjs';

const press = async (...keys) => {
  for (const key of keys) await page.keyboard.press(key);
};
const load = (markdown) =>
  page.evaluate(
    (source) => window.tools.importMarkdown(window.editor, source),
    markdown
  );
const open = async (query, markdown) => {
  await openPage(query, 'long-docs');
  await load(markdown);
};
const toc = '<!-- toc -->\n<!-- /toc -->\n\n';
const lines = () =>
  page.locator('[data-block="contents"]:visible a').allTextContents();
const link = async () =>
  JSON.stringify(await read()).match(/"url":"([^"]*)"/)?.[1];

async function checkIme() {
  await open('?locale=zh-CN', `${toc}看[步骤](#步骤)\n\n## 步骤`);
  await editor.getByRole('heading').click();
  await press('Home', 'Shift+End');
  const session = await page.context().newCDPSession(page);
  for (const text of ['a', 'an', 'anzhuang'])
    await session.send('Input.imeSetComposition', {
      text,
      selectionStart: text.length,
      selectionEnd: text.length,
    });
  await session.send('Input.insertText', { text: '安装' });
  await until(async () => (await lines()).join() === '安装', 'heading');
  await until(async () => (await link()) === '#安装', 'link');
  await page.keyboard.type(' ok');
  await until(async () => (await link()) === '#安装-ok', 'typing goes on');
}

async function checkKeyboard() {
  await openPage('', 'long-docs');
  await page.goto(`${page.url()}?read=1`);
  await page.waitForFunction(() => window.editor);
  await load(`${toc}## One\n\n${'text '.repeat(3000)}\n\n## Two`);
  await page.locator('a:visible', { hasText: 'One' }).focus();
  await press('Tab');
  assert.equal(
    await page.evaluate(() => document.activeElement.textContent),
    'Two'
  );
  await press('Enter');
  await until(() => page.evaluate(() => scrollY > 300), 'scrolled');
  assert.equal(await page.evaluate(() => location.hash), '#two');
}

async function checkPhone() {
  await page.setViewportSize({ width: 390, height: 800 });
  await open('', `Go there\n\n${toc}## A heading that is long enough to wrap`);
  await editor.getByText('Go there').click();
  await press('Home', 'Shift+End', 'ControlOrMeta+k');
  await page.keyboard.type('long');
  await page.getByRole('option').first().waitFor();
  assert.ok(
    await page.evaluate(() => document.documentElement.scrollWidth <= 390)
  );
  if (process.env.SHOTS)
    await page.screenshot({ path: `${process.env.SHOTS}/phone-link.png` });
  await page.getByRole('option').first().click();
  await until(async () => (await link())?.startsWith('#a-heading'), 'linked');
}

async function checkRightToLeft() {
  await page.setViewportSize({ width: 800, height: 800 });
  await open('?rtl=1', `${toc}## مقدمة\n\nنص\n\n### التثبيت`);
  await until(async () => (await lines()).length === 2, 'two');
  const [outer, inner] = await page
    .locator('[data-block="contents"]:visible a')
    .evaluateAll((all) =>
      all.map((one) => {
        const range = document.createRange();
        range.selectNodeContents(one);
        return range.getBoundingClientRect().right;
      })
    );
  if (process.env.SHOTS)
    await page.screenshot({ path: `${process.env.SHOTS}/rtl.png` });
  assert.ok(inner < outer - 8, `${inner} ${outer}`);
}

await run({
  ime: checkIme,
  keyboard: checkKeyboard,
  phone: checkPhone,
  rtl: checkRightToLeft,
});
