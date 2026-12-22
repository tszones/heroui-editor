/**
 * Pictures that are only read open large.
 * BASE_URL=http://localhost:5423 node tests/e2e/image-lightbox-flow.mjs
 */
import {
  box,
  documentOf,
  image,
  near,
  paragraph,
  runScenarios,
} from './image-support.mjs';
import { assert, launchBrowser } from './support.mjs';

const picture = (width, height, name, fields = {}, caption) =>
  image(
    {
      src: `/picture/${width}x${height}-${name}.svg`,
      altText: `A ${name}`,
      width,
      height,
      ...fields,
    },
    caption
  );
const state = documentOf(
  paragraph('Before'),
  picture(1600, 900, 'sea', { displayWidth: 50 }, 'The harbour'),
  picture(900, 1200, 'tower', { displayWidth: 40 }),
  picture(800, 800, 'linked', { link: 'https://example.com/a' }),
  picture(320, 200, 'small')
);
const editor = { editors: [{ state, readOnly: true }] };
const reader = { editors: [{ state }], reader: true };

const zoom = (page, name) =>
  page.getByRole('button', { name: `Enlarge image: A ${name}` });
const dialog = (page) => page.getByRole('dialog');
const shown = (page, name) => dialog(page).getByAltText(`A ${name}`);

async function enlarge(page, name) {
  await zoom(page, name).click();
  await shown(page, name).waitFor();
  // The viewer grows a little while it opens.
  await page.waitForTimeout(300);
}
const closed = (page) => dialog(page).waitFor({ state: 'detached' });

async function browse(page) {
  await enlarge(page, 'sea');
  assert(await dialog(page).getByText('The harbour').isVisible(), 'caption');
  assert(await dialog(page).getByText('1 / 3').isVisible(), 'the first');
  await page.keyboard.press('ArrowRight');
  await shown(page, 'tower').waitFor();
  assert((await dialog(page).getByText('The harbour').count()) === 0, 'gone');
  await page.keyboard.press('ArrowRight');
  await shown(page, 'small').waitFor();
  await page.keyboard.press('ArrowRight');
  await shown(page, 'sea').waitFor();
  await page.keyboard.press('ArrowLeft');
  await shown(page, 'small').waitFor();
  await page.keyboard.press('Escape');
  await closed(page);
  await page.waitForFunction(
    () =>
      document.activeElement.getAttribute('aria-label') ===
      'Enlarge image: A sea',
    undefined,
    { timeout: 2000 }
  );
}

const scenarios = {
  async 'arrow keys, Escape and the focus, in the read-only editor'(open) {
    const { page } = await open(editor);
    await browse(page);
    // It starts at the picture that was clicked, not where it was left.
    await enlarge(page, 'sea');
  },

  async 'the same in the reader'(open) {
    const { page } = await open(reader);
    await browse(page);
  },

  async 'pictures fit the screen and keep their shape'(open) {
    for (const viewport of [
      { width: 1280, height: 800 },
      { width: 390, height: 844 },
      { width: 844, height: 390 },
    ]) {
      const { page } = await open(reader, { viewport });
      await enlarge(page, 'sea');
      for (const [name, ratio, natural] of [
        ['sea', 16 / 9, 1600],
        ['tower', 3 / 4, 900],
        ['small', 1.6, 320],
      ]) {
        await shown(page, name).waitFor();
        await page.waitForTimeout(250);
        const at = await box(shown(page, name));
        near(at.width / at.height, ratio, 0.02, `${name} keeps its shape`);
        assert(at.width <= natural + 1, `${name} is not blown up`);
        assert(
          at.left >= 0 &&
            at.right <= viewport.width &&
            at.top >= 0 &&
            at.top + at.height <= viewport.height,
          `${name} on the screen: ${JSON.stringify(at)}`
        );
        await page.keyboard.press('ArrowRight');
      }
    }
  },

  async 'a mouse closes it anywhere but on the controls'(open) {
    const { page } = await open(reader);
    await enlarge(page, 'sea');
    await dialog(page).getByText('The harbour').click();
    await dialog(page).getByRole('button', { name: 'Next image' }).click();
    await shown(page, 'tower').waitFor();
    await dialog(page).getByRole('button', { name: 'Previous image' }).click();
    await shown(page, 'sea').click();
    await closed(page);
    await enlarge(page, 'sea');
    await page.mouse.click(20, 400);
    await closed(page);
    await enlarge(page, 'sea');
    await dialog(page).getByRole('button', { name: 'Close' }).click();
    await closed(page);
  },

  async 'the keyboard opens it'(open) {
    const { page } = await open(editor);
    await zoom(page, 'tower').focus();
    await page.keyboard.press('Enter');
    await shown(page, 'tower').waitFor();
  },

  async 'a picture with a link follows it'(open) {
    const { page } = await open(reader);
    assert((await zoom(page, 'linked').count()) === 0, 'not enlarged');
    const link = page.locator('a[href="https://example.com/a"] img');
    assert((await link.count()) === 1, 'a link');
  },

  async 'from right to left the next picture is on the left'(open) {
    const { page } = await open({ ...reader, dir: 'rtl' });
    await enlarge(page, 'sea');
    await page.keyboard.press('ArrowLeft');
    await shown(page, 'tower').waitFor();
    const [next, previous] = [
      await box(dialog(page).getByRole('button', { name: 'Next image' })),
      await box(dialog(page).getByRole('button', { name: 'Previous image' })),
    ];
    assert(next.left < previous.left, 'next is on the left');
  },

  async 'a finger swipes, and a tap on the picture stays'(open) {
    const { page, context } = await open(reader, {
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    await zoom(page, 'sea').tap();
    await shown(page, 'sea').waitFor();
    await page.waitForTimeout(300);
    const at = await box(shown(page, 'sea'));
    const y = at.top + at.height / 2;
    const cdp = await context.newCDPSession(page);
    const touch = (type, x) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: x === undefined ? [] : [{ x, y }],
      });
    const drag = async (from, to) => {
      await touch('touchStart', from);
      for (let step = 1; step <= 6; step++)
        await touch('touchMove', from + ((to - from) * step) / 6);
    };
    await drag(200, 180);
    near((await box(shown(page, 'sea'))).left, at.left - 20, 8, 'follows');
    await touch('touchEnd');
    await page.waitForTimeout(300);
    near((await box(shown(page, 'sea'))).left, at.left, 0.5, 'springs back');
    await drag(280, 120);
    await touch('touchEnd');
    await shown(page, 'tower').waitFor();
    await page.waitForTimeout(300);
    await drag(120, 280);
    await touch('touchEnd');
    await shown(page, 'sea').waitFor();
    await shown(page, 'sea').tap();
    await page.waitForTimeout(300);
    assert(await shown(page, 'sea').isVisible(), 'a tap may start a zoom');
    for (const name of ['Close', 'Next image', 'Previous image']) {
      const { width, height } = await box(
        dialog(page).getByRole('button', { name })
      );
      assert(width >= 44 && height >= 44, `${name}: ${width} by ${height}`);
    }
    await page.touchscreen.tap(195, 120);
    await closed(page);
  },

  async 'nothing loads before a picture is pointed at'(open) {
    const { page } = await open(editor);
    let loaded = false;
    page.on('request', (request) => {
      loaded ||= request.url().includes('/src/image-lightbox.tsx');
    });
    await page.getByText('Before').hover();
    await page.waitForTimeout(200);
    assert(!loaded, 'not yet');
    await zoom(page, 'sea').hover();
    await page.waitForTimeout(300);
    assert(loaded, 'on its way');
  },

  async 'the enlarge button of the figure style opens the same viewer'(open) {
    const { page } = await open({
      editors: [
        {
          styled: true,
          state: documentOf(
            paragraph('Before'),
            {
              ...picture(1600, 900, 'sea', {}, 'Sea'),
              $: { blockStyle: 'figure' },
            },
            picture(900, 1200, 'tower', { displayWidth: 40 })
          ),
        },
      ],
    });
    await page.locator('figure img').first().hover();
    const enlargeButton = page.getByRole('button', { name: 'Enlarge image' });
    await enlargeButton.first().click();
    await shown(page, 'sea').waitFor();
    assert(await dialog(page).getByText('1 / 2').isVisible(), 'both');
    await page.keyboard.press('ArrowRight');
    await shown(page, 'tower').waitFor();
    await page.keyboard.press('Escape');
    await closed(page);
  },
};

await runScenarios(launchBrowser, scenarios);
