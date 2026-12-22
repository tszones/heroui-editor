import { assert, trackErrors } from './support.mjs';

export const FLOATING = '[data-editor-floating-toolbar]';

export async function openPage(browser, baseUrl, path, options = {}) {
  const {
    preset = 'default',
    mode = 'light',
    locale = 'en',
    width = 1296,
    height = 900,
  } = options;
  const context = await browser.newContext({ viewport: { width, height } });
  const page = await context.newPage();
  const errors = trackErrors(page);
  if (locale !== 'en') {
    await page.addInitScript(
      (loc) => localStorage.setItem('heroui-editor-locale', loc),
      locale
    );
  }
  await page.addInitScript(
    ({ preset, mode }) => {
      localStorage.setItem(
        'heroui-editor-theme',
        JSON.stringify({ preset, mode })
      );
    },
    { preset, mode }
  );
  await page.goto(baseUrl + path, { waitUntil: 'domcontentloaded' });
  await page
    .locator('[data-editor-frame] [contenteditable="true"]')
    .first()
    .waitFor({ timeout: 15000 });
  await page.evaluate(() => document.fonts?.ready);
  await page.waitForTimeout(350);
  return { context, page, errors };
}

export async function selectInExample(page, example, text, length) {
  const root = page.locator(`[data-example="${example}"]`);
  await root.locator('[contenteditable="true"]').waitFor({ timeout: 15000 });
  const paragraph = root
    .locator('[contenteditable="true"] p', { hasText: text })
    .first();
  await paragraph.click({ position: { x: 80, y: 10 } });
  await page.keyboard.press('Home');
  await page.keyboard.down('Shift');
  for (let index = 0; index < length; index += 1)
    await page.keyboard.press('ArrowRight');
  await page.keyboard.up('Shift');
  await page.waitForTimeout(220);
}

export async function readGeometry(page) {
  return page.evaluate((selector) => {
    const toolbars = [...document.querySelectorAll(selector)];
    const visible = toolbars.filter((element) => {
      const style = getComputedStyle(element);
      return style.visibility !== 'hidden' && style.display !== 'none';
    });
    const selection = window.getSelection();
    const range = selection?.rangeCount ? selection.getRangeAt(0) : null;
    const box = range?.getBoundingClientRect();
    const selRect = box && {
      top: box.top,
      bottom: box.bottom,
      left: box.left,
      right: box.right,
      width: box.width,
      height: box.height,
    };
    const node = selection?.anchorNode;
    const element =
      node && node.nodeType === Node.ELEMENT_NODE ? node : node?.parentElement;
    const frame = element
      ?.closest('[data-editor-frame]')
      ?.getBoundingClientRect();
    const editorFrame = frame && {
      left: frame.left,
      right: frame.right,
      width: frame.width,
      center: frame.left + frame.width / 2,
    };
    const viewport = { width: window.innerWidth, height: window.innerHeight };
    const toolbar = visible[0];
    if (visible.length !== 1 || !toolbar) {
      return {
        count: visible.length,
        total: toolbars.length,
        selRect,
        editorFrame,
        viewport,
      };
    }
    const rect = toolbar.getBoundingClientRect();
    const buttons = [...toolbar.querySelectorAll('button')].map((button) => {
      const buttonRect = button.getBoundingClientRect();
      return { width: buttonRect.width, height: buttonRect.height };
    });
    return {
      count: visible.length,
      total: toolbars.length,
      selRect,
      toolbarRect: {
        top: rect.top,
        bottom: rect.bottom,
        left: rect.left,
        right: rect.right,
        width: rect.width,
        height: rect.height,
      },
      buttons,
      inBody: toolbar.parentElement === document.body,
      editorFrame,
      viewport,
    };
  }, FLOATING);
}

export function assertPlacement(label, geometry, expectedSide) {
  assert(
    geometry.count === 1,
    `${label}: one visible toolbar (${geometry.count})`
  );
  assert(
    geometry.selRect && geometry.toolbarRect,
    `${label}: selection and toolbar rect`
  );
  const { selRect, toolbarRect, viewport, editorFrame } = geometry;
  const gapAbove = selRect.top - toolbarRect.bottom;
  const gapBelow = toolbarRect.top - selRect.bottom;
  const side = gapAbove >= 0 ? 'above' : gapBelow >= 0 ? 'below' : 'overlap';
  assert(
    !(
      toolbarRect.left > viewport.width * 0.55 &&
      toolbarRect.top > viewport.height * 0.75
    ),
    `${label}: toolbar must not drift to the bottom-right corner ${JSON.stringify(toolbarRect)}`
  );
  if (expectedSide) {
    assert(
      side === expectedSide,
      `${label}: expected ${expectedSide}, got ${side}`
    );
  } else {
    assert(
      Math.min(Math.abs(gapAbove), Math.abs(gapBelow)) <= 16,
      `${label}: toolbar must sit next to the selection ${JSON.stringify({ gapAbove, gapBelow })}`
    );
  }
  assert(
    toolbarRect.top >= 0 &&
      toolbarRect.left >= 0 &&
      toolbarRect.right <= viewport.width + 1 &&
      toolbarRect.bottom <= viewport.height + 1,
    `${label}: toolbar stays inside viewport ${JSON.stringify({ toolbarRect, viewport })}`
  );
  assert(
    geometry.buttons.length >= 7 &&
      geometry.buttons.every((button) => button.width > 0 && button.height > 0),
    `${label}: toolbar buttons are visible (${geometry.buttons.length})`
  );
  assert(geometry.inBody, `${label}: toolbar is portaled to document.body`);
  if (editorFrame) {
    const toolbarCenter = toolbarRect.left + toolbarRect.width / 2;
    assert(
      Math.abs(toolbarCenter - editorFrame.center) <= 2,
      `${label}: toolbar centered on editor frame (${toolbarCenter} vs ${editorFrame.center})`
    );
    assert(
      toolbarRect.left >= editorFrame.left - 1 &&
        toolbarRect.right <= editorFrame.right + 1,
      `${label}: toolbar stays inside editor frame horizontally`
    );
  }
}

export function assertNoConsoleErrors(label, errors) {
  assert(errors.length === 0, `${label} console errors: ${errors.join('; ')}`);
}

export async function assertNoOverflow(page, label) {
  const result = await page.evaluate(() => ({
    doc: document.documentElement.scrollWidth,
    viewport: window.innerWidth,
  }));
  assert(
    result.doc <= result.viewport + 1,
    `${label} horizontal overflow: ${JSON.stringify(result)}`
  );
}

export async function selectNearTop(page, editor) {
  await editor.evaluate((element) => {
    const paragraph = element.querySelector('p').getBoundingClientRect();
    // Just below the page header; text under the header has no toolbar.
    window.scrollBy(0, paragraph.top - 76);
  });
  await page.waitForTimeout(120);
  // Programmatic selection avoids scroll-padding adjustments that keep a
  // focused line comfortably below the viewport top.
  await editor.evaluate((element) => {
    element.focus({ preventScroll: true });
    const text = element.querySelector('p span')?.firstChild;
    if (!text) throw new Error('missing paragraph text');
    const range = document.createRange();
    range.setStart(text, 0);
    range.setEnd(text, 20);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
    document.dispatchEvent(new Event('selectionchange'));
  });
  await page.waitForTimeout(220);
}
