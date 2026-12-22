/**
 * Dragging images beside each other, along a row and out of it.
 * BASE_URL=http://localhost:5423 node tests/e2e/image-row-drag-flow.mjs
 */
import {
  box,
  documentOf,
  image,
  near,
  paragraph,
  runScenarios,
  saved,
  TOOLBAR,
} from './image-support.mjs';
import { assert, launchBrowser } from './support.mjs';

const picture = (width, height, name, fields = {}) =>
  image({
    src: `/picture/${width}x${height}-${name}.svg`,
    width,
    height,
    ...fields,
  });
const beside = { row: true };
const editors = (...blocks) => ({
  editors: [{ state: documentOf(...blocks), blockHandle: true }],
});
const row = [
  paragraph('Before'),
  picture(1600, 900, 'sea'),
  picture(900, 1200, 'tower', beside),
  picture(800, 800, 'harbor', beside),
  paragraph('Between'),
  picture(1600, 600, 'wide', { displayWidth: 40, align: 'center' }),
  paragraph('After'),
];

/** `+` marks an image that stands beside the one before it. */
const order = async (page) =>
  (await saved(page))
    .map((node) =>
      node.type === 'image'
        ? (node.row ? '+' : '') + /-(\w+)\./.exec(node.src)[1]
        : (node.children[0]?.text ?? '_')
    )
    .join(' ');
const expectOrder = async (page, expected) => {
  const actual = await order(page);
  assert(actual === expected, `${actual} instead of ${expected}`);
};
const named = (page, name) => page.locator(`figure img[src*="-${name}."]`);
const line = (page) => page.locator('[data-block-drop-line]');

async function grab(page, name) {
  const from = await box(named(page, name));
  const start = { x: from.left + 60, y: from.top + 50 };
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x + 8, start.y + 4, { steps: 3 });
}

/** `x` and `y` are shares of the target. */
async function over(page, target, x, y) {
  const at = await box(target);
  const point = [at.left + at.width * x, at.top + at.height * y];
  await page.mouse.move(...point, { steps: 10 });
  // The line glides to its place, which takes longer on a busy computer.
  await page.waitForTimeout(150);
  await line(page).evaluateAll((lines) =>
    Promise.all(
      lines
        .flatMap((element) => element.getAnimations())
        .map(({ finished }) => finished.catch(() => {}))
    )
  );
}

async function drop(page) {
  await page.mouse.up();
  await page.locator('[data-block-ghost]').waitFor({ state: 'detached' });
  await page.waitForTimeout(400);
}
const undo = async (page) => {
  await page.keyboard.press('ControlOrMeta+z');
  await page.waitForTimeout(80);
};
const start = 'Before sea +tower +harbor Between wide After';

const scenarios = {
  async 'a picture dropped beside another stands beside it'(open) {
    const { page } = await open(editors(...row));
    await grab(page, 'wide');
    await over(page, named(page, 'tower'), 0.8, 0.5);
    const mark = await box(line(page));
    const [tower, harbor] = [
      await box(named(page, 'tower')),
      await box(named(page, 'harbor')),
    ];
    assert(mark.height > mark.width, 'an upright line');
    assert(
      mark.left > tower.right - 3 && mark.right < harbor.left + 3,
      `between the two: ${mark.left} to ${mark.right}, not ${tower.right} to ${harbor.left}`
    );
    assert((await page.locator(TOOLBAR).count()) === 0, 'no toolbar meanwhile');
    const ghost = await box(page.locator('[data-block-ghost]'));
    assert(ghost.width < 240, `only the picture is held, not ${ghost.width}px`);
    await drop(page);
    await expectOrder(page, 'Before sea +tower +wide +harbor Between After');
    const heights = await page
      .locator('figure img')
      .evaluateAll((all) => all.map((img) => img.clientHeight));
    for (const height of heights) near(height, heights[0], 1, 'equally high');
    await undo(page);
    await expectOrder(page, start);
  },

  async 'along the row, and out of it'(open) {
    const { page } = await open(editors(...row));
    await grab(page, 'sea');
    await over(page, named(page, 'harbor'), 0.8, 0.5);
    await drop(page);
    await expectOrder(page, 'Before tower +harbor +sea Between wide After');
    await undo(page);
    await expectOrder(page, start);
    await grab(page, 'tower');
    await over(page, page.getByText('Between'), 0.3, 0.8);
    const mark = await box(line(page));
    assert(mark.width > mark.height, 'a flat line');
    await drop(page);
    await expectOrder(page, 'Before sea +harbor Between tower wide After');
    // It gets back the width it had before the row.
    await undo(page);
    await expectOrder(page, start);
  },

  async 'text stays out of a row'(open) {
    const { page } = await open(editors(...row));
    await page.getByText('Before').hover();
    const grip = page.getByRole('button', { name: 'Block actions' });
    const at = await box(grip);
    await page.mouse.move(at.left + 10, at.top + 10);
    await page.mouse.down();
    await page.mouse.move(at.left + 14, at.top + 18, { steps: 3 });
    await over(page, named(page, 'tower'), 0.9, 0.8);
    const mark = await box(line(page));
    assert(mark.width > mark.height, 'a flat line');
    await drop(page);
    await expectOrder(page, 'sea +tower +harbor Before Between wide After');
  },

  async 'every picture of a row has its own handle'(open) {
    const { page } = await open(editors(...row));
    for (const name of ['sea', 'tower', 'harbor']) {
      await named(page, name).hover();
      const grip = page.getByRole('button', { name: 'Block actions' });
      await grip.waitFor();
      const [button, img] = [await box(grip), await box(named(page, name))];
      if (name === 'sea') assert(button.right <= img.left + 1, 'in the margin');
      else
        assert(
          button.left > img.left && button.right < img.right,
          `on ${name}`
        );
    }
    await page.getByRole('button', { name: 'Block actions' }).click();
    await page.getByRole('menuitem', { name: /Delete/ }).click();
    await expectOrder(page, 'Before sea +tower Between wide After');
  },

  async 'a click still selects, and Escape gives up'(open) {
    const { page } = await open(editors(...row));
    await named(page, 'wide').click();
    await page.locator(TOOLBAR).waitFor();
    assert((await page.locator('[data-image-ring]').count()) === 1, 'selected');
    await grab(page, 'wide');
    await over(page, named(page, 'sea'), 0.1, 0.5);
    await page.keyboard.press('Escape');
    await page.mouse.up();
    await page.waitForTimeout(200);
    await expectOrder(page, start);
  },

  async 'the toolbar comes back to the dropped picture'(open) {
    const { page } = await open(editors(...row));
    await grab(page, 'sea');
    await over(page, named(page, 'wide'), 0.9, 0.5);
    await drop(page);
    await expectOrder(page, 'Before tower +harbor Between wide +sea After');
    const toolbar = page.locator(TOOLBAR);
    await toolbar.waitFor();
    const [bar, img] = [await box(toolbar), await box(named(page, 'sea'))];
    near(
      bar.left + bar.width / 2,
      Math.min(img.left + img.width / 2, 992 - bar.width / 2),
      3,
      'centred on the picture'
    );
  },

  async 'a dropped picture stays on the screen'(open) {
    const { page } = await open(
      editors(
        paragraph('Before'),
        picture(1600, 900, 'sea'),
        picture(900, 1200, 'tower', beside),
        paragraph('Between'),
        picture(1600, 600, 'wide', { displayWidth: 40 })
      )
    );
    // Alone on its line the tower gets so high that the end is off the screen.
    await grab(page, 'sea');
    await over(page, named(page, 'wide'), 0.9, 0.5);
    await drop(page);
    await expectOrder(page, 'Before tower Between wide +sea');
    const { top, height } = await box(named(page, 'sea'));
    const { height: screen } = page.viewportSize();
    assert(top >= 0 && top + height <= screen + 1, `at ${top} of ${screen}`);
    await page.locator(TOOLBAR).waitFor();
  },
};

await runScenarios(launchBrowser, scenarios);
