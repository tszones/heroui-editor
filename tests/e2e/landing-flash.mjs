import { assert } from './support.mjs';

/** Small frames, as numbers: enough to see the whole page change colour. */
function readPixels(page, frames) {
  return page.evaluate(
    (list) =>
      Promise.all(
        list.map(async (data) => {
          const image = new Image();
          image.src = `data:image/png;base64,${data}`;
          await image.decode();
          const canvas = document.createElement('canvas');
          canvas.width = 32;
          canvas.height = 20;
          const context = canvas.getContext('2d');
          context.drawImage(image, 0, 0, 32, 20);
          return [...context.getImageData(0, 0, 32, 20).data];
        })
      ),
    frames
  );
}

const difference = (a, b) =>
  a.reduce((sum, value, i) => sum + Math.abs(value - b[i]), 0) / a.length;

/** Frames unlike both neighbours, while those neighbours look alike. */
function countFlashes(pixels) {
  return pixels.filter((frame, i) => {
    if (i === 0 || i === pixels.length - 1) return false;
    const before = difference(pixels[i - 1], frame);
    const after = difference(frame, pixels[i + 1]);
    const around = difference(pixels[i - 1], pixels[i + 1]);
    return (
      Math.min(before, after) > 1.5 && around < Math.min(before, after) / 2
    );
  }).length;
}

async function record(page, action) {
  const session = await page.context().newCDPSession(page);
  const frames = [];
  session.on('Page.screencastFrame', ({ data, sessionId }) => {
    frames.push(data);
    session.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  });
  await session.send('Page.startScreencast', {
    format: 'png',
    maxWidth: 160,
    maxHeight: 100,
    everyNthFrame: 1,
  });
  await action();
  await session.send('Page.stopScreencast');
  await session.detach();
  return readPixels(page, frames);
}

/** The old theme must not come back for a frame when the reveal ends. */
export async function verifyNoFlash(page, clickStrip) {
  for (const [name, mode, label] of [
    ['mint', 'dark', 'light to dark'],
    ['mouve', 'light', 'dark to light'],
    ['sky', 'light', 'strip in the same mode'],
  ]) {
    const pixels = await record(page, async () => {
      await clickStrip(page, name);
      await page.waitForFunction(
        ([preset, resolved]) => {
          const { themePreset, themeResolved, themeReveal } =
            document.documentElement.dataset;
          return (
            themePreset === preset && themeResolved === resolved && !themeReveal
          );
        },
        [name, mode]
      );
      await page.waitForTimeout(300);
    });
    assert(pixels.length > 15, `${label}: only ${pixels.length} frames seen`);
    const flashes = countFlashes(pixels);
    assert(flashes === 0, `${label}: ${flashes} single-frame flashes`);
  }
}
