import { join } from 'node:path';
import { CannotTest, EditorPage } from './editor-page.mjs';

const LIMIT = 40_000;
/** Noise from the browser itself, not from the page. */
const ignored = [/ResizeObserver loop/];
/** What a browser logs for a file that a scene keeps from it on purpose. */
const missingFile =
  /Failed to load resource|ERR_INTERNET_DISCONNECTED|access control checks|Loading (module|failed)|Button failed to load|downloadable font: download failed/i;

async function openPage(instance, browser, test) {
  const context = await instance.newContext({
    locale: 'en-US',
    reducedMotion: 'reduce',
    ...browser.context,
    ...test.context,
  });
  context.setDefaultTimeout(10_000);
  // The first pages load while the browser itself is still starting.
  context.setDefaultNavigationTimeout(30_000);
  if (browser.platform)
    await context.addInitScript((platform) => {
      Object.defineProperty(navigator, 'platform', { get: () => platform });
    }, browser.platform);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('console', (message) => {
    if (message.type() !== 'error') return;
    if (test.losesFiles && missingFile.test(message.text())) return;
    errors.push(message.text());
  });
  return { page, errors, close: () => context.close() };
}

function withinLimit(work, limit = LIMIT) {
  let timer;
  const over = new Promise((_, reject) => {
    timer = setTimeout(
      () => reject(new Error(`took longer than ${limit / 1000} seconds`)),
      limit
    );
  });
  return Promise.race([work, over]).finally(() => clearTimeout(timer));
}

const noClipboard = (browser) =>
  browser.clipboard === false && '无界面的 WebKit 读不到剪贴板里的内容';

async function attempt(t, test, errors) {
  const reason =
    test.skip?.(t.browser) || (t.usesClipboard && noClipboard(t.browser));
  if (reason) throw new CannotTest(reason);
  await withinLimit(test.run(t), test.limit ?? t.browser.limit);
  await t.page.collectErrors?.();
  const real = errors.find((text) => !ignored.some((rule) => rule.test(text)));
  if (real) throw new Error(`page error: ${real}`);
}

/** Runs one test in its own context and says how it went. */
export async function runTest({
  instance,
  name,
  browser,
  scene,
  test,
  round,
  base,
  out,
}) {
  const started = Date.now();
  const { page, errors, close } = await openPage(instance, browser, test);
  const t = new EditorPage({ page, browser, base });
  t.usesClipboard = scene.clipboard || test.clipboard;
  const result = {
    scene: scene.id,
    test: test.id,
    title: test.title,
    round,
    status: 'pass',
  };
  try {
    await attempt(t, test, errors);
  } catch (error) {
    result.status = error instanceof CannotTest ? 'untestable' : 'fail';
    result.again = error.again;
    result.reason = String(error.message)
      .split('\n')
      .slice(0, 4)
      .join(' ')
      .slice(0, 600);
  }
  if (result.status === 'fail') {
    result.shot = `${name}-${scene.id}-${test.id}-${round}.png`;
    await page.screenshot({ path: join(out, result.shot) }).catch(() => {});
    result.document = await t.markdown().catch(() => null);
  }
  if (t.notes.length) result.notes = t.notes;
  await t.closeInput();
  await close();
  result.ms = Date.now() - started;
  return result;
}
