import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  appendChinese,
  assertFaces,
  assertSlant,
  COPY,
  editorFamily,
  openDocs,
  readFaces,
  selectWord,
} from './italic-faces-support.mjs';
import { assert, launchBrowser } from './support.mjs';

const args = Object.fromEntries(
  process.argv.slice(2).map((arg) => {
    const [key, value] = arg.replace(/^--/, '').split('=');
    return [key, value ?? 'true'];
  })
);
const baseUrl =
  args['base-url'] ?? process.env.BASE_URL ?? 'http://127.0.0.1:5288';
const outputDir = fileURLToPath(
  new URL(
    args.out ?? '../../../../artifacts/heroui-editor-italic/',
    import.meta.url
  )
);
mkdirSync(outputDir, { recursive: true });

const desktop = { width: 1296, height: 900 };
const mobile = { width: 390, height: 844 };

function scenario(name, size, locale, preset, mode, behavior = false) {
  return { name, ...size, locale, preset, mode, behavior };
}

const CASES = [
  scenario('desktop-en-default-light', desktop, 'en', 'default', 'light', true),
  scenario('desktop-en-default-dark', desktop, 'en', 'default', 'dark'),
  scenario('mobile-en-default-light', mobile, 'en', 'default', 'light'),
  scenario('mobile-zh-default-dark', mobile, 'zh-CN', 'default', 'dark'),
  scenario('desktop-zh-default-light', desktop, 'zh-CN', 'default', 'light'),
  scenario('desktop-en-glass-dark', desktop, 'en', 'glass', 'dark'),
  scenario('desktop-en-brutalism-light', desktop, 'en', 'brutalism', 'light'),
  scenario('desktop-zh-mouve-dark', desktop, 'zh-CN', 'mouve', 'dark'),
  scenario('desktop-en-sky-light', desktop, 'en', 'sky', 'light'),
  scenario('mobile-en-rabbit-dark', mobile, 'en', 'rabbit', 'dark'),
];

function assertRuns(spec, prose, comment) {
  assert(
    prose?.fontStyle === 'italic' && prose.text.includes('italic'),
    `${spec.name}: seeded italic run ${JSON.stringify(prose)}`
  );
  assert(
    comment?.fontStyle === 'italic' && comment.text.includes('Greet'),
    `${spec.name}: code comment italic ${JSON.stringify(comment)}`
  );
  if (spec.preset !== 'default') return;
  assert(
    prose.fontFamily.includes('Inter Variable'),
    `${spec.name}: default prose italic uses Inter ${prose.fontFamily}`
  );
  assert(
    comment.fontFamily.includes('Geist Mono'),
    `${spec.name}: default code comment uses Geist Mono ${comment.fontFamily}`
  );
}

async function verifyAppearance(page, spec) {
  const inline = page.locator('[data-example="inline-formats"]');
  const code = page.locator('[data-example="code-block"]');
  await inline.scrollIntoViewIfNeeded();
  await page.locator('[data-example="code-block"] .italic').first().waitFor();
  const faces = await readFaces(page);
  assertFaces(spec.name, faces);
  const prose = (await editorFamily(page, 'inline-formats')).prose;
  const comment = (await editorFamily(page, 'code-block')).comment;
  assertRuns(spec, prose, comment);
  const english = await assertSlant(
    page,
    `${spec.name} en`,
    'H',
    prose.fontFamily
  );
  const chinese = await appendChinese(page, inline);
  const chineseStyle = await chinese.evaluate((element) => ({
    fontStyle: getComputedStyle(element).fontStyle,
    text: element.textContent ?? '',
  }));
  assert(
    chineseStyle.fontStyle === 'italic' && chineseStyle.text.includes('中文'),
    `${spec.name}: typed Chinese stays italic ${JSON.stringify(chineseStyle)}`
  );
  const cjk = await assertSlant(
    page,
    `${spec.name} zh`,
    '中',
    prose.fontFamily
  );
  const commentSlant = await assertSlant(
    page,
    `${spec.name} comment`,
    'H',
    comment.fontFamily
  );
  await inline.screenshot({
    path: join(outputDir, `${spec.name}-inline.jpg`),
    type: 'jpeg',
    quality: 80,
  });
  await code.screenshot({
    path: join(outputDir, `${spec.name}-code.jpg`),
    type: 'jpeg',
    quality: 80,
  });
  return { english, cjk, commentSlant, faces };
}

async function verifyToolbarShortcuts(page, spec) {
  const copy = COPY[spec.locale];
  const inline = page.locator('[data-example="inline-formats"]');
  const button = inline.locator(
    `[role="toolbar"][aria-label="${copy.formatting}"] button[aria-label="${copy.italic}"]:visible`
  );
  await selectWord(page, inline, 'italic');
  await button.click();
  await page.waitForTimeout(120);
  assert(
    (await inline.locator('em', { hasText: 'italic' }).count()) === 0,
    `${spec.name}: toolbar Italic removes italic`
  );
  await selectWord(page, inline, 'italic');
  await page.keyboard.press('Meta+i');
  await page.waitForTimeout(120);
  assert(
    (await inline.locator('em', { hasText: 'italic' }).count()) === 1,
    `${spec.name}: Meta+I applies italic`
  );
  await page.keyboard.press('Control+i');
  await page.waitForTimeout(80);
  await page.keyboard.press('Control+i');
  await page.waitForTimeout(120);
  assert(
    (await inline.locator('em', { hasText: 'italic' }).count()) === 1,
    `${spec.name}: Ctrl+I toggles italic back on`
  );
}

async function verifyMarkdown(page, spec) {
  const copy = COPY[spec.locale];
  await page.goto(baseUrl + '/docs/markdown', {
    waitUntil: 'domcontentloaded',
  });
  const markdown = page.locator('[data-example="markdown"]');
  await markdown.locator('[contenteditable="true"]').waitFor();
  const source = 'Before *italic* and *斜体* after.';
  await markdown.getByLabel(copy.source).fill(source);
  await markdown.getByRole('button', { name: copy.import }).click();
  await page.waitForTimeout(200);
  const importedStyle = await markdown.locator('em').evaluateAll((nodes) =>
    nodes.map((node) => ({
      text: node.textContent,
      fontStyle: getComputedStyle(node).fontStyle,
    }))
  );
  assert(
    importedStyle.some(
      (node) => node.text === 'italic' && node.fontStyle === 'italic'
    ) &&
      importedStyle.some(
        (node) => node.text === '斜体' && node.fontStyle === 'italic'
      ),
    `markdown import italic faces ${JSON.stringify(importedStyle)}`
  );
  await markdown.getByRole('button', { name: copy.export }).click();
  await page.waitForTimeout(150);
  const exported = await markdown.getByLabel(copy.source).inputValue();
  assert(
    exported.includes('*italic*') && exported.includes('*斜体*'),
    `markdown export ${exported}`
  );
}

async function verifyFloating(page, spec) {
  const copy = COPY[spec.locale];
  await page.goto(baseUrl + '/docs/floating-toolbar', {
    waitUntil: 'domcontentloaded',
  });
  const root = page.locator('[data-example="floating-toolbar"]');
  await root.locator('[contenteditable="true"]').waitFor();
  await selectWord(page, root, 'Select');
  const floating = page.locator(
    `[role="toolbar"][aria-label="${copy.floating}"]`
  );
  await floating.locator(`button[aria-label="${copy.italic}"]:visible`).click();
  await page.waitForTimeout(150);
  const fontStyle = await root
    .locator('em', { hasText: 'Select' })
    .evaluate((element) => getComputedStyle(element).fontStyle);
  assert(
    fontStyle === 'italic',
    'floating toolbar Italic slants the selection'
  );
}

async function readTheme(page) {
  return page.evaluate(() => ({
    preset: document.documentElement.dataset.themePreset,
    resolved: document.documentElement.dataset.themeResolved,
    lang: document.documentElement.lang,
  }));
}

function assertTheme(spec, theme) {
  assert(
    theme.preset === spec.preset && theme.resolved === spec.mode,
    `${spec.name}: theme ${JSON.stringify(theme)}`
  );
  if (spec.locale === 'zh-CN') {
    assert(theme.lang.startsWith('zh'), `${spec.name}: locale ${theme.lang}`);
  }
}

async function verifyCase(browser, spec, report) {
  const { context, page, errors } = await openDocs(
    browser,
    spec,
    '/docs/toolbar',
    baseUrl
  );
  try {
    assertTheme(spec, await readTheme(page));
    if (spec.behavior) await verifyToolbarShortcuts(page, spec);
    const appearance = await verifyAppearance(page, spec);
    if (spec.behavior) {
      await verifyMarkdown(page, spec);
      await verifyFloating(page, spec);
    }
    assert(
      errors.length === 0,
      `${spec.name} console errors: ${errors.join(' | ')}`
    );
    report.push({
      name: spec.name,
      english: appearance.english,
      cjk: appearance.cjk,
      comment: appearance.commentSlant,
      synthesis: appearance.faces.synthesis,
    });
    process.stdout.write(`ok ${spec.name}\n`);
  } finally {
    await context.close();
  }
}

const browser = await launchBrowser();
const report = [];
try {
  for (const spec of CASES) await verifyCase(browser, spec, report);
  writeFileSync(
    join(outputDir, 'report.json'),
    JSON.stringify(report, null, 2)
  );
  process.stdout.write(`Italic faces verified. Evidence: ${outputDir}\n`);
} finally {
  await browser.close();
}
