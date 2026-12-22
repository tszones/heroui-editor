/** Watches painted frames, because a one-frame flash never shows in the DOM. */
async function recordFrames(page, action) {
  const client = await page.context().newCDPSession(page);
  const frames = [];
  client.on('Page.screencastFrame', ({ data, sessionId }) => {
    frames.push(data);
    client.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  });
  await client.send('Page.startScreencast', {
    format: 'jpeg',
    quality: 40,
    maxWidth: 360,
    maxHeight: 240,
  });
  await page.waitForTimeout(150);
  frames.splice(0, Math.max(0, frames.length - 1));
  await action();
  await page.waitForTimeout(1200);
  await client.send('Page.stopScreencast');
  await client.detach();
  return frames;
}

/** Mean brightness of each frame, 0 (black) to 255 (white). */
async function brightness(page, frames) {
  return page.evaluate(async (list) => {
    const canvas = document.createElement('canvas');
    canvas.width = 36;
    canvas.height = 24;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    const values = [];
    for (const data of list) {
      const image = new Image();
      image.src = 'data:image/jpeg;base64,' + data;
      await image.decode();
      context.drawImage(image, 0, 0, 36, 24);
      const pixels = context.getImageData(0, 0, 36, 24).data;
      let sum = 0;
      for (let i = 0; i < pixels.length; i += 4)
        sum += (pixels[i] + pixels[i + 1] + pixels[i + 2]) / 3;
      values.push(Math.round(sum / (pixels.length / 4)));
    }
    return values;
  }, frames);
}

/** After a switch gets close to its final look it must stay there. */
export function findFlash(values) {
  const start = values[0];
  const end = values.at(-1);
  const span = Math.abs(end - start);
  if (values.length < 2 || span < 40) return 'theme did not change on screen';
  const settled = values.findIndex((v) => Math.abs(v - end) < span * 0.2);
  const back = values
    .slice(settled)
    .findIndex((v) => Math.abs(v - end) > span * 0.45);
  return back < 0 ? null : `old theme came back: ${values.join(' ')}`;
}

async function switchMode(page, mode) {
  await page
    .locator('.theme-trigger')
    .filter({ visible: true })
    .first()
    .click();
  const option = page.locator(`.theme-mode-option:has(input[value="${mode}"])`);
  await option.waitFor();
  await page.waitForTimeout(400);
  return () => option.click();
}

export async function checkThemeSwitch(page, helper, issues) {
  for (const mode of ['dark', 'light']) {
    const press = await switchMode(page, mode);
    const values = await brightness(helper, await recordFrames(page, press));
    const flash = findFlash(values);
    if (flash) issues.push(['theme-flash', `to ${mode}: ${flash}`]);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
  }
}

/** A saved dark theme must be dark from the first painted frame. */
export async function checkThemeReload(page, helper, issues) {
  await page.evaluate(() =>
    localStorage.setItem(
      'heroui-editor-theme',
      JSON.stringify({ preset: 'default', mode: 'dark' })
    )
  );
  await page.reload({ waitUntil: 'networkidle' });
  const frames = await recordFrames(page, () =>
    page.reload({ waitUntil: 'networkidle' })
  );
  const values = await brightness(helper, frames);
  if (Math.max(...values) > 128)
    issues.push([
      'theme-flash',
      `light frame on dark load: ${values.join(' ')}`,
    ]);
}
