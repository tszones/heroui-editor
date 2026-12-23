import { ok } from '../editor-page.mjs';

const layouts = {
  fixed: '编辑器有固定高度',
  page: '整页滚动',
  box: '放在会滚动的容器里',
  header: '整页滚动，网站有固定顶栏',
};

/** Runs in the page: what scrolls, and where the text can be read. */
function readView() {
  const canvas = document
    .querySelector('[data-lexical-editor]')
    .closest('[data-editor-scroll]');
  const box = document.querySelector('[data-box]');
  const isFixed = canvas.scrollHeight > canvas.clientHeight + 1;
  const scroller = isFixed ? canvas : (box ?? document.scrollingElement);
  const rect = (element) => element?.getBoundingClientRect();
  const host = rect(document.querySelector('[data-host-header]'));
  const head = rect(document.querySelector('[data-editor-head]'));
  const foot = rect(document.querySelector('[data-editor-foot]'));
  const bar = rect(document.querySelector('[data-toolbar-bar]'));
  const docked = document.querySelector('[data-toolbar-bar][data-docked]');
  const edge = box ? rect(box) : { top: 0, bottom: innerHeight };
  const top = Math.max(edge.top, host?.bottom ?? 0);
  const bottom = Math.min(
    edge.bottom,
    isFixed ? rect(canvas).bottom : edge.bottom,
    docked ? bar.top : edge.bottom
  );
  return {
    scroll: scroller.scrollTop,
    /** Lower edge of the bar of the host. */
    host: host?.bottom ?? 0,
    /** Below the bar of the host. */
    top,
    /** Below the bars of the editor, too. */
    textTop: Math.max(top, head.bottom),
    textBottom: Math.min(bottom, foot.height ? foot.top : bottom),
    bar: { top: bar.top, bottom: bar.bottom },
    /** On a phone the bar rests on the keyboard, outside any box. */
    barEdge: docked ? innerHeight : edge.bottom,
    edge: { top: edge.top, bottom: edge.bottom },
  };
}

async function openTenthScreen(t, scene) {
  await t.open({ sections: 30, ...scene });
  await t.page.evaluate(() => {
    const canvas = document
      .querySelector('[data-lexical-editor]')
      .closest('[data-editor-scroll]');
    const box = document.querySelector('[data-box]');
    const scroller =
      canvas.scrollHeight > canvas.clientHeight + 1
        ? canvas
        : (box ?? document.scrollingElement);
    scroller.scrollTo({ top: scroller.clientHeight * 9, behavior: 'instant' });
  });
  await t.settle();
}

const view = (t) => t.page.evaluate(readView);

/** Puts the caret in a paragraph that is on the screen. */
async function writeHere(t) {
  const { textTop, textBottom } = await view(t);
  const point = await t.editor.evaluate(
    (root, middle) => {
      const line = [...root.querySelectorAll(':scope > p')].find(
        (item) => item.getBoundingClientRect().top > middle
      );
      const { left, top } = line.getBoundingClientRect();
      return { x: left + 40, y: top + 10 };
    },
    (textTop + textBottom) / 2 - 40
  );
  if (t.touch) await t.page.touchscreen.tap(point.x, point.y);
  else await t.page.mouse.click(point.x, point.y);
  await t.settle();
}

const caret = (t) =>
  t.page.evaluate(() => {
    const range = getSelection().getRangeAt(0);
    const { top, bottom } = range.getBoundingClientRect();
    return { top, bottom };
  });

function shown({ top, bottom }, from, to, what) {
  ok(
    top >= from - 1 && bottom <= to + 1,
    `${what}: ${Math.round(top)}–${Math.round(bottom)} is not within ${Math.round(from)}–${Math.round(to)}`
  );
}

const boxOf = (locator) =>
  locator.evaluate((element) => {
    const { top, bottom } = element.getBoundingClientRect();
    return { top, bottom };
  });

/** The current match, or nothing in a browser without highlights. */
const match = (t) =>
  t.page.evaluate(() => {
    const [range] = globalThis.CSS?.highlights?.get('heroui-current') ?? [];
    if (!range) return null;
    const { top, bottom } = range.getBoundingClientRect();
    return { top, bottom };
  });

const barStays = (layout) => ({
  id: `bar-${layout}`,
  title: `${layouts[layout]}：第十屏还看得见工具条，写字不跳`,
  async run(t) {
    await openTenthScreen(t, { layout });
    const before = await view(t);
    shown(before.bar, before.top, before.edge.bottom, 'toolbar');
    // With a height of its own the editor stays where the page puts it.
    if (layout !== 'fixed')
      ok(before.bar.top - before.top < 2, `gap above: ${before.bar.top}`);
    await writeHere(t);
    const at = (await view(t)).scroll;
    await t.type('hey ');
    const after = await view(t);
    ok(Math.abs(after.scroll - at) < 2, `typing scrolled ${after.scroll - at}`);
    shown(after.bar, after.top, after.barEdge, 'toolbar while writing');
  },
});

const findGoesOn = (layout, panel) => ({
  id: `find-${layout}-${panel ?? 'built-in'}`,
  title: `${layouts[layout]}：${panel ?? '自带的'}查找从眼前往下找`,
  only: (browser) => !browser.touch,
  async run(t) {
    await openTenthScreen(t, { layout, panels: panel ? [panel] : [] });
    await writeHere(t);
    await t.press(t.browser.apple ? 'Meta+f' : 'Control+f');
    const field = t.page.getByRole('textbox', { name: 'Find', exact: true });
    await field.waitFor();
    let { scroll } = await view(t);
    await t.type('needle');
    for (let step = 0; step < 2; step += 1) {
      const now = await view(t);
      // The first match may be under the find field and has to come out.
      const slack = step === 0 ? 80 : 2;
      ok(
        now.scroll >= scroll - slack,
        `went back from ${scroll} to ${now.scroll}`
      );
      scroll = now.scroll;
      shown(await boxOf(field), now.top, now.edge.bottom, 'find field');
      const current = await match(t);
      if (current) shown(current, now.textTop, now.textBottom, 'match');
      await t.press('Enter');
    }
    await t.press('Escape');
    await t.page.waitForTimeout(100);
    ok(
      await t.editor.evaluate((root) => root === document.activeElement),
      'focus returns to the text'
    );
  },
});

const findStaysNear = {
  id: 'find-near',
  title: '匹配只被遮住一点时，只挪一点，不会往回滚半屏',
  only: (browser) => !browser.touch,
  async run(t) {
    await openTenthScreen(t, { layout: 'header' });
    await t.page.getByRole('button', { name: /^Find/ }).first().click();
    await t.settle();
    const { textTop } = await view(t);
    await t.editor.evaluate((root, line) => {
      const paragraph = [...root.querySelectorAll(':scope > p')].find(
        (item) =>
          item.textContent.includes('needle') &&
          item.getBoundingClientRect().top > line
      );
      // Only the lower half of its last line is left.
      scrollBy({
        top: paragraph.getBoundingClientRect().bottom - line - 12,
        behavior: 'instant',
      });
    }, textTop);
    await t.settle();
    const { scroll } = await view(t);
    await t.type('needle');
    await t.page.waitForTimeout(300);
    const now = await view(t);
    ok(Math.abs(now.scroll - scroll) < 60, `moved ${now.scroll - scroll}`);
    const current = await match(t);
    if (current) shown(current, now.textTop, now.textBottom, 'match');
  },
};

const findLeavesReader = {
  id: 'find-reader',
  title: '没点过正文就打开查找再关掉：留在原处，手机不弹键盘',
  async run(t) {
    await openTenthScreen(t, { layout: 'page' });
    const { scroll } = await view(t);
    const find = t.page.getByRole('button', { name: /^Find/ }).first();
    // `click()` scrolls by itself before it presses a button that stays in place.
    const { x, y } = await find.boundingBox();
    if (t.touch) await find.tap();
    else await t.page.mouse.click(x + 8, y + 8);
    await t.page.getByRole('textbox', { name: 'Find' }).waitFor();
    await t.settle();
    await t.press('Escape');
    await t.page.waitForTimeout(400);
    const now = await view(t);
    ok(Math.abs(now.scroll - scroll) < 60, `moved ${now.scroll - scroll}`);
    const writes = await t.editor.evaluate((root) =>
      root.contains(document.activeElement)
    );
    ok(writes !== t.touch, `the text ${writes ? 'has' : 'lost'} the focus`);
  },
};

const outlineJumps = (layout) => ({
  id: `outline-${layout}`,
  title: `${layouts[layout]}：点目录，标题完整露出来`,
  async run(t) {
    await openTenthScreen(t, { layout, panels: ['outline-bar'] });
    const outline = t.page.getByRole('navigation', {
      name: 'Document outline',
    });
    const button = outline.getByRole('button').first();
    if (t.touch) await button.tap();
    else await button.click();
    const item = t.page.getByRole('menuitemradio', {
      name: 'Section 20',
      exact: true,
    });
    await item.waitFor();
    await item.press('Enter');
    await item.waitFor({ state: 'detached' });
    // The jump is corrected once more in the frame after the menu has closed,
    // and a busy machine may not draw one for most of a second.
    await t.page.evaluate(async () => {
      for (let frame = 0; frame < 3; frame += 1)
        await new Promise(requestAnimationFrame);
    });
    const now = await view(t);
    const heading = t.editor.getByRole('heading', {
      name: 'Section 20',
      exact: true,
    });
    const place = await boxOf(heading);
    shown(place, now.textTop, now.textBottom, 'heading');
    ok(place.top < now.textTop + 80, `heading is at ${place.top}`);
    // What a link to a heading does.
    const other = t.editor.getByRole('heading', {
      name: 'Section 15',
      exact: true,
    });
    await other.evaluate((element) =>
      element.scrollIntoView({ behavior: 'instant' })
    );
    await t.page.waitForTimeout(100);
    const then = await view(t);
    shown(await boxOf(other), then.textTop, then.textBottom, 'linked heading');
  },
});

const caretStaysClear = (layout) => ({
  id: `caret-${layout}`,
  title: `${layouts[layout]}：按方向键往上，光标不会钻到工具条下面`,
  only: (browser) => !browser.touch,
  async run(t) {
    await openTenthScreen(t, { layout });
    await writeHere(t);
    const { scroll } = await view(t);
    for (let step = 0; step < 24; step += 1) await t.press('ArrowUp');
    const now = await view(t);
    ok(now.scroll < scroll, 'the text moved');
    shown(await caret(t), now.textTop, now.textBottom, 'caret');
  },
});

/** Run in the page, on the paragraph with the caret. */
function selectWords() {
  const text = getSelection().anchorNode;
  getSelection().setBaseAndExtent(text, 4, text, 20);
}
function caretToEnd() {
  const text = getSelection().anchorNode;
  getSelection().collapse(text, text.data.length);
}

const floatsFit = (layout) => ({
  id: `floats-${layout}`,
  title: `${layouts[layout]}：选字工具条和斜杠菜单不被挡住`,
  only: (browser) => !browser.touch,
  async run(t) {
    await openTenthScreen(t, { layout });
    await writeHere(t);
    // A few words of one line, then an empty line below the paragraph.
    await t.editor.evaluate(selectWords);
    // Before it opens it is there, too, but transparent and without a place.
    const open = t.page.locator('[data-state="open"]');
    await t.toolbar.and(open).waitFor();
    let now = await view(t);
    shown(await boxOf(t.toolbar), now.textTop, innerBottom, 'toolbar');
    await t.editor.evaluate(caretToEnd);
    await t.press('Enter');
    await t.type('/');
    const menu = t.page.getByRole('listbox').first();
    await menu.waitFor();
    now = await view(t);
    shown(await boxOf(menu), now.host, innerBottom, 'slash menu');
    await t.toolbar.waitFor({ state: 'hidden' });
  },
});
const innerBottom = 900;

/** Scrolls until the first match below this line has its top at the line. */
async function scrollUnder(t, selector, shift) {
  const { textTop } = await view(t);
  await t.editor.evaluate(
    (root, { selector, shift, textTop }) => {
      const element = [...root.querySelectorAll(selector)].find(
        (item) => item.getBoundingClientRect().top > textTop
      );
      element.setAttribute('data-target', '');
      const canvas = root.closest('[data-editor-scroll]');
      const scroller =
        canvas.scrollHeight > canvas.clientHeight + 1
          ? canvas
          : (document.querySelector('[data-box]') ?? document.scrollingElement);
      const by = element.getBoundingClientRect().top - textTop + shift;
      scroller.scrollBy({ top: by, behavior: 'instant' });
    },
    { selector, shift, textTop }
  );
  await t.settle();
  return t.editor.locator('[data-target]');
}

const objectsFit = (layout) => ({
  id: `objects-${layout}`,
  title: `${layouts[layout]}：表格和图片的按钮不被挡住`,
  only: (browser) => !browser.touch,
  async run(t) {
    await openTenthScreen(t, { layout });
    const table = await scrollUnder(t, 'table', -40);
    await table.getByText('Fish').hover();
    for (const kind of ['row', 'column']) {
      const grip = t.page.locator(`[data-table-grip="${kind}"]`);
      await grip.waitFor();
      const now = await view(t);
      shown(await boxOf(grip), now.textTop, now.textBottom, `${kind} grip`);
    }
    await table.evaluate((element) => element.removeAttribute('data-target'));
    const image = await scrollUnder(t, 'img', -8);
    await image.click();
    const tools = t.page.locator('[data-editor-image-toolbar]');
    await tools.and(t.page.locator('[data-state="open"]')).waitFor();
    await t.settle();
    const now = await view(t);
    shown(await boxOf(tools), now.host, innerBottom, 'image toolbar');
  },
});

/** Two toolbars do not fit above the keyboard of a phone. */
const dockYields = {
  id: 'dock-yields',
  title: '贴在键盘上的工具条给选字工具条让位，之后回来',
  only: (browser) => browser.touch,
  async run(t) {
    await t.open({ sections: 40, layout: 'page' });
    const select = (all) =>
      t.editor.evaluate((root, whole) => {
        const words = [...root.querySelectorAll('p')].find(
          (line) => line.getBoundingClientRect().top > innerHeight / 3
        );
        root.focus({ preventScroll: true });
        if (whole) getSelection().selectAllChildren(words);
        else getSelection().collapse(words, 0);
      }, all);
    const docked = t.page.locator('[data-toolbar-bar][data-docked]');
    const opacity = (value) =>
      t.page.waitForFunction((wanted) => {
        const bar = document.querySelector('[data-toolbar-bar][data-docked]');
        return bar && getComputedStyle(bar).opacity === wanted;
      }, value);
    await select(false);
    await t.page.evaluate(() => scrollBy(0, 300));
    await docked.waitFor();
    await opacity('1');
    await select(true);
    await opacity('0');
    await select(false);
    await opacity('1');
  },
};

const each = (make, ...rest) =>
  Object.keys(layouts).map((layout) => make(layout, ...rest));

export const pageScroll = {
  id: 'page-scroll',
  title: '整页滚动',
  tests: [
    ...each(barStays),
    ...each(findGoesOn),
    ...['find-bar', 'find-dock', 'find-sidebar'].map((panel) =>
      findGoesOn('header', panel)
    ),
    findStaysNear,
    findLeavesReader,
    ...each(outlineJumps),
    ...each(caretStaysClear),
    ...each(floatsFit),
    ...each(objectsFit),
    dockYields,
  ],
};
