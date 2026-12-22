/** Shapes, the link field and the code menu. Widths: toolbar-overflow.mjs. */
import { assert, checkOverflow, SIZES, trackErrors } from './support.mjs';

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
      shape.radius === '6px' &&
        shape.height === (size.name === 'mobile' ? 44 : 32),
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
    geometry.scrollWidth <= geometry.clientWidth,
    `${size.name}: what does not fit is in the menu, not cut off`
  );
}

async function verifyNarrowToolbar(toolbar, size) {
  const core = toolbar.locator('[data-toolbar-core]');
  const overflow = toolbar.locator('[data-toolbar-overflow]');
  await core.waitFor();
  const fit = await toolbar.evaluate((element) => {
    const box = element.getBoundingClientRect();
    // Seven 44 px buttons need 316 px. The frame here has 298, so Redo is a
    // swipe away; on a phone-wide editor it is on screen.
    const labels = ['Bold', 'Bulleted list', 'Numbered list', 'Undo'];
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
    fit.rows && fit.height > 48 && fit.height <= 104,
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
}

async function verifyLinkEditor(toolbar, root, size) {
  const linkButton = toolbar
    .getByRole('button', {
      name: 'Link',
      exact: true,
    })
    .locator('visible=true');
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
    hasTouch: size.name === 'mobile',
    isMobile: size.name === 'mobile',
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

  await verifyToolbarMarkup(toolbar, root, size);
  await verifyLinkEditor(toolbar, root, size);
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
