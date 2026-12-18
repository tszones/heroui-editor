import {
  assert,
  openCommentComposer,
  selectParagraph,
  trackErrors,
} from './support.mjs';

async function verifyEscapeAndCreate(page, root) {
  await selectParagraph(page, root, 'The draft is ready for review.');
  const floating = page.locator(
    '[role="toolbar"][aria-label="Selection formatting"]'
  );
  await floating.waitFor();
  const floatingShape = await floating.evaluate((element) => ({
    slot: element.getAttribute('data-slot'),
    buttons: [...element.querySelectorAll('button')].map((button) => ({
      slot: button.getAttribute('data-slot'),
      radius: getComputedStyle(button).borderRadius,
      height: Math.round(button.getBoundingClientRect().height),
    })),
  }));
  assert(
    floatingShape.slot === 'surface' &&
      floatingShape.buttons.length >= 7 &&
      floatingShape.buttons.every(
        (button) =>
          (button.slot === 'toggle-button' || button.slot === 'button') &&
          button.radius === '6px' &&
          button.height === 32
      ),
    'floating toolbar uses HeroUI Surface and compact controls'
  );
  let input = await openCommentComposer(page, root);
  assert(
    await input.evaluate(
      (node) =>
        node.getAttribute('data-slot') === 'input' &&
        node.closest('[data-slot="textfield"]') !== null
    ),
    'comment composer uses HeroUI TextField/Input'
  );
  await input.press('Escape');
  await page.waitForTimeout(100);
  assert(
    (await page.locator('input[aria-label="Write a comment"]').count()) === 0,
    'Escape closes the comment composer'
  );
  input = await openCommentComposer(page, root);
  await input.fill('Please tighten this opening.');
  await input.press('Enter');
  await page.waitForTimeout(250);
  assert(
    (await root.locator('[data-comment-thread-id]').count()) === 1,
    'comment thread created'
  );
  assert(
    (await root
      .locator('[data-comment-thread-id] button:not([data-slot="button"])')
      .count()) === 0,
    'comment thread controls use HeroUI Button'
  );
  assert(
    (await root.locator('[data-heroui-comment-id]').count()) === 1,
    'comment mark created'
  );
}

async function verifyCollapseReplyJump(page, root, panel) {
  await panel.getByRole('button', { name: 'Collapse comments' }).click();
  await page.waitForTimeout(100);
  assert(
    !(await root.locator('[data-comment-thread-id]').first().isVisible()),
    'panel collapses'
  );
  await panel.getByRole('button', { name: 'Expand comments' }).click();
  await page.waitForTimeout(100);
  assert(
    await root.locator('[data-comment-thread-id]').first().isVisible(),
    'panel expands'
  );
  const reply = root.locator('input[aria-label="Reply"]');
  await reply.fill('Looks good now.');
  await reply.press('Enter');
  await page.waitForTimeout(200);
  assert(
    (await panel.innerText()).includes('Looks good now.'),
    'reply submits with Enter'
  );
  const thread = root.locator('[data-comment-thread-id]').first();
  await thread.getByRole('button', { name: /Go to comment on/ }).click();
  await page.waitForTimeout(150);
  assert(
    (await root
      .locator('[data-heroui-comment-id][data-active="true"]')
      .count()) === 1,
    'jump activates highlight'
  );
}

async function verifyDeleteConfirm(page, root) {
  const thread = root.locator('[data-comment-thread-id]').first();
  const trigger = thread.getByRole('button', { name: 'Delete thread' });
  const dialog = page.locator('[role="alertdialog"]');
  await trigger.click();
  await dialog.waitFor();
  assert(await dialog.isVisible(), 'delete asks for confirmation');
  assert(
    await dialog.evaluate(
      (element) =>
        element.getAttribute('data-slot') === 'alert-dialog-dialog' &&
        Boolean(element.closest('[data-slot="alert-dialog-backdrop"]'))
    ),
    'delete confirmation uses HeroUI AlertDialog'
  );
  assert(
    await dialog.evaluate((element) =>
      element.contains(document.activeElement)
    ),
    'delete confirmation moves focus inside the dialog'
  );
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await dialog.waitFor({ state: 'detached' });
  await page.waitForTimeout(150);
  assert(
    (await root.locator('[data-comment-thread-id]').count()) === 1,
    'cancel keeps thread'
  );
  assert(
    await trigger.evaluate((element) => element === document.activeElement),
    'cancel restores focus to delete thread trigger'
  );
  await trigger.click();
  await dialog.waitFor();
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'detached' });
  assert(
    (await root.locator('[data-comment-thread-id]').count()) === 1,
    'Escape keeps thread'
  );
  await trigger.click();
  await dialog.waitFor();
  await page.mouse.click(5, 5);
  await dialog.waitFor({ state: 'detached' });
  assert(
    (await root.locator('[data-comment-thread-id]').count()) === 1,
    'clicking outside keeps thread'
  );
  await confirmDeleteThread(page, root, trigger, dialog);
}

async function confirmDeleteThread(page, root, trigger, dialog) {
  await trigger.click();
  await dialog.waitFor();
  await dialog.getByRole('button', { name: 'Delete', exact: true }).click();
  await dialog.waitFor({ state: 'detached' });
  await page.waitForTimeout(200);
  assert(
    (await root.locator('[data-comment-thread-id]').count()) === 0,
    'confirm removes thread'
  );
  assert(
    (await root.locator('[data-heroui-comment-id]').count()) === 0,
    'confirm removes marks'
  );
}

async function verifyReloadPersistence(page, root) {
  await selectParagraph(page, root, 'The draft is ready for review.');
  const input = await openCommentComposer(page, root);
  await input.fill('Persist me across reload.');
  await input.press('Enter');
  await page.waitForTimeout(250);
  assert(
    (await page.evaluate(() =>
      localStorage.getItem('heroui-editor-comments-example')
    )) !== null,
    'state saved locally'
  );
  await page.reload({ waitUntil: 'domcontentloaded' });
  await root.locator('[contenteditable="true"]').waitFor();
  await page.waitForTimeout(350);
  assert(
    (await root.locator('[data-comment-thread-id]').count()) === 1,
    'thread restores after reload'
  );
  assert(
    (await root.locator('[data-heroui-comment-id]').count()) === 1,
    'mark restores after reload'
  );
  assert(
    (await root.locator('aside').innerText()).includes(
      'Persist me across reload.'
    ),
    'content restores after reload'
  );
}

export async function verifyCommentsFlow(browser, baseUrl) {
  const context = await browser.newContext({
    viewport: { width: 1296, height: 900 },
  });
  const page = await context.newPage();
  const errors = trackErrors(page);
  await page.goto(baseUrl + '/docs/comments', {
    waitUntil: 'domcontentloaded',
  });
  const root = page.locator('[data-example="comments"]');
  await root.locator('[contenteditable="true"]').waitFor();
  await verifyEscapeAndCreate(page, root);
  const panel = root.locator('aside[aria-label="Comments"]');
  const panelText = await panel.innerText();
  assert(
    panelText.includes('Please tighten this opening.'),
    'thread shows content'
  );
  assert(
    panelText.includes('The draft is ready for review.'),
    'thread shows quote'
  );
  await verifyCollapseReplyJump(page, root, panel);
  await verifyDeleteConfirm(page, root);
  await verifyReloadPersistence(page, root);
  assert(errors.length === 0, 'comments console errors: ' + errors.join('; '));
  await context.close();
}
