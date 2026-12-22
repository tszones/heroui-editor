/**
 * Where an image ends up: its size, the room beside the text, and phones.
 * BASE_URL=http://localhost:5423 node tests/e2e/image-layout-flow.mjs
 */
import {
  assertFits,
  box,
  documentOf,
  image,
  lanes,
  near,
  paragraph,
  runScenarios,
  saved,
  TOOLBAR,
} from './image-support.mjs';
import { assert, launchBrowser } from './support.mjs';

const editors = (...blocks) => ({
  editors: [{ state: documentOf(...blocks) }],
});

const scenarios = {
  async 'very wide, very tall and tiny pictures can be used'(open) {
    const shapes = {
      wide: ['/picture/6000x120-wide.svg', 6000, 120],
      tall: ['/picture/120x4000-tall.svg', 120, 4000],
      icon: ['/picture/16x16-icon.svg', 16, 16],
    };
    for (const [name, [src, width, height]] of Object.entries(shapes)) {
      const { page, picture, figure } = await open(
        editors(image({ src, width, height }), paragraph('After'))
      );
      const shown = await box(picture);
      near(
        shown.width,
        Math.min(width, (await box(figure)).width),
        2.5,
        `${name}: own size`
      );
      await picture.click();
      await page.locator(TOOLBAR).waitFor();
      const bar = await box(page.locator(TOOLBAR));
      assert(bar.top >= 0 && bar.left >= 0, `${name}: toolbar on screen`);
      const grip = await box(page.locator('[data-image-handle=end]'));
      assert(grip.height >= 16, `${name}: handle ${grip.height}px high`);
      await page.locator('[data-image-handle=end]').focus();
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('ArrowRight');
      await page.waitForTimeout(80);
      const [node] = await saved(page);
      if (name !== 'wide')
        assert((await box(picture)).width > shown.width, `${name}: grows`);
      assert(node.displayWidth > 0, `${name}: ${node.displayWidth}`);
      await assertFits(page, name);
    }
  },

  async 'wide and full sizes use the room beside the text'(open) {
    const state = documentOf(
      paragraph('Before'),
      image({ displayWidth: 'wide' }),
      image({ displayWidth: 'full' }, 'Edge to edge'),
      paragraph('After')
    );
    for (const dir of ['ltr', 'rtl']) {
      const { page } = await open({
        dir,
        editors: [{ state, style: { '--editor-column': '600px' } }],
      });
      const [text, wide, full, scroller] = await Promise.all([
        box(page.locator('[data-lexical-editor] > p').first()),
        box(page.locator('figure img').nth(0)),
        box(page.locator('figure img').nth(1)),
        page
          .locator('[data-editor-scroll]')
          .first()
          .evaluate((element) => {
            const { left } = element.getBoundingClientRect();
            return { left, width: element.clientWidth };
          }),
      ]);
      near(wide.width, text.width * 1.25, 3, `${dir}: wide`);
      near(
        wide.left + wide.width / 2,
        text.left + text.width / 2,
        1.5,
        `${dir}: wide stays centred`
      );
      near(full.left, scroller.left, 1.5, `${dir}: full starts at the edge`);
      near(full.width, scroller.width, 1.5, `${dir}: full ends at the edge`);
      await assertFits(page, dir);
      await page.locator('figure img').nth(0).click();
      await page.locator(TOOLBAR).waitFor();
      await page
        .locator(TOOLBAR)
        .getByRole('button', { name: 'Image width: Wide' })
        .waitFor();
    }
    const narrow = await open(
      { editors: [{ state }] },
      { viewport: { width: 390, height: 800 } }
    );
    const [text, wide] = await Promise.all([
      box(narrow.page.locator('[data-lexical-editor] > p').first()),
      box(narrow.picture),
    ]);
    assert(wide.width >= text.width, 'fills a phone');
    await assertFits(narrow.page, 'phone');
  },

  async 'the published page has the same boxes as the editor'(open) {
    const state = documentOf(
      paragraph('Before'),
      image({ displayWidth: 25, align: 'end' }, 'A quarter'),
      image(
        { displayWidth: 60, align: 'center' },
        'More than half of the text'
      ),
      image(
        { src: '/picture/320x200-small.svg', width: 320, height: 200 },
        'Own size'
      ),
      image({ align: 'center' }, ''),
      lanes('columns', [image({ displayWidth: 50 }, 'x')], [paragraph('y')]),
      paragraph('After')
    );
    const style = { width: 640 };
    for (const width of [1000, 390]) {
      const viewport = { width, height: 800 };
      const boxes = async (reader) => {
        const { page } = await open(
          {
            reader,
            editors: [
              { state, readOnly: true, style: width > 640 ? style : {} },
            ],
          },
          { viewport }
        );
        const root = page.locator(
          '[data-lexical-editor], [data-editor-reader]'
        );
        return root.evaluate((element) => {
          const own = element.getBoundingClientRect();
          const { paddingLeft, paddingRight } = getComputedStyle(element);
          const inside =
            own.width -
            Number.parseFloat(paddingLeft) -
            Number.parseFloat(paddingRight);
          return [...element.querySelectorAll('figure img, figcaption')]
            .map((part) => part.getBoundingClientRect())
            .filter((part) => part.width > 0)
            .map((part) => ({
              inside,
              left: part.left - own.left - Number.parseFloat(paddingLeft),
              width: part.width,
            }));
        });
      };
      const [editor, reader] = [await boxes(false), await boxes(true)];
      assert(editor.length === 9, `${editor.length} parts`);
      assert(reader.length === editor.length, `${reader.length} in the reader`);
      for (const [index, part] of editor.entries()) {
        const other = reader[index];
        const share = (value) => (value.width / value.inside).toFixed(1);
        if (width > 640)
          assert(
            share(part) === share(other),
            `part ${index}: ${share(part)} and ${share(other)}`
          );
        assert(
          other.left >= -1 && other.left + other.width <= other.inside + 1,
          `part ${index} fits`
        );
      }
    }
  },

  async 'dark, right-to-left and phone sizes do not overflow'(open) {
    const state = documentOf(
      paragraph('نص'),
      image({ displayWidth: 25 }, 'صورة'),
      image({ displayWidth: 60, align: 'end' }, 'صورة'),
      image({ displayWidth: 'full' }),
      paragraph('نص')
    );
    for (const dir of ['ltr', 'rtl'])
      for (const width of [390, 1000]) {
        const { page, picture } = await open(
          { dir, dark: true, editors: [{ state }] },
          { viewport: { width, height: 800 } }
        );
        await picture.click();
        await page.locator(TOOLBAR).waitFor();
        await page.waitForTimeout(200);
        const bar = await box(page.locator(TOOLBAR));
        assert(
          bar.left >= 0 && bar.right <= width,
          `${dir} ${width}: toolbar ${bar.left} to ${bar.right}`
        );
        await assertFits(page, `${dir} ${width}`);
      }
  },
};

await runScenarios(launchBrowser, scenarios);
