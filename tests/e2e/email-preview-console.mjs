/**
 * Confirms the email template workbench stays a single canvas: no sandboxed
 * iframe, no horizontal overflow, and no console errors.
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

function previewCopy(locale) {
  const zh = locale === 'zh-CN';
  return {
    subject: zh ? '主题' : 'Subject',
    preheader: zh ? '预览文本' : 'Preview text',
    htmlButton: zh ? '复制 HTML' : 'Copy HTML',
    textButton: zh ? '复制纯文本' : 'Copy plain text',
    variables: zh ? '变量' : 'Variables',
    variableTitle: zh ? '示例值' : 'Example values',
    caption: zh ? '邮件预览 · 600px' : 'Email preview · 600px',
    banned: zh
      ? ['完整效果示例', '计划中', '购买 Blocks Pro', 'Blocks Pro 定价']
      : [
          'Complete result example',
          '(planned)',
          'Buy Blocks Pro',
          'Blocks Pro pricing',
        ],
  };
}

async function assertEnvelope(page, copy) {
  const subjectField = page.getByRole('textbox', { name: copy.subject });
  const preheaderField = page.getByRole('textbox', { name: copy.preheader });
  await subjectField.fill('Hello {{name}}');
  await preheaderField.fill('News for {{product}}');
  assert(
    (await subjectField.inputValue()) === 'Hello {{name}}',
    'subject did not keep the typed value'
  );
  assert(
    (await preheaderField.inputValue()) === 'News for {{product}}',
    'preview text did not keep the typed value'
  );
}

async function assertEditablePaper(page) {
  const body = page.locator('[data-email-sheet] [contenteditable="true"]');
  await body.click();
  await page.keyboard.type('QQ');
  await page.waitForFunction(() => {
    const node = document.querySelector(
      '[data-email-sheet] [contenteditable="true"]'
    );
    return (
      node?.textContent?.includes('QQ') &&
      node.textContent.includes('{{product}}')
    );
  });
  const titleLines = await page
    .locator('[data-email-sheet] h1')
    .evaluate((node) => node.getClientRects().length);
  assert(titleLines === 1, `email title reflowed into ${titleLines} lines`);
}

async function assertSheetFit(page, job) {
  const box = await page.locator('[data-email-sheet]').boundingBox();
  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  const scale = (box?.width ?? 0) / 600;
  assert(box && box.width <= 601, `sheet wider than 600px (${box?.width})`);
  assert(box && box.width <= job.width, 'preview wider than the viewport');
  assert(
    job.width >= 700 ? scale > 0.98 : scale > 0.5 && scale < 0.7,
    `unexpected sheet scale ${scale} (${box?.width})`
  );
  assert(
    overflow.scrollWidth <= overflow.clientWidth + 1,
    `page overflow ${JSON.stringify(overflow)}`
  );
  return { overflow, sheetWidth: box?.width ?? 0 };
}

async function assertPreview(page, job) {
  const copy = previewCopy(job.locale);
  await page.locator('[data-email-sheet]').waitFor();
  const captionBox = await page.getByText(copy.caption).boundingBox();
  assert(
    !captionBox || (captionBox.width < 2 && captionBox.height < 2),
    '600px caption should not be visible'
  );
  assert(
    (await page.locator('[data-email-preview]').count()) === 1,
    'email page rendered more than one preview'
  );
  assert(
    (await page.locator('iframe').count()) === 0,
    'preview uses an iframe'
  );
  assert(
    (await page.locator('.docs-sidebar').count()) === 0,
    'email workbench rendered the docs sidebar'
  );
  await assertEnvelope(page, copy);
  await assertEditablePaper(page);
  await page.getByRole('button', { name: copy.variables }).click();
  const dialog = page.getByRole('dialog', { name: copy.variableTitle });
  await dialog.waitFor();
  await dialog.getByText('Mina', { exact: true }).waitFor();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: copy.htmlButton }).waitFor();
  await page.getByRole('button', { name: copy.textButton }).waitFor();
  const visible = await page.locator('body').innerText();
  for (const phrase of copy.banned) {
    assert(
      !visible.includes(phrase),
      `old sales copy still visible: ${phrase}`
    );
  }
  return assertSheetFit(page, job);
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
  await page.locator('[data-email-sheet]').waitFor();
  const measured = await assertPreview(page, job);
  await page.waitForTimeout(300);
  await context.close();
  return { ...job, errors, ...measured };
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
    sheetWidth: result.sheetWidth,
    errors: result.errors,
    overflow: result.overflow,
  })),
};
await writeFile(
  path.join(outputDir, 'console.json'),
  JSON.stringify(report, null, 2)
);
const failed = report.results.filter((result) => result.errors.length > 0);
if (failed.length > 0) {
  console.error(JSON.stringify(failed, null, 2));
  process.exit(1);
}
console.log(JSON.stringify(report, null, 2));
