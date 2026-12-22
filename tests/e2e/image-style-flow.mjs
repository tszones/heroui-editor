import {
  documentOf,
  image,
  near,
  paragraph,
  runScenarios,
} from './image-support.mjs';
import { assert, launchBrowser } from './support.mjs';

const long =
  'The market opens before sunrise. Boats come in one after another, and the first buyers are already waiting on the pier with their crates. '.repeat(
    4
  );
const styled = (blockStyle, fields, caption) => ({
  ...image(fields, caption),
  $: { blockStyle },
});
const openStyled = (open, node, dir) => {
  const state = documentOf(paragraph('Before'), node, paragraph(long));
  return open({ dir, editors: [{ styled: true, state }] });
};

const boxOf = (locator) => locator.boundingBox();
const widthOf = (page) =>
  page.evaluate(
    () =>
      window.editors[0]
        .getEditorState()
        .toJSON()
        .root.children.find((node) => node.type === 'image').displayWidth
  );

/** Drags one edge and checks that the edge stays under the pointer. */
async function dragEdge(page, side, travel) {
  await page.locator('figure img').click();
  const handle = page.locator(`[data-image-handle=${side}]`);
  const grip = await boxOf(handle);
  const x = grip.x + grip.width / 2;
  const y = grip.y + grip.height / 2;
  const figure = page.locator('figure');
  const before = await boxOf(figure);
  await page.mouse.move(x, y);
  await page.mouse.down();
  const edge = (box) => (grip.x < before.x + 40 ? box.x : box.x + box.width);
  for (let step = 1; step <= 8; step += 1) {
    const at = x + (travel * step) / 8;
    await page.mouse.move(at, y);
    near(
      edge(await boxOf(figure)) - edge(before),
      at - x,
      14,
      `edge at step ${step}`
    );
  }
  const during = await boxOf(figure);
  await page.mouse.up();
  await page.waitForTimeout(100);
  const after = await boxOf(figure);
  near(after.width, during.width, 0.6, 'width after the release');
  near(after.x, during.x, 0.6, 'place after the release');
  return { before, after };
}

const scenarios = {
  async 'a framed image is resized with its frame'(open) {
    const { page } = await openStyled(
      open,
      styled('figure', { displayWidth: 60 }, 'At noon')
    );
    const { before, after } = await dragEdge(page, 'end', 130);
    assert(after.width > before.width + 100, 'the frame grew');
    const picture = await boxOf(page.locator('figure img'));
    near(picture.width, after.width, 3, 'the picture fills the frame');
    assert((await widthOf(page)) > 60, 'the width was saved');
  },
  async 'a framed image has one caption, typed in place'(open) {
    const { page } = await openStyled(
      open,
      styled('figure', { displayWidth: 60 }, 'At noon')
    );
    await page.getByText('At noon').click();
    await page.keyboard.press('End');
    await page.keyboard.type(' today');
    const text = await page.locator('figure').innerText();
    assert(text.trim() === 'At noon today', `caption reads ${text}`);
    assert(
      (await page.locator('figure input').count()) === 0,
      'no second caption field'
    );
  },
  async 'without a caption the frame ends at the picture'(open) {
    const { page, picture, figure } = await openStyled(
      open,
      styled('figure', { displayWidth: 60 })
    );
    const [frame, inside] = await Promise.all([boxOf(figure), boxOf(picture)]);
    near(frame.height, inside.height, 3, 'nothing below the picture');
    const button = page.getByRole('button', { name: 'Enlarge image' });
    const opacity = () =>
      button.evaluate((element) => getComputedStyle(element).opacity);
    assert((await opacity()) === '0', 'the button waits for the pointer');
    await picture.hover();
    await page.waitForTimeout(300);
    assert((await opacity()) === '1', 'the button shows');
    await button.click();
    await page.getByRole('dialog').getByRole('img').waitFor();
  },
  async 'a tap opens a picture that is only read'(open) {
    const { page, picture } = await open(
      {
        editors: [
          {
            styled: true,
            readOnly: true,
            state: documentOf(styled('figure', {}, 'At noon')),
          },
        ],
      },
      { viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true }
    );
    const { x, y, width, height } = await boxOf(picture);
    await page.touchscreen.tap(x + width / 2, y + height / 2);
    await page.getByRole('dialog').getByRole('img').waitFor();
  },
  async 'an image beside the text is resized from its free edge'(open) {
    const { page } = await openStyled(open, styled('side', {}, 'The pier'));
    await page.locator('figure img').click();
    await page.locator('[data-image-handle]').first().waitFor();
    assert(
      (await page.locator('[data-image-handle]').count()) === 1,
      'one edge can move'
    );
    const { before, after } = await dragEdge(page, 'start', -90);
    near(
      after.x + after.width,
      before.x + before.width,
      0.6,
      'the far edge stays'
    );
  },
  async 'the image toolbar opens the styles and changes one'(open) {
    const { page, toolbar } = await openStyled(
      open,
      styled('figure', { displayWidth: 60 }, 'At noon')
    );
    await page.locator('figure img').click();
    await toolbar.waitFor();
    const style = page.getByRole('button', { name: 'Block style' });
    assert((await style.count()) === 1, 'one way to the styles');
    await style.click();
    await page.getByRole('radio', { name: 'Beside text' }).click();
    await page.keyboard.press('Escape');
    await page.waitForTimeout(200);
    const look = await page.evaluate(
      () =>
        window.editors[0]
          .getEditorState()
          .toJSON()
          .root.children.find((node) => node.type === 'image').$
    );
    assert(look.blockStyle === 'side', JSON.stringify(look));
    assert(
      (await page.locator('figure').innerText()).trim() === 'At noon',
      'the caption stays'
    );
  },
  async 'right to left, the image beside the text is mirrored'(open) {
    const { page } = await openStyled(
      open,
      styled('side', { displayWidth: 40 }, 'الميناء'),
      'rtl'
    );
    const { before, after } = await dragEdge(page, 'start', 90);
    assert(after.width > before.width + 60, 'it grew towards the text');
    near(after.x, before.x, 0.6, 'the far edge stays');
  },
};

await runScenarios(launchBrowser, scenarios);
