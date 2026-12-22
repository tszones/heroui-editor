import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { assert, launchBrowser, trackErrors } from './support.mjs';

const base = process.env.BASE_URL ?? 'http://127.0.0.1:5273';
const output = fileURLToPath(
  new URL('../../artifacts/right-to-left-direction/', import.meta.url)
);
mkdirSync(output, { recursive: true });

const browser = await launchBrowser();
const report = [];

async function editorState(page) {
  return page.evaluate(() => {
    const frame = document.querySelector('[data-editor-frame]');
    const root = frame?.querySelector('[contenteditable="true"]');
    const blocks = root
      ? [...root.children].map((block) => ({
          tag: block.tagName,
          dir: block.getAttribute('dir'),
          computed: getComputedStyle(block).direction,
          text: block.textContent ?? '',
        }))
      : [];
    return {
      frameDir: frame?.getAttribute('dir') ?? null,
      rootDir: root?.getAttribute('dir') ?? null,
      rootComputed: root ? getComputedStyle(root).direction : null,
      blocks,
    };
  });
}

function assertDirection(state, expected, label) {
  assert(
    state.frameDir === expected,
    `${label}: frame dir ${state.frameDir}, expected ${expected}`
  );
  assert(
    state.rootDir === expected,
    `${label}: contenteditable root dir ${state.rootDir}, expected ${expected}`
  );
  assert(
    state.rootComputed === expected,
    `${label}: root computed direction ${state.rootComputed}, expected ${expected}`
  );
  assert(state.blocks.length > 0, `${label}: editor has no text blocks`);
  for (const block of state.blocks)
    assert(
      block.computed === expected,
      `${label}: block ${block.tag} direction ${block.computed}, expected ${expected}`
    );
}

const context = await browser.newContext({
  viewport: { width: 1296, height: 900 },
});
const page = await context.newPage();
const errors = trackErrors(page);

try {
  await page.goto(`${base}/examples/right-to-left`, {
    waitUntil: 'networkidle',
  });
  const editor = page
    .locator('[data-editor-frame] [contenteditable="true"]')
    .first();
  await editor.waitFor();

  const initial = await editorState(page);
  assertDirection(initial, 'rtl', 'initial Arabic');
  assert(
    initial.blocks[0].text.includes('هذه ملاحظات المسودة الأولى.'),
    `initial seed text missing: ${JSON.stringify(initial.blocks)}`
  );
  await page.screenshot({ path: `${output}before-1296.png` });

  await editor.click();
  await page.keyboard.press('Control+End');
  await page.keyboard.type(' اختبار');
  await page.waitForTimeout(150);
  const typed = await editorState(page);
  assertDirection(typed, 'rtl', 'typing at end');
  assert(
    typed.blocks[0].text.includes('اختبار'),
    `typed text missing: ${JSON.stringify(typed.blocks)}`
  );

  await page.keyboard.press('Enter');
  await page.keyboard.type('فقرة جديدة');
  await page.waitForTimeout(150);
  const newParagraph = await editorState(page);
  assertDirection(newParagraph, 'rtl', 'Enter new paragraph');
  assert(
    newParagraph.blocks.length === 2,
    `expected two paragraphs, got ${newParagraph.blocks.length}`
  );
  assert(
    newParagraph.blocks[1].text.includes('فقرة جديدة'),
    `new paragraph text missing: ${JSON.stringify(newParagraph.blocks)}`
  );
  await page.screenshot({ path: `${output}after-1296.png` });

  // Each block follows its own letters; the interface keeps its direction.
  await page.keyboard.press('Enter');
  const emptyParagraph = await editorState(page);
  assertDirection(emptyParagraph, 'rtl', 'empty new paragraph');
  await page.keyboard.type('Hello 123');
  await page.waitForTimeout(150);
  const latinParagraph = await editorState(page);
  assert(
    latinParagraph.blocks.map((block) => block.computed).join() ===
      'rtl,rtl,ltr' && latinParagraph.frameDir === 'rtl',
    `Latin text in new paragraph: ${JSON.stringify(latinParagraph)}`
  );

  await page.keyboard.press('Control+A');
  await page.keyboard.press('Delete');
  await page.waitForTimeout(150);
  assertDirection(
    await editorState(page),
    'rtl',
    'cleared empty paragraph stays rtl'
  );

  assert(errors.length === 0, `rtl flow console errors: ${errors.join('; ')}`);
  report.push({
    scenario: 'right-to-left-editor',
    viewport: { width: 1296, height: 900 },
    initial,
    typed,
    newParagraph,
    latinParagraph,
    errors,
  });

  for (const [locale, path] of [
    ['en', '/examples/basic-editor'],
    ['zh-CN', '/zh-CN/examples/basic-editor'],
  ]) {
    const contextLtr = await browser.newContext({
      viewport: { width: 1296, height: 900 },
    });
    const ltrPage = await contextLtr.newPage();
    const ltrErrors = trackErrors(ltrPage);
    await ltrPage.goto(`${base}${path}`, { waitUntil: 'networkidle' });
    const ltrEditor = ltrPage
      .locator('[data-editor-frame] [contenteditable="true"]')
      .first();
    await ltrEditor.waitFor();
    const htmlDir = await ltrPage.evaluate(() => document.documentElement.dir);
    assert(htmlDir === 'ltr', `${locale}: html dir ${htmlDir}`);
    const before = await editorState(ltrPage);
    assertDirection(before, 'ltr', `${locale} initial`);
    await ltrEditor.click();
    await ltrPage.keyboard.press('Control+End');
    await ltrPage.keyboard.type(locale === 'zh-CN' ? '测试' : ' test');
    await ltrPage.waitForTimeout(150);
    assertDirection(await editorState(ltrPage), 'ltr', `${locale} after input`);
    assert(
      ltrErrors.length === 0,
      `${locale} console errors: ${ltrErrors.join('; ')}`
    );
    report.push({ scenario: `${locale}-editor`, before, errors: ltrErrors });
    await contextLtr.close();
  }
} finally {
  await context.close();
  await browser.close();
}

writeFileSync(
  `${output}results.json`,
  JSON.stringify({ base, cases: report }, null, 2)
);
process.stdout.write(`Passed RTL/LTR direction E2E; artifacts in ${output}\n`);
