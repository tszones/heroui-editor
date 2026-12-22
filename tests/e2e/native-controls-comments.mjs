import { baseUrl, newPage, outputDir } from './native-controls-support.mjs';
import { assert } from './support.mjs';

async function openDeleteDialog(trigger, dialog, locale, size) {
  await trigger.click();
  await dialog.waitFor();
  assert(
    (await dialog.getAttribute('data-slot')) === 'alert-dialog-dialog' &&
      (await dialog.innerText()).includes(locale.comments.question),
    `${locale.id}/${size.name}: delete confirmation uses HeroUI AlertDialog`
  );
  assert(
    await dialog.evaluate((element) =>
      element.contains(document.activeElement)
    ),
    `${locale.id}/${size.name}: comment dialog receives focus`
  );
}

async function verifyDialogDismissals(
  page,
  trigger,
  dialog,
  root,
  locale,
  size
) {
  await dialog
    .getByRole('button', { name: locale.comments.cancel, exact: true })
    .click();
  await dialog.waitFor({ state: 'detached' });
  assert(
    (await root.locator('[data-comment-thread-id]').count()) === 1 &&
      (await trigger.evaluate((element) => element === document.activeElement)),
    `${locale.id}/${size.name}: cancel closes and restores focus`
  );
  await trigger.click();
  await dialog.waitFor();
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'detached' });
  assert(
    (await root.locator('[data-comment-thread-id]').count()) === 1,
    `${locale.id}/${size.name}: Escape keeps comment thread`
  );
  await trigger.click();
  await dialog.waitFor();
  await page.mouse.click(5, 5);
  await dialog.waitFor({ state: 'detached' });
  assert(
    (await root.locator('[data-comment-thread-id]').count()) === 1,
    `${locale.id}/${size.name}: outside click keeps comment thread`
  );
}

async function createCommentThread(page, editor, root, locale, size) {
  const paragraph = editor
    .locator('p', { hasText: 'The draft is ready for review.' })
    .first();
  await paragraph.click({ position: { x: 80, y: 8 } });
  await page.keyboard.press('Home');
  await page.keyboard.down('Shift');
  await page.keyboard.press('End');
  await page.keyboard.up('Shift');
  await page.waitForTimeout(150);
  const floating = page.locator('[data-editor-floating-toolbar]:visible');
  await floating.waitFor();
  await floating
    .getByRole('button', { name: locale.comments.add, exact: true })
    .click();
  const input = page.locator(
    `input[aria-label="${locale.comments.placeholder}"]`
  );
  await input.waitFor();
  await input.fill('Delete this thread');
  await input.press('Enter');
  await page.waitForTimeout(250);
  assert(
    (await root.locator('[data-comment-thread-id]').count()) === 1,
    `${locale.id}/${size.name}: comment thread created`
  );
  return root.locator('[data-comment-thread-id]').first();
}

export async function verifyComments(browser, locale, size, report) {
  const { context, page, errors } = await newPage(browser, size);
  await page.goto(baseUrl + locale.prefix + '/docs/comments', {
    waitUntil: 'domcontentloaded',
  });
  const root = page.locator('[data-example="comments"]');
  const editor = root.locator('[contenteditable="true"]');
  await editor.waitFor();
  await editor.scrollIntoViewIfNeeded();
  const thread = await createCommentThread(page, editor, root, locale, size);
  const trigger = thread.getByRole('button', {
    name: locale.comments.deleteThread,
  });
  const dialog = page.locator('[role="alertdialog"]');
  await openDeleteDialog(trigger, dialog, locale, size);
  await page.waitForTimeout(250);
  await page.screenshot({
    path: `${outputDir}comments-dialog-${locale.id}-${size.name}.jpg`,
    type: 'jpeg',
    quality: 78,
  });
  await verifyDialogDismissals(page, trigger, dialog, root, locale, size);
  await trigger.click();
  await dialog.waitFor();
  await dialog
    .getByRole('button', { name: locale.comments.confirm, exact: true })
    .click();
  await dialog.waitFor({ state: 'detached' });
  await page.waitForTimeout(200);
  assert(
    (await root.locator('[data-comment-thread-id]').count()) === 0 &&
      (await root.locator('[data-heroui-comment-id]').count()) === 0,
    `${locale.id}/${size.name}: confirm removes comment thread and mark`
  );
  assert(
    errors.length === 0,
    `${locale.id}/${size.name}: comments console errors ${errors.join('; ')}`
  );
  report.push({
    flow: 'comments-dialog',
    locale: locale.id,
    size: size.name,
    errors,
  });
  await context.close();
}
