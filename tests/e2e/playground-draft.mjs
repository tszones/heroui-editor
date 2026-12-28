/** Run against the site dev server with BASE_URL=http://127.0.0.1:5273. */
import assert from 'node:assert/strict';
import { launchBrowser } from './support.mjs';

const base = new URL(process.env.BASE_URL ?? 'http://127.0.0.1:5273');
assert(['localhost', '127.0.0.1'].includes(base.hostname));
const browser = await launchBrowser({ channel: undefined });
const context = await browser.newContext();
const editor = '.playground-editor [contenteditable=true]';
const marker = 'Temporary text 临时稿';
const leaks = [];
await context.route('**/*', (route) => {
  const request = route.request();
  const url = new URL(request.url());
  if ((url.href + request.postData()).includes('Temporary'))
    leaks.push(request.method());
  return url.origin === base.origin ? route.continue() : route.abort();
});
await context.addInitScript(() => {
  Object.defineProperty(window, 'sessionStorage', {
    get() {
      throw new DOMException('Storage disabled', 'SecurityError');
    },
  });
});

async function write(page, text) {
  await page
    .locator(`${editor} p`)
    .first()
    .click({ position: { x: 6, y: 8 } });
  await page.keyboard.press('Home');
  await page.keyboard.insertText(text);
}

async function contains(page, text, expected = true) {
  await page.locator(`${editor} p`).first().waitFor();
  assert.equal(
    (await page.locator(editor).innerText()).includes(text),
    expected,
    text
  );
}

async function login(page) {
  await page.locator('.site-header-cta').click();
  await page.waitForURL('**/login?*');
  assert.equal(new URL(page.url()).searchParams.get('next'), '/playground');
  assert.equal(await page.locator(editor).count(), 0);
  assert(!(await page.locator('body').innerText()).includes(marker));
}

async function reload(page, cancel) {
  const dialog = page.waitForEvent('dialog', { timeout: 5000 });
  await page.evaluate(() => {
    setTimeout(() => location.reload(), 0);
  });
  const prompt = await dialog;
  assert.equal(prompt.type(), 'beforeunload');
  if (cancel) await prompt.dismiss();
  else await Promise.all([page.waitForEvent('load'), prompt.accept()]);
}

try {
  const page = await context.newPage();
  const address = new URL(
    '/playground?ui=shadcn&preset=toolbar-bottom#sample',
    base
  ).href;
  await page.goto(address);
  await write(page, marker);
  const other = await context.newPage();
  await other.goto(address);
  await contains(other, marker, false);
  await write(other, 'Second draft');
  await login(other);
  await other.goBack();
  await contains(other, 'Second draft');
  await other.close();

  await login(page);
  await page.goBack();
  await contains(page, marker);
  assert.equal(page.url(), address);
  await contains(page, 'Second draft', false);
  assert(
    !(await page
      .locator(editor)
      .evaluate((node) => node.contains(document.activeElement)))
  );
  await page.locator(editor).focus();
  await page.keyboard.press('Control+z');
  await contains(page, marker, false);
  await page.goForward();
  await page.waitForURL('**/login?*');
  await page.goBack();
  await page.locator(editor).focus();
  await page.keyboard.press('Control+Shift+z');
  await contains(page, marker);
  await write(page, 'Newer');
  await login(page);
  // Simulate following next in the same document, without authenticating.
  await page.evaluate(() =>
    history.replaceState(null, '', '/playground?ui=shadcn')
  );
  await contains(page, 'Newer');
  assert.equal(page.url(), address);
  await reload(page, true);
  await contains(page, 'Newer');
  await write(page, 'Still editable');
  await contains(page, 'Still editable');
  await reload(page, false);
  await contains(page, marker, false);

  await write(page, marker);
  await page.getByRole('button', { name: 'Reset document' }).click();
  await contains(page, marker, false);
  assert(
    await page.evaluate(() =>
      dispatchEvent(new Event('beforeunload', { cancelable: true }))
    )
  );
  await login(page);
  await page.goBack();
  await contains(page, marker, false);
  await write(page, marker);
  await login(page);
  await page.evaluate(() =>
    history.pushState(null, '', '/playground?preset=minimal')
  );
  await contains(page, marker, false);
  await write(page, 'Different document');
  await page.goBack();
  await page.goBack();
  await contains(page, marker);
  await contains(page, 'Different document', false);
  await login(page);
  // Use the existing in-memory test seam. No account or form is involved.
  await page.evaluate(async () => {
    const session = await import('/lib/session-module.ts');
    session.forceSessionUser('synthetic-user');
  });
  await page.goBack();
  await contains(page, marker, false);
  assert.deepEqual(leaks, []);
  console.log(
    'Playground history, reload, reset, tab and identity isolation passed.'
  );
} finally {
  await browser.close();
}
