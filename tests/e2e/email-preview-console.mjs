/**
 * Confirms the email template preview does not throw the sandboxed
 * localStorage pageerror, including when a document script seeds
 * localStorage in every frame the way the site audit does.
 *
 * Usage: node tests/e2e/email-preview-console.mjs [baseUrl]
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';

const base = process.argv[2] ?? 'http://127.0.0.1:5291';
const outputDir = path.resolve('artifacts/email-preview-sandbox');

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function trackPageErrors(page) {
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  return errors;
}

async function assertPreview(page, job) {
  const preview = page.locator('[data-email-preview]');
  const subject = job.locale === 'zh-CN' ? '邮件主题' : 'Subject';
  const preheader = job.locale === 'zh-CN' ? '预抬头' : 'Preheader';
  const htmlButton = job.locale === 'zh-CN' ? '复制 HTML' : 'Copy HTML';
  const textButton = job.locale === 'zh-CN' ? '复制纯文本' : 'Copy plain text';
  await preview.getByText('HeroUI Editor').first().waitFor();
  await page.getByLabel(subject).fill('Hello {{name}}');
  await page.getByLabel(preheader).fill('News for {{product}}');
  await page.getByText('Hello Mina', { exact: true }).waitFor();
  await page
    .getByRole('paragraph')
    .filter({ hasText: 'News for HeroUI Editor' })
    .waitFor();
  assert(
    (await page.locator('iframe').count()) === 0,
    'preview must not use an iframe'
  );
  const before = page.url();
  await preview.getByRole('link').first().click();
  assert(page.url() === before, 'preview link navigated the editor');
  await page.getByRole('button', { name: htmlButton }).waitFor();
  await page.getByRole('button', { name: textButton }).waitFor();
  const box = await preview.boundingBox();
  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  assert(box && box.width <= job.width, 'preview wider than the viewport');
  assert(
    overflow.scrollWidth <= overflow.clientWidth + 1,
    `page overflow ${JSON.stringify(overflow)}`
  );
  return overflow;
}

async function openPage(browser, job) {
  const context = await browser.newContext({
    viewport: { width: job.width, height: 844 },
    colorScheme: job.mode,
    locale: job.locale === 'zh-CN' ? 'zh-CN' : 'en-US',
  });
  await context.addInitScript(
    ({ mode }) => {
      localStorage.setItem(
        'heroui-editor-theme',
        JSON.stringify({ preset: 'default', mode })
      );
    },
    { mode: job.mode }
  );
  const page = await context.newPage();
  const errors = trackPageErrors(page);
  const prefix = job.locale === 'zh-CN' ? '/zh-CN' : '';
  await page.goto(`${base}${prefix}/blocks/email-editor?scheme=${job.mode}`, {
    waitUntil: 'domcontentloaded',
    timeout: 45000,
  });
  await page.locator('[data-email-preview]').waitFor();
  const overflow = await assertPreview(page, job);
  await page.waitForTimeout(300);
  await context.close();
  return { ...job, errors, overflow };
}

const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--no-sandbox', '--disable-gpu'],
});
const jobs = [
  { locale: 'en', mode: 'light', width: 1296 },
  { locale: 'en', mode: 'dark', width: 390 },
  { locale: 'zh-CN', mode: 'light', width: 390 },
  { locale: 'zh-CN', mode: 'dark', width: 1296 },
];
const results = [];
for (const job of jobs) results.push(await openPage(browser, job));
await browser.close();
await mkdir(outputDir, { recursive: true });
const report = {
  base,
  checkedAt: new Date().toISOString(),
  results: results.map((result) => ({
    locale: result.locale,
    mode: result.mode,
    width: result.width,
    errors: result.errors,
    overflow: result.overflow,
  })),
};
await writeFile(
  path.join(outputDir, 'console.json'),
  `${JSON.stringify(report, null, 2)}\n`
);
const failed = results.filter((result) => result.errors.length > 0);
if (failed.length) {
  console.error(JSON.stringify(report, null, 2));
  process.exit(1);
}
process.stdout.write(`email preview console clean (${results.length} pages)\n`);
