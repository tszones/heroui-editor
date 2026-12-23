/** What a reader does at the end of each tutorial, in a real browser. */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Browser, Page } from 'playwright';

export const surface = '[contenteditable=true]';

export const sampleWordFile = fileURLToPath(
  new URL('../site/public/tutorials/opening-week.docx', import.meta.url)
);

export function expectText(text: string, part: string, isThere = true) {
  if (text.includes(part) !== isThere)
    throw new Error(`${isThere ? 'Missing' : 'Unexpected'}: ${part}\n${text}`);
}

/** Opens a page and fails on anything the browser reports as an error. */
export async function openPage(browser: Browser, password?: string) {
  const context = await browser.newContext({
    viewport: { width: 1200, height: 900 },
    httpCredentials: password ? { username: 'me', password } : undefined,
  });
  const page = await context.newPage();
  const errors: string[] = [];
  page.on('pageerror', ({ message }) => errors.push(message));
  return { page, errors };
}

async function pastePicture(page: Page) {
  await page.evaluate(async (selector) => {
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 320;
    const context = canvas.getContext('2d');
    if (context) context.fillStyle = 'tomato';
    context?.fillRect(0, 0, 640, 320);
    const blob = await new Promise<Blob | null>((done) =>
      canvas.toBlob(done, 'image/png')
    );
    const clipboardData = new DataTransfer();
    if (blob)
      clipboardData.items.add(
        new File([blob], 'shop.png', { type: 'image/png' })
      );
    const paste = { clipboardData, bubbles: true, cancelable: true };
    document
      .querySelector(selector)
      ?.dispatchEvent(new ClipboardEvent('paste', paste));
  }, surface);
  await page.locator('img[src^="/images/"]').waitFor();
}

async function writePost(url: string, page: Page) {
  await page.goto(`${url}/admin`);
  await page.getByRole('button', { name: 'New post' }).click();
  await page.getByLabel('Title').fill('Our first week');
  await page.locator(surface).click();
  await page.keyboard.type('## Monday\nWe opened at nine & sold out.');
  await pastePicture(page);
  // The address of the picture is saved a second after it arrived.
  await page.waitForTimeout(1500);
  await page.getByText('Saved', { exact: true }).waitFor();
  return page.url().split('/').pop();
}

/** Leaves the post and comes back to it, which must not bring old text back. */
async function reopenPost(page: Page) {
  const words = async (text: string) => {
    const field = page.locator(surface).filter({ visible: true });
    await field.click();
    await page.keyboard.press('ControlOrMeta+End');
    await page.keyboard.type(text);
    await page.waitForTimeout(200);
    await page.getByText('Saved', { exact: true }).waitFor();
    await page.getByRole('link', { name: 'All posts' }).click();
    await page.getByRole('heading', { name: 'Posts' }).waitFor();
  };
  await page.reload();
  await words(' Reopened by link.');
  await page.getByRole('link', { name: 'Our first week' }).click();
  await page.getByText('Reopened by link.').waitFor();
  await words(' Reopened with Back.');
  await page.goBack();
  await page.getByText('Reopened with Back.').waitFor();
}

export async function walkBlog(url: string, browser: Browser) {
  const closed = await fetch(`${url}/admin`);
  if (closed.status !== 401) throw new Error('/admin is open to everybody');
  const author = await openPage(browser, 'choose-your-own');
  const id = await writePost(url, author.page);
  const draft = await fetch(`${url}/posts/${id}`);
  expectText(await draft.text(), 'We opened', false);

  await reopenPost(author.page);
  await author.page.getByRole('button', { name: 'Publish' }).click();
  await author.page.getByText('Published.').waitFor();
  const reader = await openPage(browser);
  await reader.page.goto(url);
  await reader.page.getByRole('link', { name: 'Our first week' }).click();
  await reader.page.getByRole('heading', { name: 'Monday' }).waitFor();
  const width = await reader.page
    .locator('article img')
    .evaluate((image: HTMLImageElement) =>
      image.decode().then(() => image.naturalWidth)
    );
  if (width !== 640) throw new Error('The picture did not load');

  const feed = await (await fetch(`${url}/rss.xml`)).text();
  expectText(feed, 'We opened at nine &amp; sold out.');
  expectText(feed, `/posts/${id}-our-first-week</link>`);
  await author.page.keyboard.type(' More tomorrow.');
  return [...author.errors, ...reader.errors];
}

export async function selectWords(page: Page, words: string) {
  await page.locator(surface).getByText(words).first().waitFor();
  await page.locator(surface).evaluate((root, text) => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const start = walker.currentNode.textContent?.indexOf(text) ?? -1;
      if (start < 0) continue;
      const range = document.createRange();
      range.setStart(walker.currentNode, start);
      range.setEnd(walker.currentNode, start + text.length);
      (root as HTMLElement).focus();
      document.getSelection()?.removeAllRanges();
      document.getSelection()?.addRange(range);
      return;
    }
    throw new Error(`Not in the document: ${text}`);
  }, words);
}

export async function proposeWords(page: Page, from: string, to: string) {
  await selectWords(page, from);
  await page.getByRole('button', { name: 'Suggest', exact: true }).click();
  await answer(page, to);
}

/** Writes into the small field that just opened. */
export async function answer(page: Page, text: string) {
  const field = page.locator('input:focus');
  await field.fill(text);
  await field.press('Enter');
}

async function save(page: Page) {
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await page.getByText('Saved', { exact: true }).waitFor();
}

export async function walkReview(url: string, browser: Browser) {
  const { page, errors } = await openPage(browser);
  await page.goto(`${url}/?as=jonas`);
  await proposeWords(page, 'at nine', 'at ten');
  await proposeWords(page, 'a cookie', 'two cookies');
  await selectWords(page, 'Please tell');
  await page.getByRole('button', { name: 'Comment', exact: true }).click();
  await answer(page, 'Shall we add the address?');
  await save(page);

  await page.goto(`${url}/?as=maya`);
  await page.getByText('Shall we add the address?').first().waitFor();
  await page
    .getByRole('button', { name: /^Accept(?! all)/ })
    .first()
    .click();
  await page
    .getByRole('button', { name: /^Reject(?! all)/ })
    .first()
    .click();
  await save(page);
  const text = await page.locator(surface).innerText();
  expectText(text, 'at ten');
  expectText(text, 'a cookie');
  expectText(text, 'two cookies', false);
  return errors;
}

async function download(page: Page, button: string) {
  const started = page.waitForEvent('download');
  await page.getByRole('button', { name: button }).click();
  return readFileSync(await (await started).path(), 'utf8');
}

export async function walkWord(url: string, browser: Browser) {
  const { page, errors } = await openPage(browser);
  await page.goto(url);
  await page.locator('input[type=file]').setInputFiles(sampleWordFile);
  await page.locator(surface).getByText('Opening week').first().waitFor();
  await page.locator(surface).click();
  await page.keyboard.press('ControlOrMeta+End');
  await page.keyboard.type(' Changed in the browser.');
  const markdown = await download(page, 'Save as Markdown');
  expectText(markdown, '# Opening week');
  expectText(markdown, 'Changed in the browser.');
  const html = await download(page, 'Save as HTML');
  expectText(html, '<h1>Opening week</h1>');
  return errors;
}
