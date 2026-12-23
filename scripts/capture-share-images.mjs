/**
 * Redraws `site/public/share/*.png` from the running site.
 *
 *   bun run build && bun run preview
 *   node scripts/capture-share-images.mjs http://localhost:5273 [docs-zh-CN …]
 *
 * Each image is a headline above a real screenshot, so rerun it after a visible
 * redesign of one of these pages. Tutorials show the picture of their page, which
 * `check-tutorials.ts --pictures` takes, and need no running site.
 */
import { mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const base = process.argv[2] ?? 'http://localhost:5273';
const out = join(
  dirname(fileURLToPath(import.meta.url)),
  '../site/public/share'
);

/** `crop` is the part of the page to show; `prepare` puts it to work first. */
const pages = {
  home: {
    path: '/',
    title: {
      en: 'Rich text. Made for HeroUI.',
      'zh-CN': '融入 HeroUI 的编辑器',
    },
    crop: '.poster',
  },
  components: {
    path: '/components',
    title: {
      en: 'Toolbars and menus to copy',
      'zh-CN': '可以直接复制的工具栏和菜单',
    },
    crop: '.style-card-hero',
  },
  themes: {
    path: '/themes',
    title: { en: 'Make a HeroUI theme', 'zh-CN': '做一套 HeroUI 主题' },
    crop: '.studio',
  },
  playground: {
    path: '/playground',
    title: { en: 'Try every editor option', 'zh-CN': '试遍编辑器的每个选项' },
    crop: '.playground-workspace',
  },
  docs: {
    path: '/docs/quick-start',
    title: { en: 'Add an editor to React', 'zh-CN': '给 React 加一个编辑器' },
    crop: '[data-example="seeded-editor"] .docs-example-demo > *',
    prepare: async (page, locale) => {
      await page
        .locator('[data-example="seeded-editor"] [contenteditable] p')
        .first()
        .click();
      if (locale === 'zh-CN') {
        // The example itself is in English in both languages.
        await page.keyboard.press('ControlOrMeta+a');
        await page.keyboard.press('Backspace');
        await page.keyboard.type('# 春季版本发布说明');
        await page.keyboard.press('Enter');
        await page.keyboard.type('先发布小的改动，再写下改了什么。');
      }
      await page.keyboard.press('End');
      await page.keyboard.press('Enter');
      await page.keyboard.type('/');
    },
  },
  examples: {
    path: '/examples/ai-diff',
    title: { en: 'Examples you can run', 'zh-CN': '可以运行的示例' },
    crop: '.docs-example-demo > *',
    prepare: (page) =>
      page
        .locator('.docs-example-demo button', {
          hasText: /Suggest edits|建议修改/,
        })
        .click(),
  },
  'build-a-blog': {
    title: {
      en: 'Build a blog with Next.js',
      'zh-CN': '用 Next.js 搭一个博客',
    },
  },
  'review-a-document': {
    title: {
      en: 'Comments and suggestions',
      'zh-CN': '给文档加评论和修改建议',
    },
  },
  'edit-a-word-file': {
    title: {
      en: 'Edit Word files in the browser',
      'zh-CN': '在浏览器里改 Word 文件',
    },
  },
  'word-to-markdown': {
    path: '/word-to-markdown',
    title: {
      en: 'Paste from Word, copy Markdown',
      'zh-CN': '粘贴 Word，拿走 Markdown',
    },
    crop: '.markdown-tool',
    prepare: async (page) => {
      await page.addStyleTag({
        content: '.markdown-tool { padding: 12px 20px }',
      });
      await page.locator('.markdown-tool-output button').first().click();
    },
  },
};

const inter = readFileSync(
  createRequire(import.meta.url).resolve(
    '@fontsource-variable/inter/files/inter-latin-wght-normal.woff2'
  )
).toString('base64');

const frame = (title, image, type = 'png') => `<!doctype html>
<style>
  @font-face { font-family: Inter; font-weight: 100 900;
    src: url(data:font/woff2;base64,${inter}); }
  body { margin: 0; width: 1200px; height: 630px; overflow: hidden;
    background: #f4f4f5; color: #18181b;
    font-family: Inter, 'Noto Sans SC', 'Noto Sans CJK SC', sans-serif; }
  h1 { margin: 0; box-sizing: border-box; height: 144px; padding: 44px 64px 0; font-size: 60px; line-height: 1.1;
    font-weight: 650; letter-spacing: -0.03em; white-space: nowrap; }
  img { display: block; width: 1072px; margin: 0 auto; border-radius: 20px 20px 0 0;
    box-shadow: 0 0 0 1px #0000001a; }
</style>
<h1>${title}</h1><img src="data:image/${type};base64,${image}">`;

const browser = await chromium.launch(
  process.env.CHROME ? { executablePath: process.env.CHROME } : {}
);
mkdirSync(out, { recursive: true });

const headlineHeight = 144;
const pictureWidth = 1072;

async function saveFramed(page, kind, locale, image, type) {
  await page.setViewportSize({ width: 1200, height: 630 });
  await page.setContent(frame(pages[kind].title[locale], image, type));
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({
    path: join(out, `${kind}-${locale}.png`),
    scale: 'css',
  });
  await page.close();
}

async function capture(kind, locale) {
  const { path, crop, prepare } = pages[kind];
  const page = await browser.newPage({
    viewport: { width: 1240, height: 1400 },
    deviceScaleFactor: 2,
    colorScheme: 'light',
    reducedMotion: 'reduce',
  });
  if (!path) {
    const picture = join(out, `../tutorials/${kind}-${locale}.webp`);
    const image = readFileSync(picture, 'base64');
    return saveFramed(page, kind, locale, image, 'webp');
  }
  const prefix = locale === 'en' ? '' : `/${locale}`;
  await page.goto(base + (path === '/' ? prefix || '/' : prefix + path));
  await page.waitForTimeout(2500);
  await page.addStyleTag({
    content:
      '.site-header, .docs-toc-bar { visibility: hidden } * { caret-color: transparent }',
  });
  const target = page.locator(crop).first();
  // Near the top, so menus open downwards into the picture.
  await target.evaluate((element) => element.scrollIntoView());
  await prepare?.(page, locale);
  await page.waitForTimeout(1500);
  const { x, y, width } = await target.boundingBox();
  const shot = await page.screenshot({
    clip: {
      x,
      y,
      width,
      height: ((630 - headlineHeight) * width) / pictureWidth,
    },
  });
  await saveFramed(page, kind, locale, shot.toString('base64'));
}

const only = process.argv.slice(3);
await Promise.all(
  Object.keys(pages).flatMap((kind) =>
    ['en', 'zh-CN']
      .filter((locale) => !only.length || only.includes(`${kind}-${locale}`))
      .map((locale) => capture(kind, locale))
  )
);
await browser.close();
