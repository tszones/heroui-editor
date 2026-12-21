import { baseUrl, newPage, outputDir } from './native-controls-support.mjs';
import { assert } from './support.mjs';

async function assertSuggestionListbox(listbox, locale, size) {
  assert(
    (await listbox.getAttribute('data-slot')) === 'list-box' &&
      (await listbox.getAttribute('aria-label')) === locale.suggestionLabel,
    `${locale.id}/${size.name}: suggestion menu uses HeroUI ListBox`
  );
  const options = listbox.locator('[role="option"]');
  assert(
    (await options.count()) === 2 &&
      (await options.first().getAttribute('data-slot')) === 'list-box-item' &&
      (await options.first().getAttribute('id')) ===
        `${await listbox.getAttribute('id')}-option-0` &&
      (await options.first().getAttribute('aria-selected')) === 'true',
    `${locale.id}/${size.name}: suggestion options keep ids and selection`
  );
  return options;
}

async function verifySuggestionKeyboard(
  page,
  editor,
  listbox,
  options,
  locale,
  size
) {
  assert(
    (await editor.getAttribute('aria-activedescendant')) ===
      `${await listbox.getAttribute('id')}-option-0`,
    `${locale.id}/${size.name}: editor active descendant starts at first option`
  );
  await page.keyboard.press('ArrowDown');
  assert(
    (await options.nth(1).getAttribute('aria-selected')) === 'true' &&
      (await editor.getAttribute('aria-activedescendant')) ===
        `${await listbox.getAttribute('id')}-option-1`,
    `${locale.id}/${size.name}: ArrowDown moves suggestion highlight`
  );
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Escape');
  await listbox.waitFor({ state: 'detached' });
}

async function verifySuggestionPointer(page, editor, listbox, locale, size) {
  const last = editor.locator('p').last();
  await last.click();
  await page.keyboard.press('End');
  await page.mouse.move(2, 2);
  await page.keyboard.type(' @L');
  await listbox.waitFor();
  const option = listbox.locator('[role="option"]').first();
  await option.hover();
  await page.waitForTimeout(80);
  assert(
    (await option.getAttribute('aria-selected')) === 'true',
    `${locale.id}/${size.name}: hover highlights suggestion`
  );
  await option.click();
  await listbox.waitFor({ state: 'detached' });
  assert(
    (await editor.innerText()).includes('@Leo'),
    `${locale.id}/${size.name}: clicking suggestion accepts option`
  );
  await page.screenshot({
    path: `${outputDir}suggestion-after-insert-${locale.id}-${size.name}.png`,
  });
}

async function verifyFloatingToolbarLink(page, editor, locale, size) {
  const paragraph = editor.locator('p').first();
  await paragraph.click({ position: { x: 40, y: 8 } });
  await page.keyboard.press('Home');
  await page.keyboard.press('Shift+End');
  await page.waitForTimeout(150);
  const floating = page.locator('[data-editor-floating-toolbar]:visible');
  await floating.waitFor();
  assert(
    (await floating.getAttribute('role')) === 'toolbar' &&
      (await floating.getAttribute('data-slot')) === 'surface',
    `${locale.id}/${size.name}: floating toolbar uses HeroUI Surface`
  );
  await floating
    .getByRole('button', { name: locale.linkLabel, exact: true })
    .click();
  const linkInput = page.locator(
    `input[aria-label="${locale.linkInputLabel}"]`
  );
  await linkInput.waitFor();
  await linkInput.fill('https://example.com');
  await linkInput.press('Enter');
  await page.waitForTimeout(200);
  assert(
    (await editor.locator('a[href="https://example.com"]').count()) > 0,
    `${locale.id}/${size.name}: floating toolbar link editor applies URL`
  );
}

export async function verifySuggestionAndFloatingToolbar(
  browser,
  locale,
  size,
  report
) {
  const { context, page, errors } = await newPage(browser, size);
  await page.goto(baseUrl + locale.prefix + '/docs/editor', {
    waitUntil: 'domcontentloaded',
  });
  const root = page.locator('[data-example="writing-tools"]');
  const editor = root.locator('[contenteditable="true"]');
  await editor.waitFor();
  await editor.scrollIntoViewIfNeeded();
  const last = editor.locator('p').last();
  await last.click();
  await page.keyboard.press('End');
  await page.mouse.move(2, 2);
  await page.keyboard.type(' @');
  const listbox = page.locator('[data-editor-menu-kind="suggestion"]');
  await listbox.waitFor();
  const options = await assertSuggestionListbox(listbox, locale, size);
  await verifySuggestionKeyboard(page, editor, listbox, options, locale, size);
  await last.click();
  await page.keyboard.press('End');
  await page.mouse.move(2, 2);
  await page.keyboard.type(' @');
  await listbox.waitFor();
  await page.keyboard.press('Enter');
  await listbox.waitFor({ state: 'detached' });
  assert(
    (await editor.innerText()).includes('@Mina'),
    `${locale.id}/${size.name}: Enter accepts mention suggestion`
  );
  await verifySuggestionPointer(page, editor, listbox, locale, size);
  await verifyFloatingToolbarLink(page, editor, locale, size);
  assert(
    errors.length === 0,
    `${locale.id}/${size.name}: suggestion console errors ${errors.join('; ')}`
  );
  report.push({
    flow: 'suggestion-floating-toolbar',
    locale: locale.id,
    size: size.name,
    errors,
  });
  await context.close();
}
