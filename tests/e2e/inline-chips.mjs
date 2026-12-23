/**
 * Things that stand in a sentence: inserted, changed, undone, copied, deleted,
 * with the mouse, the keyboard, an input method and a finger.
 *
 *   BASE_URL=http://127.0.0.1:5273 node tests/e2e/inline-chips.mjs
 */
import assert from 'node:assert/strict';
import {
  browser,
  editor,
  open as openPage,
  page,
  read,
  run,
  until,
} from './defined-block-support.mjs';

const open = (query = '') => openPage(query, 'inline-chips');
const chip = (type) => editor.locator(`[data-inline="${type}"]`);
const panel = page.locator('[data-inline-panel]');
const press = async (...keys) => {
  for (const key of keys) await page.keyboard.press(key);
};
const say = (nodes) =>
  nodes
    .map(({ type, text, children }) =>
      children ? say(children) : type === 'text' ? text : `<${type} ${text}>`
    )
    .join('');
const expectText = async (wanted) => {
  try {
    await until(async () => say(await read()) === wanted, 'text');
  } catch {
    assert.equal(say(await read()), wanted);
  }
};
const insert = (type, data) =>
  page.evaluate(
    async ([name, fields]) => {
      await window.tools.insert(name, fields);
    },
    [type, data]
  );
const caretOffset = () =>
  page.evaluate(() =>
    window.editor
      .getEditorState()
      .read(() => window.editor.getEditorState()._selection?.anchor?.offset)
  );
const slash = async (word) => {
  await page.keyboard.type(`/${word}`);
  await page.getByRole('option').first().waitFor();
  await press('Enter');
};
const day = (days) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const two = (value) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
};

async function checkMiddle() {
  await open();
  await page.keyboard.type('Sign-in is and more');
  for (let offset = 18; offset >= 10; offset--) {
    await press('ArrowLeft');
    await until(async () => (await caretOffset()) === offset, 'caret');
  }
  await page.keyboard.type(' ');
  await slash('status');
  await expectText('Sign-in is <status To do> and more');
  await page.keyboard.type(' now');
  await expectText('Sign-in is <status To do> now and more');
  await chip('status').getByRole('button').click();
  await panel.getByRole('option', { name: 'Done' }).click();
  await expectText('Sign-in is <status Done> now and more');
  await panel.waitFor({ state: 'detached' });
  await page.keyboard.type('!');
  await expectText('Sign-in is <status Done>! now and more');
  await press('Control+z', 'Control+z');
  await expectText('Sign-in is <status To do> now and more');
  await press('Control+Shift+z');
  await expectText('Sign-in is <status Done> now and more');
}

async function checkDelete() {
  await open();
  await page.keyboard.type('A ');
  await insert('rating', { value: 3 });
  await expectText('A <rating ★★★☆☆>');
  await press('Backspace');
  await expectText('A <rating ★★★☆☆>');
  await editor.locator('[data-inline-selected]').waitFor();
  await press('Backspace');
  await expectText('A ');
  await page.keyboard.type('B');
  await expectText('A B');
  await press('Control+z', 'Control+z');
  await expectText('A <rating ★★★☆☆>');
  // Typing with it selected goes on behind it.
  await press('Control+End', 'ArrowLeft');
  await editor.locator('[data-inline-selected]').waitFor();
  await page.keyboard.type('ok');
  await expectText('A <rating ★★★☆☆>ok');
}

async function checkKeyboard() {
  await open('?locale=zh-CN');
  // Only what fits in a sentence.
  await page.keyboard.type('登录页 /');
  await page.getByRole('option').first().waitFor();
  assert.equal(await page.getByRole('option').count(), 4);
  await page.keyboard.type('状态');
  await until(
    async () => (await page.getByRole('option').count()) === 1,
    'one option'
  );
  await press('Enter');
  await expectText('登录页 <status 未开始>');
  await press('Backspace', 'Backspace', 'Backspace');
  await expectText('登录页');
  await insert('status', { status: 'doing', name: '进行中', tone: 'accent' });
  await press('ArrowLeft');
  await page.getByText('状态：进行中').first().waitFor({ state: 'attached' });
  await press('Enter');
  await panel.getByRole('option', { name: '进行中' }).waitFor();
  await press('ArrowDown', 'Enter');
  await expectText('登录页<status 待确认>');
  await page.keyboard.type('。');
  await expectText('登录页<status 待确认>。');
  assert.equal(
    await chip('status').getByRole('button').getAttribute('aria-label'),
    '状态：待确认'
  );
  // One of their own, offered again in the next one.
  await press('ArrowLeft', 'ArrowLeft', 'Enter');
  await panel.getByRole('textbox').fill('等设计');
  await press('Enter');
  await expectText('登录页<status 等设计>。');
  await press('End');
  await insert('status', {});
  await chip('status').nth(1).getByRole('button').click();
  await panel.getByRole('option', { name: '等设计' }).click();
  await expectText('登录页<status 等设计>。<status 等设计>');
}

async function checkDates() {
  await open();
  await page.keyboard.type('Due @tom');
  await page.getByRole('option', { name: /^tomorrow/ }).waitFor();
  await press('Enter');
  await expectText(`Due <date ${day(1)}>`);
  await page.keyboard.type(' or @');
  await page.getByRole('option', { name: '小林' }).waitFor();
  assert.equal(await page.getByRole('option').count(), 3);
  await page.keyboard.type('12-25');
  await page.getByRole('option').first().waitFor();
  await press('Enter');
  await until(
    async () => /<date \d{4}-12-25>$/.test(say(await read())),
    'date'
  );
  await press('End');
  await insert('date', { date: day(-2), look: 'due' });
  await chip('date').last().getByText('2 days overdue').waitFor();
  await chip('date').last().getByRole('button').click();
  await panel.getByRole('button', { name: 'today' }).last().click();
  await chip('date').last().getByText('Due today').waitFor();
}

async function checkPointer() {
  await open();
  await insert('progress', { value: 20 });
  const slider = chip('progress').getByRole('slider');
  const box = await chip('progress')
    .locator('[data-slot=slider-track]')
    .boundingBox();
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + box.width * 0.24, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.6, y, { steps: 6 });
  await page.mouse.move(box.x + box.width * 0.8, y, { steps: 6 });
  await page.mouse.up();
  await until(async () => /<progress [78]\d%>/.test(say(await read())), 'drag');
  assert.equal(await slider.count(), 1);
  await editor.click({ position: { x: 300, y: 200 } });
  await press('Control+z');
  await expectText('<progress 20%>');
  await editor.click({ position: { x: 300, y: 200 } });
  await press('Control+End');
  await insert('rating', {});
  await chip('rating').getByRole('radio').nth(3).click();
  await expectText('<progress 20%><rating ★★★★☆>');
  await panel.getByRole('radio', { name: 'Face' }).click();
  await until(
    async () => (await read())[0].children[1].look === 'face',
    'look'
  );
}

async function checkIme() {
  await open('?locale=zh-CN');
  const session = await page.context().newCDPSession(page);
  const compose = async (letters, word) => {
    for (let end = 1; end <= letters.length; end++)
      await session.send('Input.imeSetComposition', {
        text: letters.slice(0, end),
        selectionStart: end,
        selectionEnd: end,
      });
    await session.send('Input.insertText', { text: word });
    await page.waitForTimeout(60);
  };
  await insert('status', { status: 'done', name: '已完成', tone: 'success' });
  await compose('hou', '后');
  await compose('mian', '面');
  await expectText('<status 已完成>后面');
  await press('Home');
  await compose('qian', '前');
  await expectText('前<status 已完成>后面');
  await press('End');
  await insert('date', { date: '2026-12-25' });
  await insert('rating', { value: 5 });
  await compose('hao', '好');
  await expectText('前<status 已完成>后面<date 2026-12-25><rating ★★★★★>好');
}

async function checkPlaces() {
  await open();
  const text = (value) => ({ type: 'text', text: value, version: 1 });
  const holder = (type, children, fields = {}) => ({
    type,
    version: 1,
    direction: null,
    format: '',
    indent: 0,
    children,
    ...fields,
  });
  const status = {
    type: 'status',
    version: 1,
    status: 'done',
    name: 'Done',
    tone: 'success',
    look: 'dot',
  };
  const date = { type: 'date', version: 1, date: '2026-12-25', look: 'full' };
  const cell = holder('tablecell', [holder('paragraph', [text('c '), date])], {
    colSpan: 1,
    rowSpan: 1,
    headerState: 0,
    backgroundColor: null,
  });
  const children = [
    holder('heading', [text('h '), status], { tag: 'h2' }),
    holder('list', [holder('listitem', [text('l '), date], { value: 1 })], {
      listType: 'bullet',
      start: 1,
      tag: 'ul',
    }),
    holder('quote', [text('q '), status]),
    holder('table', [holder('tablerow', [cell])], { colWidths: [200] }),
  ];
  await page.evaluate(
    (root) => {
      const { editor } = window;
      editor.setEditorState(editor.parseEditorState(JSON.stringify({ root })));
    },
    holder('root', children)
  );
  const wanted =
    'h <status Done>l <date 2026-12-25>q <status Done>c <date 2026-12-25>';
  await expectText(wanted);
  const before = JSON.stringify(await read());
  const back = async (format) => {
    await page.evaluate((name) => {
      const { tools, editor } = window;
      const text = tools[`export${name}`](editor);
      tools[`import${name}`](editor, text);
    }, format);
    await expectText(wanted);
  };
  await back('Html');
  await back('Markdown');
  assert.match(
    await page.evaluate(() => window.tools.exportMarkdown(window.editor)),
    /^## h :status\[Done\]\{"look":"dot"\}/
  );
  assert.equal(
    JSON.stringify(await read()).split('"look":"dot"').length,
    before.split('"look":"dot"').length
  );
  const reader = page.getByRole('region', { name: 'Reader', exact: true });
  await reader.getByRole('img', { name: 'Status: Done' }).first().waitFor();
  const plain = page.getByRole('region', { name: 'Plain reader' });
  await plain.getByRole('heading', { name: 'h Done' }).waitFor();
  const html = await page.evaluate(() =>
    window.tools.renderDocumentHtml(window.editor.getEditorState().toJSON())
  );
  assert.match(html, /<span data-inline="status"[^>]*>Done<\/span>/);
}

async function checkCopy() {
  await open();
  await page.keyboard.type('One ');
  await insert('status', { status: 'done', name: 'Done', tone: 'success' });
  await page.keyboard.type(' end');
  await press('Control+a', 'Control+c');
  assert.equal(
    (await page.evaluate(() => navigator.clipboard.readText())).trim(),
    'One Done end'
  );
  await press('Control+End', 'Enter', 'Control+v');
  await expectText('One <status Done> endOne <status Done> end');
}

async function checkPhone() {
  const context = await browser.newContext({
    viewport: { width: 390, height: 780 },
    hasTouch: true,
    isMobile: true,
  });
  const phone = await context.newPage();
  await phone.goto(page.url());
  const text = phone
    .locator('[contenteditable="true"][role="textbox"]')
    .first();
  await text.waitFor();
  for (const type of ['status', 'date', 'progress', 'rating']) {
    await text.tap();
    await phone.evaluate(async (name) => {
      await window.tools.insert(
        name,
        name === 'progress'
          ? { look: 'ring' }
          : name === 'rating'
            ? { look: 'number' }
            : {}
      );
    }, type);
    await text
      .locator(`[data-inline="${type}"]`)
      .getByRole('button')
      .first()
      .tap();
    const open = phone.locator('[data-inline-panel]');
    await open.waitFor();
    await phone.waitForTimeout(300);
    const box = await open.boundingBox();
    assert(
      box.x >= 0 && box.x + box.width <= 390,
      `${type}: ${box.x} ${box.width}`
    );
    assert(
      box.y >= 0 && box.y + box.height <= 780,
      `${type}: ${box.y} ${box.height}`
    );
    if (process.env.SHOTS)
      await phone.screenshot({
        path: `${process.env.SHOTS}/phone-${type}.png`,
      });
    await phone.keyboard.press('Escape');
    await open.waitFor({ state: 'detached' });
  }
  const width = await phone.evaluate(
    () => document.documentElement.scrollWidth
  );
  assert.equal(width, 390);
  await context.close();
}

await run({
  middle: checkMiddle,
  delete: checkDelete,
  keyboard: checkKeyboard,
  dates: checkDates,
  pointer: checkPointer,
  ime: checkIme,
  places: checkPlaces,
  copy: checkCopy,
  phone: checkPhone,
});
