/** Pictures of the finished tutorials, for their pages and share images. */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Browser, Page } from 'playwright';
import type { Locale } from '../site/i18n/config.ts';
import type { TutorialProject } from '../site/lib/recipe-files.ts';
import {
  answer,
  proposeWords,
  selectWords,
  surface,
} from './tutorial-walks.ts';

type Shot = {
  url: string;
  app: string;
  browser: Browser;
  locale: Locale;
  path: string;
};

const publicFile = (path: string) =>
  fileURLToPath(new URL(`../site/public/${path}`, import.meta.url));

async function open({ browser, locale }: Shot, password?: string) {
  const context = await browser.newContext({
    viewport: { width: 960, height: 600 },
    deviceScaleFactor: 2,
    locale,
    colorScheme: 'light',
    reducedMotion: 'reduce',
    httpCredentials: password ? { username: 'me', password } : undefined,
  });
  return context.newPage();
}

async function take(page: Page, path: string) {
  await page.addStyleTag({
    content: '* { caret-color: transparent } nextjs-portal { display: none }',
  });
  await page.mouse.move(0, 0);
  await page.waitForTimeout(1500);
  await page.screenshot({ path });
  await page.context().close();
}

const post = {
  en: ['A week by the lake', 'We left on Friday with two bags and no plan.'],
  'zh-CN': ['湖边一周', '周五出发，两个包，没有计划。'],
};

/** Pastes the lower half of a sample picture, so the text stays in view. */
async function pasteLake(page: Page) {
  const lake = readFileSync(publicFile('samples/lake.webp'), 'base64');
  await page.locator(surface).evaluate(async (root, data) => {
    const image = new Image();
    image.src = `data:image/webp;base64,${data}`;
    await image.decode();
    const { naturalWidth: width, naturalHeight: height } = image;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height * 0.6;
    canvas.getContext('2d')?.drawImage(image, 0, -height * 0.22);
    const blob = await new Promise<Blob | null>((done) =>
      canvas.toBlob(done, 'image/png')
    );
    if (!blob) throw new Error('No picture');
    const clipboardData = new DataTransfer();
    clipboardData.items.add(new File([blob], 'lake.png', { type: blob.type }));
    const paste = { clipboardData, bubbles: true, cancelable: true };
    root.dispatchEvent(new ClipboardEvent('paste', paste));
  }, lake);
}

async function pictureBlog(shot: Shot) {
  const page = await open(shot, 'choose-your-own');
  await page.goto(`${shot.url}/admin`);
  await page.getByRole('button', { name: 'New post' }).click();
  const [title, text] = post[shot.locale];
  await page.getByLabel('Title').fill(title);
  await page.locator(surface).click();
  await page.keyboard.type(text);
  await page.keyboard.press('Enter');
  await pasteLake(page);
  await page.locator('img[src^="/images/"]').waitFor();
  await page.waitForTimeout(1500);
  await page.getByText('Saved', { exact: true }).waitFor();
  await page.evaluate(() => window.scrollTo(0, 0));
  await take(page, shot.path);
}

const review = {
  en: {
    text: '# Opening week\n\nWe open the new shop on Monday at nine.\n\nCoffee is free for the first hundred guests. Everybody else gets a cookie.\n\nPlease tell your friends.',
    changes: [
      ['at nine', 'at ten'],
      ['a cookie', 'two cookies'],
    ],
    comment: ['Please tell', 'Shall we add the address?'],
  },
  'zh-CN': {
    text: '# 开业第一周\n\n新店周一上午九点开门。\n\n前一百位客人咖啡免费，其他人送一块饼干。\n\n欢迎告诉朋友。',
    changes: [
      ['九点', '十点'],
      ['一块饼干', '两块饼干'],
    ],
    comment: ['告诉朋友', '要不要加上地址？'],
  },
};

async function pictureReview(shot: Shot) {
  const { text, changes, comment } = review[shot.locale];
  writeFileSync(
    join(shot.app, 'data/document.json'),
    JSON.stringify({ content: text, version: 0 })
  );
  const page = await open(shot);
  // Two columns, as on a laptop.
  await page.setViewportSize({ width: 1080, height: 675 });
  await page.goto(`${shot.url}/?as=jonas`);
  for (const [from = '', to = ''] of changes)
    await proposeWords(page, from, to);
  const [words = '', question = ''] = comment;
  await selectWords(page, words);
  await page.getByRole('button', { name: 'Comment', exact: true }).click();
  await answer(page, question);
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await page.getByText('Saved', { exact: true }).waitFor();
  await page.goto(`${shot.url}/?as=maya`);
  await page.getByText(question).first().waitFor();
  await take(page, shot.path);
}

async function pictureWord(shot: Shot) {
  const page = await open(shot);
  await page.goto(shot.url);
  const name = shot.locale === 'en' ? '' : `-${shot.locale}`;
  await page
    .locator('input[type=file]')
    .setInputFiles(publicFile(`tutorials/opening-week${name}.docx`));
  await page.locator(`${surface} table`).first().waitFor();
  await take(page, shot.path);
}

export const pictures: Record<TutorialProject, (shot: Shot) => Promise<void>> =
  { blog: pictureBlog, review: pictureReview, word: pictureWord };
