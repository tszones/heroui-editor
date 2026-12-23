import { isLocal } from './site-patrol-pages.mjs';

/** Records browser errors and failed requests; other origins never fail a run. */
export function watchPage(page, origin, issues) {
  const own = (url) => url.startsWith(origin);
  // The Vite dev server has no Worker behind it, so /api/* is absent there.
  const skipped = (url) => isLocal(origin) && url.startsWith(origin + '/api/');
  page.on('pageerror', (error) => {
    // Embedded videos and posts report their own script errors here too.
    const source = /https?:\/\/[^\s)]+/.exec(error.stack ?? '')?.[0];
    if (!source || own(source)) issues.push(['error', String(error)]);
  });
  page.on('console', (message) => {
    if (message.type() !== 'error') return;
    const url = message.location().url;
    if (message.text().startsWith('Failed to load resource')) return;
    if (!url || own(url)) issues.push(['console', message.text()]);
  });
  page.on('response', (response) => {
    const url = response.url();
    if (response.status() >= 400 && own(url) && !skipped(url))
      issues.push(['http', `${response.status()} ${url.slice(origin.length)}`]);
  });
  page.on('requestfailed', (request) => {
    const url = request.url();
    const reason = request.failure()?.errorText ?? 'failed';
    if (own(url) && !skipped(url) && reason !== 'net::ERR_ABORTED')
      issues.push(['http', `${reason} ${url.slice(origin.length)}`]);
  });
}

/** Scrolls the whole page once so lazy sections and images really load. */
export async function scrollThrough(page) {
  await page.evaluate(async () => {
    const step = window.innerHeight * 0.8;
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo({ top: y, behavior: 'instant' });
      await new Promise((resolve) => setTimeout(resolve, 40));
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  });
}

export async function checkLayout(page, locale, issues) {
  const state = await page.evaluate(() => {
    const root = document.documentElement;
    const width = root.clientWidth;
    window.scrollTo({ left: 400, behavior: 'instant' });
    const scrolled = window.scrollX;
    window.scrollTo({ left: 0, behavior: 'instant' });
    const wide = [...document.querySelectorAll('body *')]
      .filter((element) => {
        const box = element.getBoundingClientRect();
        return box.width > 0 && box.right > width + 1;
      })
      .slice(0, 3)
      .map((e) => `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`);
    return {
      scrolled,
      wide,
      lang: root.lang,
      heading: document.querySelector('h1')?.textContent?.trim() ?? '',
      broken: [...document.images]
        .filter((image) => image.complete && image.naturalWidth === 0)
        .map((image) => image.getAttribute('src'))
        // Lexical marks decorator edges with an empty <img>.
        .filter(Boolean),
    };
  });
  if (state.scrolled > 0)
    issues.push(['overflow', `${state.scrolled}px: ${state.wide.join(' ')}`]);
  if (state.lang !== locale.id) issues.push(['locale', `lang=${state.lang}`]);
  if (!state.heading) issues.push(['content', 'page has no heading']);
  for (const source of state.broken) issues.push(['image', String(source)]);
}

async function visibleEditor(page) {
  const editors = page.locator('[contenteditable="true"]');
  await editors.first().waitFor({ timeout: 15000 });
  for (let index = 0; index < (await editors.count()); index += 1)
    if (await editors.nth(index).isVisible()) return editors.nth(index);
  throw new Error('no visible editor');
}

async function step(name, action) {
  try {
    return await action();
  } catch (error) {
    throw new Error(`${name}: ${String(error.message).split('\n')[0]}`);
  }
}

/**
 * Runs in the page: the Bold button of the toolbar nearest to the selection. A
 * phone keeps that toolbar at an edge of the screen or of the editor, so the
 * distance has no limit, but it must be on screen.
 */
function nearestButton({ bar, bold }) {
  const text = getSelection()?.getRangeAt(0).getBoundingClientRect();
  const boxOf = (button) =>
    button.closest('[role="toolbar"]').getBoundingClientRect();
  const away = (button) => {
    const box = boxOf(button);
    return (
      Math.max(text.top - box.bottom, box.top - text.bottom, 0) +
      Math.max(text.left - box.right, box.left - text.right, 0)
    );
  };
  const [nearest] = [
    ...document.querySelectorAll(
      `[role="toolbar"][aria-label="${bar}"] [aria-label="${bold}"]`
    ),
  ]
    .filter((button) => {
      const { top, bottom } = boxOf(button);
      return (
        top >= 0 &&
        bottom <= innerHeight &&
        button.checkVisibility({ visibilityProperty: true })
      );
    })
    .sort((left, right) => away(left) - away(right));
  return nearest ?? null;
}

async function boldLine(page, locale, line) {
  await page.keyboard.press('Shift+Home');
  await step('bold from the selection toolbar', async () => {
    // The components page shows a dozen of these toolbars: use the one that
    // belongs to this selection, not the last one on the page.
    const bold = await page.waitForFunction(nearestButton, locale, {
      timeout: 5000,
    });
    await bold.asElement().click({ timeout: 5000 });
    await line.locator('strong, b').first().waitFor({ timeout: 5000 });
  });
}

/** An editor that only takes text: type, then format the line. */
export async function checkHeadline(page, locale) {
  const editor = await step('find editor', () => visibleEditor(page));
  await editor.focus();
  await page.keyboard.press('Control+End');
  await page.keyboard.type(' patrol check');
  const typed = editor.filter({ hasText: 'patrol check' });
  await step('type in the headline', () => typed.waitFor({ timeout: 5000 }));
  await boldLine(page, locale, typed);
}

/** Type, open and use the slash menu, then format from the selection toolbar. */
export async function checkEditing(page, locale) {
  const editor = await step('find editor', () => visibleEditor(page));
  await editor.scrollIntoViewIfNeeded();
  await editor.focus();
  await page.keyboard.press('Control+End');
  // A person leaves at least a frame between keys; scrolling closes the menu.
  await page.keyboard.press('Enter');
  await page.waitForTimeout(150);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(150);
  // The components page also shows menus that are always open.
  const shown = '[role="listbox"][data-editor-scroll]';
  await page.evaluate((selector) => {
    for (const menu of document.querySelectorAll(selector))
      menu.dataset.shown = '';
  }, shown);
  const menu = page.locator(`${shown}:not([data-shown])`).last();
  const typed = editor.locator('h1', { hasText: 'patrol check' });
  await page.keyboard.type('/');
  await step('open slash menu', () => menu.waitFor({ timeout: 5000 }));
  await step('pick Heading 1', async () => {
    await menu.getByRole('option').nth(1).click({ timeout: 5000 });
    await menu.waitFor({ state: 'detached', timeout: 5000 });
  });
  await page.keyboard.type('patrol check');
  await step('type a heading', () => typed.waitFor({ timeout: 5000 }));
  await boldLine(page, locale, typed);
}
