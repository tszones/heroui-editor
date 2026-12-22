/**
 * Every control of the image toolbar, with a mouse and with the keyboard.
 * BASE_URL=http://localhost:5423 node tests/e2e/image-toolbar-flow.mjs
 */
import {
  box,
  captionText,
  documentOf,
  image,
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
const story = (fields, caption) =>
  editors(paragraph('Before'), image(fields, caption), paragraph('After'));
const imageOf = async (page) =>
  (await saved(page)).find((node) => node.type === 'image');
const tool = (page, name) =>
  page.locator(TOOLBAR).getByRole('button', { name, exact: true });
const field = (page, name) => page.locator(TOOLBAR).getByLabel(name);

/** Waits for the saved image to have this value: menus close first. */
async function assertSaved(page, name, expected, message) {
  let actual;
  for (let i = 0; i < 20; i++) {
    actual = (await imageOf(page))?.[name] ?? null;
    if (actual === expected) return;
    await page.waitForTimeout(50);
  }
  throw new Error(`${message}: ${actual} instead of ${expected}`);
}
const choose = async (page, menu, name) => {
  await tool(page, menu).click();
  await page.getByRole('menuitem', { name, exact: true }).click();
};

const scenarios = {
  async 'alignment and width save, move the picture and undo'(open) {
    const { page, picture, figure } = await open(story({ displayWidth: 50 }));
    await picture.click();
    const area = await box(figure);
    const centre = async () => {
      const { left, width } = await box(picture);
      return left + width / 2 - area.left;
    };
    for (const [name, align, share] of [
      ['Align center', 'center', 0.5],
      ['Align end', 'end', 0.75],
      ['Align start', 'start', 0.25],
    ]) {
      await tool(page, name).click();
      await assertSaved(page, 'align', align, name);
      const at = (await centre()) / area.width;
      assert(Math.abs(at - share) < 0.01, `${name}: centre at ${at}`);
      assert(
        (await tool(page, name).getAttribute('aria-pressed')) === 'true',
        `${name} is pressed`
      );
    }
    await choose(page, 'Image width: 50%', 'Text width');
    await assertSaved(page, 'displayWidth', 100, 'text width');
    await choose(page, 'Image width: Text width', 'Original size');
    await assertSaved(page, 'displayWidth', null, 'original size');
    assert(
      (await page.getByRole('menuitem', { name: 'Wide' }).count()) === 0,
      'no wide size without room'
    );
    await page.keyboard.press('Control+z');
    await assertSaved(page, 'displayWidth', 100, 'undo');
  },

  async 'alt text is written in place'(open) {
    const { page, picture, figure } = await open(story({ altText: '' }));
    await picture.hover();
    await figure.getByRole('button', { name: 'Add alt text' }).click();
    await field(page, 'Alt text').fill('A harbour at dusk');
    await page.keyboard.press('Enter');
    await assertSaved(page, 'altText', 'A harbour at dusk', 'saved');
    await page.waitForTimeout(100);
    assert(
      (await figure.getByRole('button', { name: 'Add alt text' }).count()) ===
        0,
      'the hint is gone'
    );
    await tool(page, 'Alt text').click();
    assert(
      (await field(page, 'Alt text').inputValue()) === 'A harbour at dusk',
      'opens with the text'
    );
    await page.keyboard.press('Escape');
    await tool(page, 'Alt text').waitFor();
    await page.keyboard.press('Control+z');
    await assertSaved(page, 'altText', '', 'undo works right after Escape');
  },

  async 'a link is added, opened, changed and removed'(open) {
    const { page, picture, context } = await open(story());
    await picture.click();
    await tool(page, 'Link').click();
    const input = field(page, 'Link URL');
    for (const bad of ['javascript:alert(1)', 'data:text/html,x']) {
      await input.fill(bad);
      await page.keyboard.press('Enter');
      await page.locator(TOOLBAR).getByRole('alert').waitFor();
      assert((await imageOf(page)).link === undefined, `${bad} is refused`);
    }
    await input.fill('example.com/story');
    await page.keyboard.press('Enter');
    await assertSaved(page, 'link', 'https://example.com/story', 'added');
    await context.route('https://example.com/**', (route) =>
      route.fulfill({ contentType: 'text/html', body: 'story' })
    );
    const [opened] = await Promise.all([
      context.waitForEvent('page'),
      tool(page, 'Open link').click(),
    ]);
    assert(opened.url() === 'https://example.com/story', opened.url());
    assert(
      (await opened.evaluate(() => window.opener)) === null,
      'the new page cannot reach the editor'
    );
    await opened.close();
    await tool(page, 'Link').click();
    await field(page, 'Link URL').fill('/local');
    await page.keyboard.press('Enter');
    await assertSaved(page, 'link', '/local', 'changed');
    await tool(page, 'Link').click();
    await tool(page, 'Remove').click();
    await assertSaved(page, 'link', null, 'removed');
  },

  async 'caption, replace and delete'(open) {
    const { page, picture } = await open(
      story({ displayWidth: 40, align: 'center' })
    );
    await picture.click();
    await tool(page, 'Caption').click();
    await page.keyboard.type('Harbour');
    assert(captionText(await imageOf(page)) === 'Harbour', 'typed at once');
    await picture.click();
    await tool(page, 'Replace').click();
    await field(page, 'Image URL').fill('ftp://x/y.png');
    await page.keyboard.press('Enter');
    await page.locator(TOOLBAR).getByRole('alert').waitFor();
    await field(page, 'Image URL').fill('/picture/500x900-tower.svg');
    await page.keyboard.press('Enter');
    await assertSaved(page, 'src', '/picture/500x900-tower.svg', 'replaced');
    const node = await imageOf(page);
    assert(
      [node.width, node.height, node.displayWidth, node.align].join() ===
        '500,900,40,center',
      'new size, same layout'
    );
    assert(captionText(node) === 'Harbour', 'same caption');
    await tool(page, 'Remove image').click();
    await page.waitForTimeout(100);
    assert(!(await imageOf(page)), 'deleted');
    assert(!(await page.locator(TOOLBAR).count()), 'the toolbar closes');
    // One letter: a pause while typing a word would add an undo step.
    await page.keyboard.type('T');
    assert(
      JSON.stringify(await saved(page)).includes('TAfter'),
      'the caret is in the next line'
    );
    await page.keyboard.press('Control+z');
    await page.keyboard.press('Control+z');
    assert(captionText(await imageOf(page)) === 'Harbour', 'undo');
  },

  async 'download saves the file under its own name'(open) {
    const { page, picture } = await open(story());
    await picture.click();
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      tool(page, 'Download').click(),
    ]);
    assert(
      download.suggestedFilename() === '1600x900-sea.svg',
      download.suggestedFilename()
    );
  },

  async 'the keyboard reaches everything'(open) {
    const { page, picture } = await open(story());
    await picture.click();
    await page.locator(TOOLBAR).waitFor();
    await page.keyboard.press('Alt+F10');
    const focused = () =>
      page.evaluate(() => document.activeElement.getAttribute('aria-label'));
    assert((await focused()) === 'Align start', `first: ${await focused()}`);
    await page.keyboard.press('ArrowRight');
    assert((await focused()) === 'Align center', 'arrow');
    await page.keyboard.press('Enter');
    await assertSaved(page, 'align', 'center', 'Enter');
    await page.keyboard.press('End');
    assert((await focused()) === 'Remove image', 'End');
    await page.keyboard.press('Escape');
    await page.keyboard.type('Note');
    assert(captionText(await imageOf(page)) === 'Note', 'back at the image');
  },

  async 'the toolbar can be replaced or switched off'(open) {
    const off = await open({
      editors: [
        { imageToolbar: false, state: documentOf(image({ altText: '' })) },
      ],
    });
    await off.picture.click();
    await off.page.waitForTimeout(300);
    assert(!(await off.page.locator(TOOLBAR).count()), 'no toolbar');
    assert(
      !(await off.page.getByRole('button', { name: 'Add alt text' }).count()),
      'no hint that leads nowhere'
    );
    await off.page.locator('[data-image-handle=end]').waitFor();
  },

  async 'a toolbar of your own can sit inside the picture'(open) {
    for (const [dir, align, atLeft] of [
      ['ltr', 'start', true],
      ['ltr', 'end', false],
      ['rtl', 'start', false],
    ]) {
      const { page, picture, toolbar } = await open({
        dir,
        editors: [
          {
            own: { placement: 'inside', align },
            state: documentOf(
              image({ displayWidth: 100 }),
              image({ displayWidth: 20 })
            ),
          },
        ],
      });
      await picture.click({ position: { x: 300, y: 200 } });
      await toolbar.waitFor();
      // It grows a little while it fades in.
      await toolbar.evaluate((bar) =>
        Promise.all(bar.getAnimations().map(({ finished }) => finished))
      );
      const [bar, img] = await Promise.all([box(toolbar), box(picture)]);
      const label = `${dir} ${align}`;
      near(bar.top - img.top, 8, 1.5, `${label}: below the top edge`);
      const gap = atLeft ? bar.left - img.left : img.right - bar.right;
      near(gap, 8, 2, `${label}: beside the corner`);
      assert(
        (await toolbar.getAttribute('data-side')) === 'inside',
        'data-side'
      );
      const small = page.locator('figure img').nth(1);
      await small.click();
      await page.locator(`${TOOLBAR}:not([data-side=inside])`).waitFor();
      const [outside, below] = await Promise.all([box(toolbar), box(small)]);
      assert(
        outside.top + outside.height <= below.top ||
          outside.top >= below.top + below.height,
        `${label}: a small picture stays uncovered`
      );
    }
  },

  async 'a phone gets one row of buttons, each big enough for a finger'(open) {
    const { page, picture, toolbar } = await open(
      story({ altText: '', link: 'https://a.example/' }),
      { viewport: { width: 360, height: 800 }, hasTouch: true, isMobile: true }
    );
    const assertFinger = async (scope) => {
      for (const control of await page.locator(scope).all()) {
        const { width, height } = await box(control);
        const name = await control.getAttribute('aria-label');
        assert(width >= 44 && height >= 44, `${name}: ${width} × ${height}`);
      }
    };
    await picture.tap();
    await toolbar.waitFor();
    await page.waitForTimeout(300);
    await assertFinger(`${TOOLBAR} button, figure [role="slider"]`);
    const { left, right } = await box(toolbar);
    assert(left >= 0 && right <= 360, `toolbar from ${left} to ${right}`);
    await tool(page, 'More image tools').tap();
    await page.getByRole('menu').waitFor();
    await page.waitForTimeout(400);
    await assertFinger('[role="menuitem"]');
    await page.getByRole('menuitem', { name: 'Alt text' }).tap();
    await field(page, 'Alt text').waitFor();
    // Closing the menu must leave focus in the field.
    await page.waitForTimeout(400);
    await assertFinger(`${TOOLBAR} :is(button, input)`);
    await page.keyboard.type('A quiet sea');
    await page.keyboard.press('Enter');
    await assertSaved(page, 'altText', 'A quiet sea', 'alt text');
  },
};

await runScenarios(launchBrowser, scenarios);
