import { existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const PRESETS = ['default', 'glass', 'brutalism', 'mouve'];
export const MODES = ['light', 'dark'];
export const SIZES = [
  { name: 'desktop', width: 1296, height: 900 },
  { name: 'mobile', width: 390, height: 844 },
];

export function assert(condition, message) {
  if (!condition) throw new Error('Assertion failed: ' + message);
}

async function loadChromium() {
  const candidates = [process.env.PLAYWRIGHT_MODULE, 'playwright'].filter(
    Boolean
  );
  for (const candidate of candidates) {
    if (candidate.startsWith('/') && !existsSync(candidate)) continue;
    try {
      const specifier = candidate.startsWith('/')
        ? pathToFileURL(candidate).href
        : candidate;
      const mod = await import(specifier);
      if (mod.chromium) return mod.chromium;
    } catch {
      // Try the next candidate.
    }
  }
  throw new Error('Playwright is unavailable. Set PLAYWRIGHT_MODULE.');
}

export async function launchBrowser(options = {}) {
  const chromium = await loadChromium();
  return chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-gpu'],
    ...options,
  });
}

/** `expected` matches addresses that are meant to fail. */
export function trackErrors(page, expected) {
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error' && !expected?.test(msg.location().url))
      errors.push(msg.text());
  });
  page.on('pageerror', (error) => errors.push(String(error)));
  return errors;
}

export async function selectParagraph(page, root, text) {
  const paragraph = root
    .locator('[contenteditable="true"] p', { hasText: text })
    .first();
  await paragraph.click({ position: { x: 80, y: 8 } });
  await page.keyboard.press('Home');
  await page.keyboard.down('Shift');
  await page.keyboard.press('End');
  await page.keyboard.up('Shift');
  await page.waitForTimeout(120);
}

export async function openCommentComposer(page, root) {
  const toolbar = page.locator(
    '[role="toolbar"][aria-label="Selection formatting"]'
  );
  const commentButton = toolbar.getByRole('button', { name: 'Comment' });
  if (!(await commentButton.isVisible())) {
    await selectParagraph(page, root, 'The draft is ready for review.');
  }
  await commentButton.click();
  const input = page.locator('input[aria-label="Write a comment"]');
  await input.waitFor();
  return input;
}

export async function applyStoredTheme(page, preset, mode) {
  await page.evaluate(
    ({ preset, mode }) => {
      localStorage.setItem(
        'heroui-editor-theme',
        JSON.stringify({ preset, mode })
      );
    },
    { preset, mode }
  );
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.evaluate(() => document.fonts?.ready);
  await page.waitForTimeout(220);
}

export async function checkOverflow(page, label) {
  const result = await page.evaluate(() => ({
    doc: document.documentElement.scrollWidth,
    viewport: window.innerWidth,
  }));
  assert(
    result.doc <= result.viewport + 1,
    label + ' horizontal overflow: ' + JSON.stringify(result)
  );
}
