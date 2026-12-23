import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { home as en } from '../../site/i18n/messages/en/home.ts';
import { home as zh } from '../../site/i18n/messages/zh-CN/home.ts';
import { verifyHeadline, verifyScenes, verifyStrip } from './landing-parts.mjs';
import { verifyReveal } from './landing-reveal.mjs';
import { assert, launchBrowser, PRESETS, trackErrors } from './support.mjs';

const base = process.env.BASE_URL ?? 'http://127.0.0.1:5473';
const output =
  process.env.LANDING_ARTIFACTS ??
  fileURLToPath(
    new URL('../../artifacts/landing-motion/flow/', import.meta.url)
  );
mkdirSync(output, { recursive: true });
// Classic scrollbars take space, which is what exposed the old overflow.
const browser = await launchBrowser({
  ignoreDefaultArgs: ['--hide-scrollbars'],
});
const report = [];

async function openPage(path, options = {}, theme = null, prepare = null) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    colorScheme: 'light',
    ...options,
  });
  const page = await context.newPage();
  const errors = trackErrors(page);
  await page.addInitScript((stored) => {
    window.layoutShift = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries())
        if (!entry.hadRecentInput) window.layoutShift += entry.value;
    }).observe({ type: 'layout-shift', buffered: true });
    if (stored && !localStorage.getItem('heroui-editor-theme'))
      localStorage.setItem('heroui-editor-theme', JSON.stringify(stored));
  }, theme);
  if (prepare) await page.addInitScript(prepare);
  await page.goto(base + path, { waitUntil: 'load' });
  return { context, page, errors };
}

async function assertNoOverflow(page, label) {
  const [scroll, client] = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    document.documentElement.clientWidth,
  ]);
  assert(scroll === client, `${label}: ${scroll} wide in ${client}`);
}

/** Every locale, theme and width: complete without motion, nothing sticks out. */
async function matrixCase(locale, t, preset, mode, width) {
  const label = `${locale}/${preset}/${mode}/${width}`;
  const { context, page, errors } = await openPage(
    locale === 'en' ? '/' : '/zh-CN',
    { viewport: { width, height: 900 }, reducedMotion: 'reduce' },
    { preset, mode }
  );
  await page.locator('.hero-title-line').click();
  await page.locator('.hero-title [contenteditable="true"]').waitFor();
  await page.evaluate(() => document.fonts.ready);
  await assertNoOverflow(page, label);
  const heading = page.locator('h1');
  assert((await heading.count()) === 1, `${label}: one primary heading`);
  assert(
    (await heading.innerText()).toLowerCase() ===
      `${t.hero.titleLine1}\n${t.hero.titleLine2}`.toLowerCase(),
    `${label}: localized headline`
  );
  const html = page.locator('html');
  assert(
    (await html.getAttribute('data-theme-preset')) === preset &&
      (await html.getAttribute('data-theme-resolved')) === mode,
    `${label}: theme applied`
  );
  assert(
    (await page.locator('link[rel="canonical"]').count()) === 1,
    `${label}: canonical`
  );
  assert(
    (await page.locator('.stage-toggle').count()) === 0,
    `${label}: reduced motion has nothing to pause`
  );
  assert(errors.length === 0, `${label}: ${errors.join('\n')}`);
  await page.screenshot({ path: `${output}${label.replaceAll('/', '-')}.png` });
  report.push(label);
  await context.close();
}

async function verifyFold() {
  const { context, page, errors } = await openPage('/');
  const picture = await page.locator('.poster').boundingBox();
  assert(picture && 900 - picture.y >= 350, 'fold shows 350px of the product');
  const command = await page.locator('.copy-command').first().boundingBox();
  assert(command && command.y + command.height < 900, 'fold shows the command');
  await page.locator('.hero-title-line').waitFor();
  await page.waitForTimeout(2500);
  const shift = await page.evaluate(() => window.layoutShift);
  assert(shift <= 0.02, `layout shift ${shift}`);
  assert(errors.length === 0, errors.join('\n'));
  report.push({ fold: 900 - picture.y, layoutShift: shift });
  await context.close();
}

async function verifyParts(locale, t, width) {
  const path = locale === 'en' ? '/' : '/zh-CN';
  const options = { viewport: { width, height: 900 }, hasTouch: width < 500 };
  const { context, page, errors } = await openPage(path, options);
  await verifyHeadline(page, t);
  await verifyScenes(page);
  await verifyStrip(page);
  assert(errors.length === 0, errors.join('\n'));
  report.push(`parts ${locale} ${width}`);
  await context.close();
}

async function verifyWidths() {
  await Promise.all(
    ['/', '/pricing'].map(async (path) => {
      const { context, page } = await openPage(path);
      await page.locator('main h1').waitFor();
      await page.waitForLoadState('networkidle');
      for (const width of [1440, 1024, 768, 390]) {
        await page.setViewportSize({ width, height: 900 });
        await page.waitForTimeout(250);
        await assertNoOverflow(page, `${path} ${width}`);
        report.push(`width ${path} ${width}`);
      }
      await context.close();
    })
  );
}

/** Runs jobs a few at a time; each one has its own browser context. */
async function runAll(jobs, size = 4) {
  const queue = [...jobs];
  await Promise.all(
    Array.from({ length: size }, async () => {
      for (let job = queue.shift(); job; job = queue.shift()) await job();
    })
  );
}

try {
  const locales = [
    ['en', en],
    ['zh-CN', zh],
  ];
  // Timing matters for the fold, so it runs before anything competes with it.
  await verifyFold();
  await verifyReveal(openPage);
  report.push('theme reveal');
  await runAll([
    verifyWidths,
    ...locales.flatMap(([locale, t]) =>
      [1440, 390].map((width) => () => verifyParts(locale, t, width))
    ),
    ...locales.flatMap(([locale, t]) =>
      PRESETS.flatMap((preset) =>
        ['light', 'dark'].flatMap((mode) =>
          [1296, 390].map(
            (width) => () => matrixCase(locale, t, preset, mode, width)
          )
        )
      )
    ),
  ]);
  writeFileSync(`${output}report.json`, JSON.stringify(report, null, 2));
  process.stdout.write(`Passed ${report.length} landing checks.\n`);
} finally {
  await browser.close();
}
