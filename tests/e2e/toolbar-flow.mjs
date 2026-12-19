import { assert, checkOverflow, SIZES, trackErrors } from './support.mjs';

async function focusFirstControl(toolbar) {
  await toolbar
    .locator('button:not([disabled]):visible')
    .first()
    .evaluate((element) => element.focus({ preventScroll: true }));
}

async function activeLabel(toolbar) {
  return toolbar.evaluate((element) => {
    const active = document.activeElement;
    if (!(active instanceof HTMLElement) || !element.contains(active))
      return null;
    return (
      active.getAttribute('aria-label') ?? active.textContent?.trim() ?? ''
    );
  });
}

async function controlIsVisible(toolbar) {
  return toolbar.evaluate((element) => {
    const active = document.activeElement;
    if (!(active instanceof HTMLElement) || !element.contains(active))
      return false;
    const box = element.getBoundingClientRect();
    const target = active.getBoundingClientRect();
    return (
      target.left >= box.left - 2 &&
      target.right <= box.right + 2 &&
      target.top >= box.top - 2 &&
      target.bottom <= box.bottom + 2
    );
  });
}

async function scrollToStart(toolbar) {
  await toolbar.evaluate((element) => {
    element.scrollLeft = 0;
  });
}

async function verifyToolbarMarkup(toolbar, root, size) {
  assert(
    (await root
      .locator(
        'button[aria-label*="Scroll toolbar"], button[title*="Scroll toolbar"]'
      )
      .count()) === 0,
    `${size.name}: toolbar has no scroll arrow buttons`
  );
  const shapes = await toolbar.locator('button').evaluateAll((buttons) =>
    buttons.map((button) => {
      const style = getComputedStyle(button);
      const rect = button.getBoundingClientRect();
      return {
        label:
          button.getAttribute('aria-label') ??
          button.textContent?.trim().replace(/\s+/g, ' ').slice(0, 24),
        radius: style.borderRadius,
        height: Math.round(rect.height),
      };
    })
  );
  for (const shape of shapes) {
    // The phone layout keeps a second copy of the desktop controls in the DOM
    // and hides one of them. Hidden buttons have no box.
    if (shape.height === 0) continue;
    // The table control is owned by a parallel change; every other compact
    // toolbar control uses the same 6px hover/focus shape and 32px height.
    if (shape.label === 'Insert table') continue;
    assert(
      shape.radius === '6px' && shape.height === 32,
      `${size.name}: ${shape.label} compact shape ${shape.radius}/${shape.height}px`
    );
  }
  if (size.name === 'mobile') return verifyNarrowToolbar(toolbar, size);
  assert(
    await toolbar.evaluate((element) => {
      const box = element.getBoundingClientRect();
      return element.scrollHeight <= box.height + 1 && box.height <= 48;
    }),
    `${size.name}: toolbar stays on one row`
  );
  const geometry = await toolbar.evaluate((element) => ({
    scrollWidth: element.scrollWidth,
    clientWidth: element.clientWidth,
  }));
  assert(
    geometry.scrollWidth > geometry.clientWidth,
    `${size.name}: toolbar overflows horizontally at this width`
  );
  return { geometry, scroller: toolbar, firstLabel: 'Text' };
}

async function verifyNarrowToolbar(toolbar, size) {
  const core = toolbar.locator('[data-toolbar-core]');
  const overflow = toolbar.locator('[data-toolbar-overflow]');
  await core.waitFor();
  const fit = await toolbar.evaluate((element) => {
    const box = element.getBoundingClientRect();
    const labels = ['Bold', 'Bulleted list', 'Numbered list', 'Undo', 'Redo'];
    const visible = {};
    for (const label of labels) {
      const button = [...element.querySelectorAll('button')].find(
        (node) =>
          node.getAttribute('aria-label') === label &&
          node.getClientRects().length > 0
      );
      if (!button) {
        visible[label] = false;
        continue;
      }
      const target = button.getBoundingClientRect();
      visible[label] =
        target.left >= box.left - 1 &&
        target.right <= box.right + 1 &&
        target.top >= box.top - 1 &&
        target.bottom <= box.bottom + 1;
    }
    return {
      height: box.height,
      rows: element.scrollHeight <= box.height + 1,
      visible,
    };
  });
  assert(
    fit.rows && fit.height > 48 && fit.height <= 96,
    `${size.name}: narrow toolbar is two rows (${Math.round(fit.height)}px)`
  );
  for (const [label, shown] of Object.entries(fit.visible))
    assert(shown, `${size.name}: ${label} is on the first screen`);
  const geometry = await overflow.evaluate((element) => ({
    scrollWidth: element.scrollWidth,
    clientWidth: element.clientWidth,
  }));
  assert(
    geometry.scrollWidth > geometry.clientWidth,
    `${size.name}: overflow row scrolls with a fade`
  );
  assert(
    await overflow.evaluate(
      (element) => element.getAttribute('data-slot') === 'scroll-shadow'
    ),
    `${size.name}: overflow row uses HeroUI ScrollShadow`
  );
  return { geometry, scroller: overflow, firstLabel: 'Bold' };
}

async function verifyWheel(toolbar, page, box, size, geometry) {
  await scrollToStart(toolbar);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.wheel(0, 160);
  await page.waitForTimeout(100);
  const wheelLeft = await toolbar.evaluate((element) => element.scrollLeft);
  assert(wheelLeft > 0, `${size.name}: vertical wheel scrolls toolbar right`);
  await page.mouse.wheel(80, 0);
  await page.waitForTimeout(100);
  const horizontalLeft = await toolbar.evaluate(
    (element) => element.scrollLeft
  );
  assert(
    horizontalLeft > wheelLeft ||
      horizontalLeft >= geometry.scrollWidth - geometry.clientWidth - 1,
    `${size.name}: horizontal wheel scrolls the toolbar`
  );
}

async function verifyKeyboard(toolbar, page, size, firstLabel, scroller) {
  await scrollToStart(scroller);
  await focusFirstControl(toolbar);
  const visited = new Set([await activeLabel(toolbar)]);
  for (let index = 0; index < 30; index += 1) {
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(10);
    const label = await activeLabel(toolbar);
    assert(label, `${size.name}: ArrowRight keeps focus in toolbar`);
    assert(
      await controlIsVisible(toolbar),
      `${size.name}: focused control ${label} is scrolled into view`
    );
    visited.add(label);
  }
  assert(
    visited.has('Text') && visited.has('Link') && visited.has('Divider'),
    `${size.name}: arrow keys reach text, link and the last control`
  );
  assert(
    (await activeLabel(toolbar)) === 'Divider',
    `${size.name}: ArrowRight stops on the last control`
  );
  for (let index = 0; index < 30; index += 1) {
    await page.keyboard.press('ArrowLeft');
    await page.waitForTimeout(5);
    assert(
      await controlIsVisible(toolbar),
      `${size.name}: ArrowLeft keeps the focused control visible`
    );
  }
  assert(
    (await activeLabel(toolbar)) === firstLabel,
    `${size.name}: ArrowLeft returns to the first control`
  );
  assert(
    (await scroller.evaluate((element) => element.scrollLeft)) === 0,
    `${size.name}: returning left scrolls the toolbar back to the start`
  );
  await page.keyboard.press('Tab');
  await page.waitForTimeout(20);
  const tabbed = await activeLabel(toolbar);
  assert(
    tabbed && tabbed !== 'Text' && (await controlIsVisible(toolbar)),
    `${size.name}: Tab moves to the next visible toolbar control`
  );
}

async function verifyPointerStability(
  toolbar,
  page,
  box,
  size,
  firstLabel,
  scroller
) {
  await scrollToStart(scroller);
  await focusFirstControl(toolbar);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.wheel(0, 2000);
  await page.waitForTimeout(120);
  const scrolled = await scroller.evaluate((element) => element.scrollLeft);
  assert(scrolled > 0, `${size.name}: wheel reaches the overflowed controls`);
  await page.mouse.move(box.x + box.width - 16, box.y + box.height / 2);
  await page.mouse.move(box.x + box.width - 24, box.y + box.height / 2);
  await page.waitForTimeout(150);
  assert(
    (await scroller.evaluate((element) => element.scrollLeft)) === scrolled,
    `${size.name}: pointer re-entry does not jump the toolbar scroll`
  );
  assert(
    (await activeLabel(toolbar)) === firstLabel,
    `${size.name}: pointer re-entry does not restore old toolbar focus`
  );
  return scrolled;
}

async function verifyLinkEditor(toolbar, root, size, scrolled) {
  const linkButton = toolbar.getByRole('button', {
    name: 'Link',
    exact: true,
  });
  await linkButton.click();
  const linkInput = root.locator('input[aria-label="Link URL"]');
  await linkInput.waitFor();
  assert(await linkInput.isVisible(), `${size.name}: Link editor opens`);
  assert(
    await linkInput.evaluate(
      (node) =>
        node.getAttribute('data-slot') === 'input' &&
        node.closest('[data-slot="textfield"]') !== null
    ),
    `${size.name}: Link editor uses HeroUI TextField/Input`
  );
  assert(
    (await toolbar.evaluate((element) => element.scrollLeft)) === scrolled,
    `${size.name}: opening Link does not jump the toolbar scroll`
  );
  await linkInput.press('Escape');
  await linkInput.waitFor({ state: 'detached' });
}

async function verifyCodeMenu(page, size) {
  const codeRoot = page.locator('[data-example="code-block"]');
  await codeRoot.locator('[contenteditable="true"]').click();
  const languageButton = codeRoot.locator(
    '[role="toolbar"] button[aria-label^="Code language:"]:visible'
  );
  await languageButton.waitFor();
  assert(
    (await languageButton.getAttribute('aria-label')) ===
      'Code language: TypeScript',
    `${size.name}: code block toolbar shows the language menu`
  );
  await languageButton.click();
  await page.getByRole('menuitem', { name: 'Plain text' }).click();
  await page.waitForTimeout(100);
  assert(
    (await languageButton.getAttribute('aria-label')) ===
      'Code language: Plain text',
    `${size.name}: code language menu updates the language`
  );
}

async function verifyToolbarAtSize(browser, baseUrl, size) {
  const context = await browser.newContext({
    viewport: { width: size.width, height: size.height },
  });
  const page = await context.newPage();
  const errors = trackErrors(page);
  await page.goto(baseUrl + '/docs/toolbar', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(500);

  const root = page.locator('[data-example="inline-formats"]');
  const toolbar = root.locator('[role="toolbar"][aria-label="Formatting"]');
  await toolbar.waitFor();
  await toolbar.scrollIntoViewIfNeeded();
  await page.waitForTimeout(100);

  const layout = await verifyToolbarMarkup(toolbar, root, size);
  const box = await layout.scroller.boundingBox();
  await verifyWheel(layout.scroller, page, box, size, layout.geometry);
  await verifyKeyboard(toolbar, page, size, layout.firstLabel, layout.scroller);
  const scrolled = await verifyPointerStability(
    toolbar,
    page,
    box,
    size,
    layout.firstLabel,
    layout.scroller
  );
  await verifyLinkEditor(layout.scroller, root, size, scrolled);
  await verifyCodeMenu(page, size);
  await checkOverflow(page, `${size.name} docs toolbar`);

  assert(
    errors.length === 0,
    `${size.name} console errors: ${errors.join('; ')}`
  );
  await context.close();
}

export async function verifyToolbarFlow(browser, baseUrl) {
  for (const size of SIZES) await verifyToolbarAtSize(browser, baseUrl, size);
}
