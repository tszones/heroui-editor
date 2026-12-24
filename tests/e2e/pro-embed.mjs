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
  await frame.getByText('Saved', { exact: true }).first().waitFor();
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

  // Simulate an edit saved through the original embedded address.
  await page.goto(`${origin}/try?embed=page&page=plan&theme=default`);
  await body(page).waitFor();
  await replaceDraft(page, page, 'Demo draft', 'My own notes');

  await page.goto(`${origin}/pro`);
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
