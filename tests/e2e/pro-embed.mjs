// Run with `node --test tests/e2e/pro-embed.mjs` against the Vite dev server
// or set BASE_URL to a deployment that serves the real online trial.
// For an unpublished build, set TRIAL_ORIGIN when starting Vite.
import { strict as assert } from 'node:assert';
import { after, before, test } from 'node:test';
import { launchBrowser } from './support.mjs';

const origin = process.env.BASE_URL || 'http://localhost:5273';
let browser;
before(async () => {
  browser = await launchBrowser({ channel: undefined });
});
after(() => browser?.close());

async function visitor(t, width, colorScheme) {
  const page = await browser.newPage({
    viewport: { width, height: 1500 },
    colorScheme,
  });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  t.after(async () => {
    await page.close();
    assert.deepEqual(errors, []);
  });
  return page;
}

async function embedded(page, kind = 'page') {
  const stage = `.pro-stage[data-kind="${kind}"]`;
  await page.locator(stage).scrollIntoViewIfNeeded();
  const iframe = page.locator(`${stage}[data-state="ready"] > iframe`);
  await iframe.waitFor();
  const view = await (await iframe.elementHandle()).contentFrame();
  const url = new URL(view.url());
  assert.equal(url.searchParams.get('embed'), kind);
  assert.equal(url.searchParams.get('page'), 'plan');
  return view;
}

const title = (frame) => frame.locator('textarea[placeholder]').first();
const body = (frame) =>
  frame.locator('.page-text[contenteditable="true"]').first();

async function checkSample(frame, expected) {
  await frame
    .waitForFunction(
      (value) =>
        document.querySelector('textarea[placeholder]')?.value === value,
      expected,
      { timeout: 15000 }
    )
    .catch(async (error) => {
      assert.equal(await title(frame).inputValue(), expected, frame.url());
      throw error;
    });
  const table = body(frame).locator('table').first();
  await table.scrollIntoViewIfNeeded();
  assert.match(await table.innerText(), /61%[\s\S]*90%/);
  assert.ok(
    await frame.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth
    )
  );
}

for (const [prefix, expected, width, mode] of [
  ['', 'Walking Maps 3.0 launch plan', 1440, 'dark'],
  ['/zh-CN', '步行地图 3.0 发布计划', 390, 'light'],
]) {
  test(`first visit to ${prefix}/pro`, async (t) => {
    const page = await visitor(t, width, mode);
    const loads = [];
    page.on('request', (request) => {
      const url = new URL(request.url());
      if (
        request.isNavigationRequest() &&
        url.searchParams.get('embed') === 'page'
      )
        loads.push(url.pathname);
    });
    await page.goto(`${origin}${prefix}/pro`);
    const hero = await embedded(page);
    await checkSample(hero, expected);
    const metric = (frame) =>
      body(frame).locator('td').filter({ hasText: '61%' }).first();
    const cell = metric(hero);
    await cell.click();
    await page.keyboard.press('End');
    await page.keyboard.insertText(' edited');
    assert.match(await cell.innerText(), /edited/);
    const tour = await embedded(page, 'tour');
    await checkSample(tour, expected);
    assert.doesNotMatch(await metric(tour).innerText(), /edited/);
    assert.match(await cell.innerText(), /edited/);
    assert.deepEqual(loads, [`${prefix}/try`]);
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth
      )
    );
    const saved = prefix ? '已保存' : 'Saved';
    await hero.getByText(saved, { exact: true }).first().waitFor();
    await page.reload();
    const reopened = await embedded(page);
    assert.equal(await title(reopened).inputValue(), expected);
    assert.match(await metric(reopened).innerText(), /edited/);
  });
}

async function replaceDraft(page, frame, name, text) {
  await title(frame).fill(name);
  await body(frame).locator('p').first().click();
  await page.keyboard.press('ControlOrMeta+a');
  if (text) await page.keyboard.insertText(text);
  else await page.keyboard.press('Backspace');
  await frame
    .getByText(/^(Saved|已保存)$/)
    .first()
    .waitFor();
  assert.equal((await body(frame).innerText()).trim(), text);
}

test('editing the demo first leaves the full-screen trial intact', async (t) => {
  const page = await visitor(t, 390, 'dark');
  await page.goto(`${origin}/pro`);
  const hero = await embedded(page);
  await replaceDraft(page, hero, 'My demo', 'Private embedded notes');
  await page.goto(`${origin}/try`);
  await checkSample(page, 'Walking Maps 3.0 launch plan');
  assert.doesNotMatch(await body(page).innerText(), /Private embedded notes/);
  await page.goto(`${origin}/pro`);
  const reopened = await embedded(page);
  assert.equal(await title(reopened).inputValue(), 'My demo');
  assert.equal(
    (await body(reopened).innerText()).trim(),
    'Private embedded notes'
  );
});

test('the editable demo keeps existing and intentionally cleared drafts separate from full screen', async (t) => {
  const page = await visitor(t, 1440, 'light');
  await page.goto(`${origin}/try`);
  await checkSample(page, 'Walking Maps 3.0 launch plan');
  await replaceDraft(
    page,
    page,
    'Full screen draft',
    'Private full screen notes'
  );

  // A pre-existing full-screen draft must never become the landing demo.
  await page.goto(`${origin}/pro`);
  const first = await embedded(page);
  await checkSample(first, 'Walking Maps 3.0 launch plan');
  assert.doesNotMatch(
    await body(first).innerText(),
    /Private full screen notes/
  );

  await replaceDraft(page, first, 'Demo draft', 'My own notes');
  await page.reload();
  const hero = await embedded(page);
  assert.equal(await title(hero).inputValue(), 'Demo draft');
  assert.equal((await body(hero).innerText()).trim(), 'My own notes');
  await replaceDraft(page, hero, '', '');
  await page.reload();
  const cleared = await embedded(page);
  assert.equal(await title(cleared).inputValue(), '');
  assert.equal((await body(cleared).innerText()).trim(), '');
  await checkSample(
    await embedded(page, 'tour'),
    'Walking Maps 3.0 launch plan'
  );

  await page.goto(`${origin}/try`);
  await body(page).waitFor();
  assert.equal(await title(page).inputValue(), 'Full screen draft');
  assert.equal(
    (await body(page).innerText()).trim(),
    'Private full screen notes'
  );
  await page.getByRole('button', { name: 'Pages', exact: true }).click();
  await page.getByRole('button', { name: 'New page', exact: true }).click();
  await page.waitForURL((url) => {
    const key = url.searchParams.get('page');
    return key && key !== 'launch' && key !== 'plan';
  });
  await body(page).waitFor();
  assert.equal(await title(page).inputValue(), '');
  assert.equal((await body(page).innerText()).trim(), '');
});

// Both entry points must keep the same origin and browser context throughout.
const demo = { path: '/pro', key: 'plan', name: 'Atlas', text: 'Trail notes' };
const full = {
  path: '/try',
  key: 'launch',
  name: 'Harbor',
  text: 'Tide notes',
};

async function openSpace(page, prefix, space) {
  await page.goto(`${origin}${prefix}${space.path}`);
  const frame = space === demo ? await embedded(page) : page;
  await body(frame).waitFor();
  return frame;
}

async function readDraft(frame) {
  return {
    name: await title(frame).inputValue(),
    text: (await body(frame).innerText()).trim(),
  };
}

async function checkDraft(frame, { name, text }) {
  assert.deepEqual(await readDraft(frame), { name, text });
}

async function prepare(page, prefix, first, second) {
  for (const space of [first, second]) {
    const frame = await openSpace(page, prefix, space);
    await replaceDraft(page, frame, space.name, space.text);
  }
  for (const space of [first, second]) {
    await checkDraft(await openSpace(page, prefix, space), space);
  }
}

const row = (dialog, name) =>
  dialog.getByRole('listitem').getByText(name, { exact: true });

async function pages(frame, known) {
  const name = /^(Pages|页面)$/;
  await frame.getByRole('button', { name }).click();
  const dialog = frame.getByRole('dialog', { name });
  await dialog.getByRole('searchbox').waitFor();
  await row(dialog, known).first().waitFor();
  return dialog;
}

// Start from a loaded list and confirm both the filter and its empty state.
async function search(dialog, known, query) {
  const box = dialog.getByRole('searchbox');
  await box.fill(known);
  await row(dialog, known).first().waitFor();
  await box.fill(query);
  await row(dialog, known).first().waitFor({ state: 'hidden' });
  const match = row(dialog, query);
  const empty = dialog.getByText(/^(No pages match|没有匹配的页面)$/);
  await match.or(empty).first().waitFor();
  return match.count();
}

async function choose(frame, known, name) {
  const dialog = await pages(frame, known);
  await row(dialog, name).click();
  await dialog.waitFor({ state: 'hidden' });
  await body(frame).waitFor();
}

async function checkRefusal(frame, prefix, owner) {
  const alert = frame.getByRole('alert');
  const name = prefix
    ? '此处无法打开这个页面'
    : 'This page cannot be opened here';
  // A broken route, missing frame or slow editor must not count as a refusal.
  await alert.getByRole('heading', { name, exact: true }).waitFor();
  const link = alert.getByRole('link');
  await link.waitFor();
  assert.equal(await link.getAttribute('href'), prefix + owner.path);
  assert.equal(
    await frame.locator('textarea, [contenteditable=true]').count(),
    0
  );
  const message = await frame.locator('body').innerText();
  assert.ok(!message.includes(owner.name) && !message.includes(owner.text));
}

async function waitForNewKey(frame, previous) {
  await frame.waitForURL((url) => {
    const key = url.searchParams.get('page');
    return key && key !== previous;
  });
  return new URL(frame.url()).searchParams.get('page');
}

for (const [space, other, prefix] of [
  [full, demo, ''],
  [demo, full, '/zh-CN'],
]) {
  const route = prefix + space.path;
  test(`${route} Pages and search exclude the other draft`, async (t) => {
    const page = await visitor(t, 1440, 'light');
    await prepare(page, prefix, other, space);
    await page.reload();
    const frame = space === demo ? await embedded(page) : page;
    await body(frame).waitFor();
    await checkDraft(frame, space);
    const dialog = await pages(frame, space.name);
    const listed = await row(dialog, other.name).count();
    const found = await search(dialog, space.name, other.name);
    // If a row leaks, verify the read and write paths on our synthetic draft.
    if (found || listed) {
      if (!found) await dialog.getByRole('searchbox').fill('');
      await row(dialog, other.name).click();
      await dialog.waitFor({ state: 'hidden' });
      await checkDraft(frame, other);
      await replaceDraft(page, frame, 'Unexpected edit', 'Changed via Pages');
      await checkDraft(await openSpace(page, prefix, other), other);
    }
    assert.deepEqual({ listed, found }, { listed: 0, found: 0 });
  });

  test(`${route} rejects the other space's old page link`, async (t) => {
    const page = await visitor(t, 1440, 'dark');
    await prepare(page, prefix, other, space);
    const frame = space === demo ? await embedded(page) : page;
    const legacy = new URL(frame.url());
    legacy.searchParams.set('page', other.key);
    await frame.goto(legacy.href);
    await checkRefusal(frame, prefix, other);
    // The old link must stay isolated when revisited through browser history.
    const target = space === demo ? frame : page.mainFrame();
    for (const direction of ['back', 'forward']) {
      const navigation = page.waitForEvent(
        'framenavigated',
        (f) => f === target
      );
      await page.evaluate((step) => history[step](), direction);
      await navigation;
      if (direction === 'back') {
        await body(frame).waitFor();
        await checkDraft(frame, space);
      } else await checkRefusal(frame, prefix, other);
    }
    for (const owner of [space, other]) {
      const reopened = await openSpace(page, prefix, owner);
      await checkDraft(reopened, owner);
      const list = await pages(reopened, owner.name);
      assert.equal(await list.getByRole('listitem').count(), 1);
    }
  });

  test(`${route} can reopen its untitled, new and duplicated pages`, async (t) => {
    const page = await visitor(t, 1440, 'light');
    await prepare(page, prefix, other, space);
    const untitled = prefix ? '无标题' : 'Untitled';
    const note = { name: 'Weekend', text: 'Packing list' };
    const copy = { name: 'Monday', text: 'Grocery list' };
    let frame = await openSpace(page, prefix, space);
    const dialog = await pages(frame, space.name);
    await dialog.getByRole('button', { name: /^(New page|新建页面)$/ }).click();
    const key = await waitForNewKey(frame, space.key);
    await checkDraft(frame, { name: '', text: '' });
    await replaceDraft(page, frame, '', note.text);
    frame = await openSpace(page, prefix, space);
    await choose(frame, space.name, untitled);
    await checkDraft(frame, { name: '', text: note.text });
    await replaceDraft(page, frame, note.name, note.text);

    const menu = await pages(frame, note.name);
    const item = menu.getByRole('listitem').filter({ hasText: note.name });
    await item.getByRole('button', { name: /Actions for|的操作/ }).click();
    await frame
      .getByRole('menuitem', { name: /^(Duplicate|创建副本)$/ })
      .click();
    const copyKey = await waitForNewKey(frame, key);
    assert.equal((await body(frame).innerText()).trim(), note.text);
    await replaceDraft(page, frame, copy.name, copy.text);
    frame = await openSpace(page, prefix, space);
    for (const doc of [note, copy, space]) {
      await choose(frame, space.name, doc.name);
      await checkDraft(frame, doc);
    }

    const opposite = await openSpace(page, prefix, other);
    const list = await pages(opposite, other.name);
    const leaks = [];
    for (const doc of [note, copy]) {
      if (await row(list, doc.name).count()) leaks.push(doc.name);
      if (await search(list, other.name, doc.name))
        leaks.push(`search ${doc.name}`);
      await list.getByRole('searchbox').fill('');
      await row(list, other.name).waitFor();
    }
    assert.deepEqual(leaks, []);
    for (const [id, doc] of [
      [key, note],
      [copyKey, copy],
    ]) {
      const link = new URL(opposite.url());
      link.searchParams.set('page', id);
      await opposite.goto(link.href);
      await checkRefusal(opposite, prefix, { ...doc, path: space.path });
    }
    frame = await openSpace(page, prefix, space);
    for (const doc of [note, copy]) {
      await choose(frame, space.name, doc.name);
      await checkDraft(frame, doc);
    }
    const own = await pages(frame, space.name);
    assert.equal(await own.getByRole('listitem').count(), 3);
  });
}

test('matching titles resolve to the right body in each space and language', async (t) => {
  const page = await visitor(t, 390, 'dark');
  const cases = [
    [demo, '', 'Trail'],
    [full, '/zh-CN', '海港'],
    [full, '', 'Harbor'],
    [demo, '/zh-CN', '山路'],
  ];
  for (const [space, prefix, text] of cases) {
    const name = prefix ? '行程' : 'Notes';
    await replaceDraft(page, await openSpace(page, prefix, space), name, text);
  }
  const results = [];
  for (const [space, prefix, text] of cases) {
    const name = prefix ? '行程' : 'Notes';
    const translated = prefix ? 'Notes' : '行程';
    const frame = await openSpace(page, prefix, space);
    await checkDraft(frame, { name, text });
    const dialog = await pages(frame, name);
    assert.equal(await row(dialog, translated).count(), 0);
    assert.equal(await search(dialog, name, translated), 0);
    const matches = row(dialog, name);
    await dialog.getByRole('searchbox').fill(name);
    await matches.first().waitFor();
    results.push(await matches.count());
    await matches.first().click();
    await dialog.waitFor({ state: 'hidden' });
    results.push((await readDraft(frame)).text);
  }
  assert.deepEqual(
    results,
    cases.flatMap(([, , text]) => [1, text])
  );
});
