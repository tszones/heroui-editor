import {
  baseUrl,
  LOCALES,
  newPage,
  openSlashAtEnd,
  outputDir,
  SIZES,
} from './native-controls-support.mjs';
import { assert, checkOverflow } from './support.mjs';

async function assertSlashMenuMarkup(menu, locale, size) {
  assert(
    (await menu.getAttribute('data-slot')) === 'list-box' &&
      (await menu.getAttribute('role')) === 'listbox' &&
      (await menu.getAttribute('data-editor-scroll')) !== null,
    `${locale.id}/${size.name}: slash menu is HeroUI ListBox with scroll marker`
  );
  assert(
    (await menu.getAttribute('aria-label')) === locale.slashLabel,
    `${locale.id}/${size.name}: slash menu aria label`
  );
  const options = menu.locator('[role="option"]');
  assert(
    (await options.count()) > 10 &&
      (await options
        .first()
        .evaluate(
          (element) =>
            element.getAttribute('data-slot') === 'list-box-item' &&
            element.getAttribute('aria-selected') === 'true'
        )),
    `${locale.id}/${size.name}: first slash option is active ListBox item`
  );
  return options;
}

async function verifySlashKeyboard(page, editor, menu, locale, size, options) {
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  assert(
    (await options.nth(2).getAttribute('aria-selected')) === 'true',
    `${locale.id}/${size.name}: ArrowDown moves active slash option`
  );
  await page.keyboard.press('ArrowUp');
  assert(
    (await options.nth(1).getAttribute('aria-selected')) === 'true',
    `${locale.id}/${size.name}: ArrowUp moves active slash option`
  );
  await page.keyboard.press('Escape');
  await menu.waitFor({ state: 'detached' });
  assert(
    await editor.evaluate(
      (element) =>
        element === document.activeElement ||
        element.contains(document.activeElement)
    ),
    `${locale.id}/${size.name}: Escape keeps focus in editor`
  );
  await page.keyboard.press('Backspace');
  await page.mouse.move(2, 2);
  await page.keyboard.type('/');
  await menu.waitFor();
  const beforeH2 = await editor.locator('h2').count();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await menu.waitFor({ state: 'detached' });
  assert(
    (await editor.locator('h2').count()) === beforeH2 + 1,
    `${locale.id}/${size.name}: Enter inserts active heading`
  );
}

async function verifySlashPointer(page, editor, menu, locale, size) {
  await page.keyboard.press('Enter');
  await page.mouse.move(2, 2);
  await page.keyboard.type('/');
  await menu.waitFor();
  const beforeH2 = await editor.locator('h2').count();
  const option = menu.locator('[role="option"]').nth(2);
  await option.hover();
  await page.waitForTimeout(80);
  assert(
    (await option.getAttribute('aria-selected')) === 'true',
    `${locale.id}/${size.name}: hover highlights slash option`
  );
  await option.click();
  await menu.waitFor({ state: 'detached' });
  assert(
    (await editor.locator('h2').count()) === beforeH2 + 1,
    `${locale.id}/${size.name}: clicking slash option inserts block`
  );
  await page.screenshot({
    path: `${outputDir}slash-after-insert-${locale.id}-${size.name}.png`,
  });
}

export async function verifySlashInteractions(browser, locale, size, report) {
  const { context, page, errors } = await newPage(browser, size);
  await page.goto(baseUrl + locale.prefix + '/playground', {
    waitUntil: 'networkidle',
  });
  const editor = page
    .locator('.playground-editor [contenteditable="true"]')
    .first();
  await editor.waitFor();
  const menu = await openSlashAtEnd(page, editor);
  const options = await assertSlashMenuMarkup(menu, locale, size);
  await verifySlashKeyboard(page, editor, menu, locale, size, options);
  await verifySlashPointer(page, editor, menu, locale, size);
  assert(
    errors.length === 0,
    `${locale.id}/${size.name}: slash console errors ${errors.join('; ')}`
  );
  report.push({
    flow: 'slash-interactions',
    locale: locale.id,
    size: size.name,
    errors,
  });
  await context.close();
}

export async function verifySlashScroll(browser, report) {
  const size = { name: 'desktop-short', width: 1296, height: 420 };
  const { context, page, errors } = await newPage(browser, size);
  await page.goto(baseUrl + '/docs/slash-menu', {
    waitUntil: 'domcontentloaded',
  });
  const root = page.locator('[data-example="slash-menu"]');
  const editor = root.locator('[contenteditable="true"]');
  await editor.waitFor();
  await editor.scrollIntoViewIfNeeded();
  const menu = await openSlashAtEnd(page, editor);
  for (let index = 0; index < 14; index += 1)
    await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(100);
  const state = await menu.evaluate((element) => {
    const selected = element.querySelector('[aria-selected="true"]');
    if (!(selected instanceof HTMLElement))
      return { scrollTop: 0, overflow: false, visible: false };
    const box = element.getBoundingClientRect();
    const optionBox = selected.getBoundingClientRect();
    return {
      scrollTop: element.scrollTop,
      overflow: element.scrollHeight > element.clientHeight,
      visible:
        optionBox.top >= box.top - 1 && optionBox.bottom <= box.bottom + 1,
    };
  });
  assert(
    state.overflow && state.scrollTop > 0 && state.visible,
    `slash scroll keeps active option visible ${JSON.stringify(state)}`
  );
  assert(
    (await menu
      .locator('[role="option"]')
      .nth(14)
      .getAttribute('aria-selected')) === 'true',
    'slash scroll active option matches keyboard index'
  );
  await page.screenshot({ path: `${outputDir}slash-scroll-active.png` });
  assert(
    errors.length === 0,
    `slash scroll console errors ${errors.join('; ')}`
  );
  report.push({ flow: 'slash-scroll', errors, state });
  await context.close();
}

async function assertSlashThemeStyle(menu, locale, preset, mode, size) {
  const style = await menu.evaluate((element) => {
    const computed = getComputedStyle(element);
    return {
      slot: element.getAttribute('data-slot'),
      role: element.getAttribute('role'),
      radius: computed.borderRadius,
      blur: computed.backdropFilter,
      overflowY: computed.overflowY,
    };
  });
  assert(
    style.slot === 'list-box' &&
      style.role === 'listbox' &&
      style.overflowY === 'auto' &&
      style.radius !== '0px' &&
      style.blur !== 'none',
    `${locale.id}/${preset}/${mode}/${size.name}: slash theme styles ${JSON.stringify(style)}`
  );
}

async function verifySlashThemeCase(
  browser,
  locale,
  preset,
  mode,
  size,
  report
) {
  const { context, page, errors } = await newPage(browser, size, {
    preset,
    mode,
  });
  await page.goto(baseUrl + locale.prefix + '/playground', {
    waitUntil: 'networkidle',
  });
  const editor = page
    .locator('.playground-editor [contenteditable="true"]')
    .first();
  await editor.waitFor();
  const menu = await openSlashAtEnd(page, editor);
  await assertSlashThemeStyle(menu, locale, preset, mode, size);
  await checkOverflow(
    page,
    `slash ${locale.id}/${preset}/${mode}/${size.name}`
  );
  await page.screenshot({
    path: `${outputDir}slash-${locale.id}-${preset}-${mode}-${size.name}.jpg`,
    type: 'jpeg',
    quality: 78,
  });
  assert(
    errors.length === 0,
    `${locale.id}/${preset}/${mode}/${size.name}: slash theme console errors ${errors.join('; ')}`
  );
  report.push({
    flow: 'slash-theme',
    locale: locale.id,
    preset,
    mode,
    size: size.name,
    errors,
  });
  await context.close();
}

export async function verifySlashThemeMatrix(browser, report) {
  for (const locale of LOCALES) {
    for (const preset of ['glass', 'mouve']) {
      for (const mode of ['light', 'dark']) {
        for (const size of SIZES)
          await verifySlashThemeCase(
            browser,
            locale,
            preset,
            mode,
            size,
            report
          );
      }
    }
  }
}
