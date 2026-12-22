import { fileURLToPath } from 'node:url';
import { launchBrowser, trackErrors } from './support.mjs';

export const base = process.env.BASE_URL ?? 'http://127.0.0.1:5323';
const fixture = fileURLToPath(new URL('./block-fixture.html', import.meta.url));

/** `chromium`, `firefox` or `webkit`. */
export const engine = process.env.BROWSER ?? 'chromium';

export async function launchEngine() {
  if (engine === 'chromium') return launchBrowser();
  const playwright = await import('playwright');
  return playwright[engine].launch();
}

/** Opens the fixture with a document in the notation of `tests/block-doc.ts`. */
export async function openFixture(
  browser,
  { doc, query = {}, engines: _, ...options }
) {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    // The other engines let a page read what it copied itself.
    permissions:
      engine === 'chromium' ? ['clipboard-read', 'clipboard-write'] : [],
    ...options,
  });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  const errors = trackErrors(page);
  const search = new URLSearchParams(query);
  if (doc) search.set('doc', doc);
  await page.goto(`${base}/@fs${fixture}?${search}`, { timeout: 60000 });
  await page.waitForFunction(() => window.blocks?.editors[0], null, {
    timeout: 60000,
  });
  const content = page.locator('[aria-label="Fixture 1"]');
  await content.waitFor();
  return { context, page, errors, content };
}

export const readDoc = (page, index = 0) =>
  page.evaluate((i) => window.blocks.read(i), index);
export const readJson = (page, index = 0) =>
  page.evaluate((i) => window.blocks.json(i), index);

export const handle = (page) =>
  page.getByRole('button', { name: /^(Block actions|块操作)$/ });

/** Hovers a block, or taps it, and opens the menu from its handle. */
export async function openMenu(page, block, { touch = false } = {}) {
  if (touch) await block.tap();
  else await block.hover();
  const grip = handle(page);
  if (touch) await grip.tap();
  else await grip.click();
  const menu = page.getByRole('menu').first();
  await menu.waitFor();
  return menu;
}

/** Picks an action by its path, for example `['Turn into', 'Heading 1']`. */
export async function choose(page, ...path) {
  for (const [index, name] of path.entries()) {
    const menu = page.getByRole('menu').nth(index);
    const item = menu
      .getByRole('menuitem', { name, exact: true })
      .or(menu.getByRole('menuitemradio', { name, exact: true }));
    await item.first().click();
  }
  await page.getByRole('menu').first().waitFor({ state: 'detached' });
}

/** Waits until a closed menu has given the focus back to the document. */
export const focused = (page) =>
  page.waitForFunction(() =>
    document.activeElement?.closest('[aria-label^="Fixture"]')
  );

/** Names in the first level of the open menu. */
export const menuNames = (page) =>
  page
    .getByRole('menu')
    .first()
    .getByRole('menuitem')
    .locator('[data-slot="label"]')
    .allTextContents();

/**
 * Runs named cases, each on a page of its own. A browser error fails the case,
 * and one failure does not hide the next. `ONLY=text` picks cases by name, and
 * `engines` names the browsers a case can run in.
 */
export function createChecks(browser) {
  const passed = [];
  const failed = [];
  return {
    async check(name, options, run) {
      if (process.env.ONLY && !name.includes(process.env.ONLY)) return;
      if (options.engines && !options.engines.includes(engine)) return;
      let context;
      try {
        const opened = await openFixture(browser, options);
        context = opened.context;
        await run(opened);
        // A notice that sizes settle one frame later. Nothing is wrong then.
        const errors = opened.errors.filter(
          (error) => !String(error).includes('ResizeObserver loop')
        );
        if (errors.length) throw new Error(errors.join('\n'));
        passed.push(name);
      } catch (error) {
        failed.push(name);
        console.error(`FAIL ${name}\n${error.message}\n`);
      } finally {
        await context?.close();
      }
    },
    async finish() {
      await browser.close();
      console.log(JSON.stringify({ passed, failed }, null, 2));
      if (failed.length) process.exit(1);
    },
  };
}

export const same = (actual, expected, label) => {
  if (actual === expected) return;
  throw new Error(`${label}\nexpected:\n${expected}\nreceived:\n${actual}`);
};

/** Lets the editor and the frame after it finish. */
export const settle = (page) => page.waitForTimeout(120);

/** First line of every selected block. */
export const selectedBlocks = (page, index = 0) =>
  page.evaluate((i) => window.blocks.selected(i).join(' | '), index);
