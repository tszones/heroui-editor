import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { trackErrors } from './support.mjs';

export const baseUrl = process.env.BASE_URL ?? 'http://127.0.0.1:5278';
export const outputDir = fileURLToPath(
  new URL('../../artifacts/heroui-native-controls/editor/', import.meta.url)
);
mkdirSync(outputDir, { recursive: true });

export const SIZES = [
  { name: 'desktop', width: 1296, height: 900 },
  { name: 'mobile', width: 390, height: 844 },
];

export const LOCALES = [
  {
    id: 'en',
    prefix: '',
    slashLabel: 'Insert block',
    suggestionLabel: 'Suggestions',
    linkLabel: 'Link',
    linkInputLabel: 'Link URL',
    comments: {
      add: 'Comment',
      placeholder: 'Write a comment',
      deleteThread: 'Delete thread',
      question: 'Delete this thread and its highlight?',
      cancel: 'Cancel',
      confirm: 'Delete',
    },
  },
  {
    id: 'zh-CN',
    prefix: '/zh-CN',
    slashLabel: '插入块',
    suggestionLabel: '建议',
    linkLabel: '链接',
    linkInputLabel: '链接地址',
    comments: {
      add: '评论',
      placeholder: '写下评论',
      deleteThread: '删除讨论',
      question: '删除这个讨论及其高亮？',
      cancel: '取消',
      confirm: '删除',
    },
  },
];

export async function newPage(browser, size, theme) {
  const context = await browser.newContext({
    viewport: { width: size.width, height: size.height },
    hasTouch: size.width < 500,
  });
  if (theme) {
    await context.addInitScript(({ preset, mode }) => {
      localStorage.setItem(
        'heroui-editor-theme',
        JSON.stringify({ preset, mode })
      );
    }, theme);
  }
  const page = await context.newPage();
  const errors = trackErrors(page);
  return { context, page, errors };
}

/** Ready once the diagram is drawn: it moves the text below it. */
export async function openPlayground(page, locale) {
  await page.goto(baseUrl + locale.prefix + '/playground');
  const editor = page
    .locator('.playground-editor [contenteditable="true"]')
    .first();
  await editor.locator('svg[id^="heroui-mermaid"]').waitFor();
  return editor;
}

export async function openSlashAtEnd(page, editor) {
  await editor.click();
  await page.keyboard.press('Control+End');
  await page.keyboard.press('Enter');
  await page.mouse.move(2, 2);
  await page.keyboard.type('/');
  const menu = page.locator('[data-editor-slash-menu]');
  await menu.waitFor();
  return menu;
}

export async function typeWithMouseAway(page, text) {
  await page.mouse.move(2, 2);
  await page.keyboard.type(text);
}
