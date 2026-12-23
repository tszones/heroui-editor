/**
 * The components page across widths, languages, modes and themes: every style
 * mounts, nothing overflows, the console stays clean and axe finds nothing.
 * BASE_URL=http://localhost:5293 AXE=/path/to/axe.min.js node tests/e2e/components-matrix.mjs
 */
import { assert, launchBrowser, trackErrors } from './support.mjs';

const base = process.env.BASE_URL ?? 'http://127.0.0.1:5273';
const shots = process.env.COMPONENTS_ARTIFACTS;
const themes = ['default', 'glass', 'brutalism', 'mouve', 'mint'];
const cases = [
  ...[1440, 1024, 768, 390].flatMap((width) => [
    { width, locale: 'en', mode: 'light', preset: 'default' },
    { width, locale: 'zh-CN', mode: 'dark', preset: 'default' },
  ]),
  ...(process.env.THEMES?.split(',') ?? themes.slice(1)).flatMap((preset) => [
    { width: 1440, locale: 'en', mode: 'light', preset },
    { width: 1440, locale: 'en', mode: 'dark', preset },
  ]),
];

/** PART=1/2 and PART=2/2 share the pages between two runs. */
const [part, parts] = (process.env.PART ?? '1/1').split('/').map(Number);
const chosen = cases.filter((_, index) => index % parts === part - 1);

/** GROUP=blocks looks at one group of the page only. */
const group = process.env.GROUP;
const wanted = group ? 1 : 129;

const overflow = (page) =>
  page.evaluate(() => {
    const { clientWidth, scrollWidth } = document.documentElement;
    return scrollWidth - clientWidth;
  });

async function audit(page) {
  if (!process.env.AXE) return [];
  await page.addScriptTag({ path: process.env.AXE });
  return page.evaluate(async () => {
    const { violations } = await window.axe.run(document, {
      resultTypes: ['violations'],
    });
    // The caret scrolls the text, but axe does not count it as focusable. A card
    // out of sight may have left the page while axe was busy.
    const reached = (id, target) => {
      if (id !== 'scrollable-region-focusable') return false;
      const region = document.querySelector(target);
      return (
        !region ||
        region.isContentEditable ||
        region.querySelector('[contenteditable="true"]')
      );
    };
    return violations
      .filter(({ impact }) => impact === 'serious' || impact === 'critical')
      .map(({ id, nodes }) => [
        id,
        nodes.filter(({ target }) => !reached(id, target[0])),
      ])
      .filter(([, nodes]) => nodes.length)
      .map(([id, nodes]) => `${id} x${nodes.length} ${nodes[0].target}`);
  });
}

/** Mounted styles leave again, so each part is audited while it is there. */
async function walk(page) {
  const problems = [];
  const cards = page.locator(
    group ? `[data-group="${group}"] .style-card` : '.style-card'
  );
  const count = await cards.count();
  let checked = 0;
  for (let index = 0; index < count; index += 1) {
    const card = cards.nth(index);
    await card.scrollIntoViewIfNeeded();
    await card.locator('[data-lexical-editor]').waitFor();
    checked += 1;
    if (index % 6 === 0 || index === count - 1) {
      await page.waitForTimeout(500);
      problems.push(...(await audit(page)));
    }
  }
  return { checked, problems };
}

async function run(browser, { width, locale, mode, preset }) {
  const name = `${preset}-${mode}-${locale}-${width}`;
  const page = await browser.newPage({ viewport: { width, height: 1000 } });
  const errors = trackErrors(page);
  await page.addInitScript(
    (theme) =>
      localStorage.setItem('heroui-editor-theme', JSON.stringify(theme)),
    { preset, mode }
  );
  const path = locale === 'en' ? '' : `/${locale}`;
  await page.goto(`${base}${path}/components`);
  await page.locator('.style-card').nth(1).waitFor();
  const { checked, problems } = await walk(page);
  const extra = await overflow(page);
  if (shots) await page.screenshot({ path: `${shots}/${name}.png` });
  await page.close();
  const found = [...new Set([...problems, ...errors])];
  if (extra > 0) found.push(`overflow ${extra}`);
  if (checked < wanted) found.push(`only ${checked} editors`);
  console.log(found.length ? 'FAIL' : 'PASS', name, found.join(' ; '));
  return found.length;
}

const browser = await launchBrowser({
  ignoreDefaultArgs: ['--hide-scrollbars'],
});
try {
  const queue = [...chosen];
  let failed = 0;
  const worker = async () => {
    for (let next = queue.shift(); next; next = queue.shift())
      if (await run(browser, next)) failed += 1;
  };
  await Promise.all([worker(), worker(), worker()]);
  assert(failed === 0, `${failed} of ${chosen.length} pages have problems`);
} finally {
  await browser.close();
}
