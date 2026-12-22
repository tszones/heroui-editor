import type { Browser, Page } from 'playwright';
import { check } from '../verify-design-system/helpers.ts';
import { base, type Ctx, newTrackedContext } from './support.ts';

interface Frame {
  at: number;
  data: string;
}

/** Records every painted frame, small, while `act` runs. */
async function record(page: Page, act: () => Promise<void>) {
  const session = await page.context().newCDPSession(page);
  const frames: Frame[] = [];
  session.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    frames.push({ at: metadata.timestamp ?? 0, data });
    session
      .send('Page.screencastFrameAck', { sessionId })
      .catch(() => undefined);
  });
  await session.send('Page.startScreencast', {
    format: 'png',
    maxWidth: 160,
    maxHeight: 100,
    everyNthFrame: 1,
  });
  await page.waitForTimeout(200);
  await act();
  await session.send('Page.stopScreencast');
  return frames;
}

/** Frames that differ from both neighbours while those two look alike. */
function flashes(page: Page, frames: Frame[]) {
  return page.evaluate(
    async (sources) => {
      const images: number[][] = [];
      for (const source of sources) {
        const image = new Image();
        image.src = `data:image/png;base64,${source}`;
        await image.decode();
        const canvas = document.createElement('canvas');
        canvas.width = 32;
        canvas.height = 20;
        const context = canvas.getContext('2d');
        if (!context) throw new Error('no canvas');
        context.drawImage(image, 0, 0, 32, 20);
        images.push([...context.getImageData(0, 0, 32, 20).data]);
      }
      const difference = (left: number[] = [], right: number[] = []) =>
        left.reduce(
          (sum, value, at) => sum + Math.abs(value - (right[at] ?? 0)),
          0
        ) / left.length;
      return images.filter((image, at) => {
        if (at === 0 || at === images.length - 1) return false;
        const before = difference(images[at - 1], image);
        const after = difference(image, images[at + 1]);
        const around = difference(images[at - 1], images[at + 1]);
        return (
          before > 1.5 && after > 1.5 && around < 0.5 * Math.min(before, after)
        );
      }).length;
    },
    frames.map(({ data }) => data)
  );
}

/** The old page must not come back for a frame once a reveal has ended. */
export async function verifyNoFlash(browser: Browser, ctx: Ctx) {
  const { context, page } = await newTrackedContext(browser);
  await page.goto(`${base}/themes?scheme=light`, { waitUntil: 'networkidle' });
  await page.locator('.sheet h1').waitFor();
  await page.waitForTimeout(500);
  const steps = [
    page.locator('.mode-switch button').nth(1),
    page.locator('.mode-switch button').nth(0),
    page.locator('[data-preset="mint"]'),
    page.locator('.dock-actions button').nth(2),
  ];
  const frames = await record(page, async () => {
    for (const step of steps) {
      await step.click();
      await page.waitForTimeout(1400);
    }
  });
  const count = await flashes(page, frames);
  check(
    ctx,
    'no frame of the old theme returns after a switch',
    count === 0 && frames.length > 60,
    `${count} in ${frames.length} frames`
  );
  await context.close();
}
