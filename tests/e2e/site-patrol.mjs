/**
 * Walks the main site flows in both languages, on desktop and mobile.
 *
 *   bun run patrol                                   production
 *   bun run patrol --base http://localhost:5403      a local server
 *   bun run patrol --baseline before.json            fail only on new problems
 *   bun run patrol --only /themes --out dir          one page, chosen folder
 */
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium } from 'playwright';
import {
  checkEditing,
  checkHeadline,
  checkLayout,
  scrollThrough,
  watchPage,
} from './site-patrol-checks.mjs';
import { checkLinks } from './site-patrol-links.mjs';
import {
  localizedPath,
  PAGES,
  PATROL_LOCALES,
  PATROL_SIZES,
} from './site-patrol-pages.mjs';
import { compareReports, printSummary } from './site-patrol-report.mjs';
import { checkSteadyPage } from './site-patrol-steady.mjs';
import { checkThemeReload, checkThemeSwitch } from './site-patrol-theme.mjs';

const { values: options } = parseArgs({
  args: process.argv.slice(2).filter((arg) => arg !== '--'),
  options: {
    base: { type: 'string', default: 'https://heroui-editor.tszones.com' },
    baseline: { type: 'string' },
    only: { type: 'string' },
    out: { type: 'string' },
    workers: { type: 'string', default: '8' },
  },
});
const origin = new URL(options.base).origin;
const out = options.out ?? mkdtempSync(join(tmpdir(), 'site-patrol-'));
mkdirSync(out, { recursive: true });
const links = new Set();

async function openPage(browser, size, issues) {
  const context = await browser.newContext({
    viewport: { width: size.width, height: size.height },
    hasTouch: size.touch,
    isMobile: size.touch,
    colorScheme: 'light',
  });
  const page = await context.newPage();
  watchPage(page, origin, issues);
  return page;
}

function pageJob(entry, locale, size) {
  const name = `${entry.path} ${locale.id} ${size.id}`;
  const run = async (browser, issues) => {
    const page = await openPage(browser, size, issues);
    try {
      await page.goto(origin + localizedPath(locale, entry.path), {
        waitUntil: 'load',
      });
      await page.locator('h1').first().waitFor({ timeout: 15000 });
      if (entry.field) await page.locator(entry.field).first().waitFor();
      await scrollThrough(page);
      await page.waitForLoadState('networkidle');
      await checkLayout(page, locale, issues);
      const hrefs = await page.evaluate(() =>
        [...document.querySelectorAll('a[href^="/"]')].map((a) => a.pathname)
      );
      for (const href of hrefs) links.add(href);
      if (entry.headline) await checkHeadline(page, locale);
      else if (entry.editor) await checkEditing(page, locale);
      else if (entry.suggestions) await checkSteadyPage(page);
    } finally {
      const file = name.replace(/[^\w-]+/g, '_') + '.png';
      await page.screenshot({ path: join(out, file) }).catch(() => {});
      await page.context().close();
    }
  };
  return { name, run };
}

function themeJob(path, check, label) {
  const run = async (browser, issues) => {
    const page = await openPage(browser, PATROL_SIZES[0], issues);
    const helper = await page.context().newPage();
    try {
      await page.goto(origin + path, { waitUntil: 'networkidle' });
      await page.bringToFront();
      await check(page, helper, issues);
    } finally {
      await page.context().close();
    }
  };
  return { name: `${path} ${label}`, run };
}

async function attempt(browser, job) {
  const issues = [];
  await job.run(browser, issues).catch((error) => {
    issues.push(['flow', String(error.message).split('\n')[0]]);
  });
  return issues;
}

/** One retry separates a slow network from a broken page; both are reported. */
async function runJob(browser, job) {
  const first = await attempt(browser, job);
  if (first.length === 0) return { name: job.name, issues: [] };
  const issues = await attempt(browser, job);
  if (issues.length > 0) return { name: job.name, issues };
  const firstIssues = first.map((issue) => issue.join(' '));
  return { name: job.name, issues, retried: true, firstIssues };
}

async function runPool(browser, jobs, size) {
  const results = [];
  const queue = [...jobs];
  const worker = async () => {
    for (let job = queue.shift(); job; job = queue.shift())
      results.push(await runJob(browser, job));
  };
  await Promise.all(Array.from({ length: size }, worker));
  return results;
}

const wanted = (path) => !options.only || path === options.only;
const pageJobs = PAGES.filter((entry) => wanted(entry.path)).flatMap((entry) =>
  PATROL_LOCALES.flatMap((locale) =>
    PATROL_SIZES.map((size) => pageJob(entry, locale, size))
  )
);
const themeJobs = ['/', '/docs/introduction', '/pricing', '/themes']
  .filter(wanted)
  .flatMap((path) => [
    themeJob(path, checkThemeSwitch, 'theme switch'),
    themeJob(path, checkThemeReload, 'dark reload'),
  ]);

const started = Date.now();
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--no-sandbox', '--disable-gpu'],
  // Headless hides scrollbars, which also hides 100vw overflow.
  ignoreDefaultArgs: ['--hide-scrollbars'],
});
const report = { origin, startedAt: new Date().toISOString(), results: [] };
try {
  report.results.push(
    ...(await runPool(browser, pageJobs, Number(options.workers)))
  );
  // Frame timing needs a quiet browser, so these wait for the page checks.
  const [themes, linkIssues] = await Promise.all([
    runPool(browser, themeJobs, 3),
    checkLinks(origin, links),
  ]);
  report.results.push(...themes, {
    name: 'internal links',
    issues: linkIssues,
  });
} finally {
  await browser.close();
}
report.seconds = Math.round((Date.now() - started) / 1000);
const diff = compareReports(report, options.baseline);
writeFileSync(join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
printSummary(report, diff);
process.stdout.write(`Report and screenshots: ${out}\n`);
process.exitCode = diff.added.length > 0 ? 1 : 0;
