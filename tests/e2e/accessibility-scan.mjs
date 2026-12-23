/**
 * Every page of the built site: axe in every theme, light and dark, then the
 * whole page with Tab, looking for a stop without a name, without a visible
 * focus, or under something else.
 *
 * BASE_URL=http://localhost:5514 AXE=/path/to/axe.min.js node tests/e2e/accessibility-scan.mjs
 *
 * PAGES=/docs/blocks,/playground scans only these. THEMES=default,mint and
 * WIDTH=390 narrow it down. Exits with 1 when axe finds something serious.
 */
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import {
  DESIGN_PRESETS,
  LEGACY_PRESETS,
} from '../../site/lib/theme-presets.ts';

const { BASE_URL, AXE, PAGES, THEMES, WIDTH = '1440' } = process.env;
if (!BASE_URL || !AXE) throw new Error('Set BASE_URL and AXE');

const axe = await readFile(AXE, 'utf8');
const themes = THEMES?.split(',') ?? [...DESIGN_PRESETS, ...LEGACY_PRESETS];
/** In every theme. The other rules do not depend on colors. */
const inThemes = ['color-contrast', 'target-size', 'link-in-text-block'];
/** Off by default in axe, and part of 2.5.3. */
const extra = { 'label-content-name-mismatch': { enabled: true } };
const levels = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function sitePages() {
  if (PAGES) return PAGES.split(',');
  const sitemap = await (await fetch(`${BASE_URL}/sitemap.xml`)).text();
  const pages = [...sitemap.matchAll(/<loc>([^<]+)/g)].map(
    ([, address]) => new URL(address).pathname
  );
  // Not in the sitemap, but people get there.
  return [...new Set([...pages, '/login', '/register', '/nowhere'])];
}

async function open(browser, path) {
  const context = await browser.newContext({
    viewport: { width: Number(WIDTH), height: 900 },
    reducedMotion: 'reduce',
    locale: 'en-US',
  });
  const page = await context.newPage();
  page.setDefaultTimeout(60_000);
  await page.goto(BASE_URL + path);
  await page.locator('h1, [contenteditable]').first().waitFor();
  await page.evaluate(async () => {
    // Examples and pictures below the fold load when they come near.
    for (let y = 0; y < document.body.scrollHeight; y += 700) {
      scrollTo(0, y);
      await new Promise((done) => setTimeout(done, 60));
    }
    scrollTo(0, 0);
  });
  return { page, close: () => context.close() };
}

const setTheme = (page, preset, mode) =>
  page.evaluate((newValue) => {
    const key = 'heroui-editor-theme';
    localStorage.setItem(key, newValue);
    dispatchEvent(
      new StorageEvent('storage', {
        key,
        newValue,
        storageArea: localStorage,
      })
    );
  }, JSON.stringify({ preset, mode }));

/** Runs in the page. */
async function runAxe(options) {
  const { violations } = await window.axe.run(document, options);
  // A row of pictures that slides has its buttons right after it.
  // A drawn formula and the small page inside a theme button are pictures.
  const isPicture = ({ target }) =>
    document.querySelector(
      `${target[0]} :is(math, .katex, [data-strip]), ${target[0]}[data-strip]`
    );
  return violations.map(({ id, impact, nodes }) => ({
    id,
    impact,
    nodes: nodes
      .filter((node) =>
        id === 'scrollable-region-focusable'
          ? !document.querySelector(`${node.target[0]}:has(+ * button)`)
          : id !== 'label-content-name-mismatch' || !isPicture(node)
      )
      .map(({ html, any }) => {
        const { fgColor, bgColor, contrastRatio } = any[0]?.data ?? {};
        const ratio = contrastRatio
          ? `${fgColor} on ${bgColor} ${contrastRatio} `
          : '';
        return { html: ratio + html };
      }),
  }));
}

async function scanColors(page, path) {
  const found = new Set();
  await page.addStyleTag({ content: '*{transition:none!important}' });
  await page.evaluate(axe);
  for (const [index, preset] of themes.entries())
    for (const mode of ['light', 'dark']) {
      await setTheme(page, preset, mode);
      // Three themes load their colors from the server.
      await page.waitForTimeout(
        LEGACY_PRESETS.includes(preset) && mode === 'light' ? 2000 : 150
      );
      const isFirst = index === 0 && mode === 'light';
      const violations = await page.evaluate(
        runAxe,
        isFirst
          ? { runOnly: levels, rules: extra }
          : { runOnly: { type: 'rule', values: inThemes } }
      );
      for (const { id, impact, nodes } of violations)
        for (const { html } of nodes)
          found.add(
            `${impact} ${id} ${path} ${preset}-${mode} ${html.slice(0, 160)}`
          );
    }
  return [...found];
}

/** Runs in the page: what is wrong with the element that has the focus. */
function stop() {
  const element = document.activeElement;
  if (!element || element === document.body) return null;
  const isSeen = element.dataset.walked;
  element.dataset.walked = 'yes';
  const label = element.closest('label');
  const ringed = (part) => {
    const { outlineStyle, outlineWidth, boxShadow } = getComputedStyle(part);
    return (
      (outlineStyle !== 'none' && Number.parseFloat(outlineWidth) >= 1) ||
      / 0px 0px 0px [1-9]/.test(boxShadow)
    );
  };
  const around = [
    element,
    ...element.querySelectorAll('*'),
    element.parentElement,
    element.parentElement?.parentElement,
    label,
    ...(label?.querySelectorAll('*') ?? []),
  ].filter(Boolean);
  // The input of a slider is hidden, and its thumb is what people see.
  const shown = element.closest('[data-slot="slider-thumb"]') ?? element;
  const box = shown.getBoundingClientRect();
  // A long text is never on the screen as a whole.
  const [left, right] = [box.left, box.right].map((x) =>
    Math.min(Math.max(x, 0), innerWidth)
  );
  const [top, bottom] = [box.top, box.bottom].map((y) =>
    Math.min(Math.max(y, 0), innerHeight)
  );
  const spots = [0.1, 0.3, 0.5, 0.7, 0.9].map((part) =>
    document.elementFromPoint(
      left + (right - left) * part,
      top + (bottom - top) * part
    )
  );
  const name =
    element.ariaLabel ||
    element.ariaLabelledByElements
      ?.map((part) => part.ariaLabel || part.textContent)
      .join(' ') ||
    element.labels?.[0]?.textContent ||
    element.textContent ||
    element.title;
  // Text shows its caret, and an open search list its highlighted row as well.
  const hasCaret = element.isContentEditable || element.ariaExpanded === 'true';
  const wrong = [
    !name?.trim() && 'no name',
    !hasCaret && !around.some(ringed) && 'no visible focus',
    !spots.some((spot) => (label ?? shown).contains(spot)) && 'covered',
  ].filter(Boolean);
  const place = [left, top, right, bottom].map(Math.round).join(' ');
  return { isSeen, wrong, html: `${place} ${element.outerHTML.slice(0, 160)}` };
}

async function walk(page, path) {
  const found = [];
  let count = 0;
  for (; count < 600; count++) {
    await page.keyboard.press('Tab');
    await page.waitForTimeout(30);
    const at = await page.evaluate(stop);
    if (!at || at.isSeen) break;
    if (at.wrong.length === 0) continue;
    // A part that has just loaded above can move the page.
    await page.waitForTimeout(400);
    const { wrong = [], html } = (await page.evaluate(stop)) ?? {};
    if (wrong.length) found.push(`focus ${wrong.join(', ')} ${path} ${html}`);
  }
  return { count, found };
}

const pages = await sitePages();
const browser = await chromium.launch({ channel: 'chrome' });
const problems = [];
let stops = 0;
const queue = [...pages];
const work = async () => {
  for (let path = queue.shift(); path; path = queue.shift()) {
    const { page, close } = await open(browser, path);
    const { count, found } = await walk(page, path);
    stops += count;
    problems.push(...found, ...(await scanColors(page, path)));
    await close();
  }
};
await Promise.all([work(), work(), work()]);
await browser.close();
const serious = problems.filter((line) =>
  /^(critical|serious|focus)/.test(line)
);
process.stdout.write(
  `${problems.sort().join('\n')}\n${pages.length} pages, ${themes.length} themes in light and dark, ${stops} stops with Tab: ${serious.length} serious of ${problems.length}\n`
);
process.exit(serious.length > 0 ? 1 : 0);
