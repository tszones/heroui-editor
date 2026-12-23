/**
 * Swiping through the components page on a phone, with a processor a quarter
 * as fast. Every card holds an editor, and none of them may slow the page down.
 * BASE_URL=https://heroui-editor.tszones.com node tests/e2e/components-scroll.mjs
 */
import { measureScroll, tooSlow } from '../browsers/scroll-frames.mjs';
import { assert, launchBrowser } from './support.mjs';

const base = process.env.BASE_URL ?? 'http://127.0.0.1:5273';
const rounds = Number(process.env.ROUNDS ?? 3);
const seconds = Number(process.env.SECONDS_EACH ?? 10);

const words = 'The boats leave early and the market opens behind them. ';
const plainPage = `<!doctype html><meta name="viewport" content="width=device-width">${`<h2>Harbor</h2><p>${words.repeat(5)}</p>`.repeat(400)}`;

const browser = await launchBrowser();
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
  deviceScaleFactor: 2,
});

async function measureCards() {
  const page = await context.newPage();
  await page.goto(`${base}/components`);
  await page.locator('.style-card [data-lexical-editor]').first().waitFor();
  await page.waitForTimeout(3000);
  const frames = await measureScroll(page, { seconds });
  // The cards on the screen get their editors once the finger stops.
  await page.waitForFunction(
    () =>
      [...document.querySelectorAll('.style-grid .style-card')]
        .filter((card) => {
          const { top, bottom } = card.getBoundingClientRect();
          return bottom > 100 && top < innerHeight - 100;
        })
        .every((card) => card.querySelector('[data-lexical-editor]')),
    undefined,
    { timeout: 10_000 }
  );
  await page.close();
  return frames;
}

async function measureText() {
  const page = await context.newPage();
  await page.setContent(plainPage);
  const frames = await measureScroll(page, { seconds: 3 });
  await page.close();
  return frames;
}

let problem = null;
try {
  for (let round = 1; round <= rounds; round += 1) {
    const frames = await measureCards();
    const plain = await measureText();
    problem = tooSlow(frames, plain);
    process.stdout.write(
      `${round}: ${JSON.stringify(frames)}, plain page ${JSON.stringify(plain)}\n`
    );
    if (!problem && !process.env.ALL_ROUNDS) break;
  }
} finally {
  await browser.close();
}
assert(!problem, problem);
