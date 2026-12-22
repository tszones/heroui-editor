import { assert } from './support.mjs';

const pixelPng = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9ZQmcAAAAASUVORK5CYII=',
  'base64'
);

async function verifyLoadingReload(browser, baseUrl) {
  const context = await browser.newContext({
    viewport: { width: 1296, height: 900 },
  });
  const page = await context.newPage();
  await page.route('**/assets/content-*.js', (route) => route.abort());
  await page.goto(`${baseUrl}/docs/introduction`, {
    waitUntil: 'domcontentloaded',
  });
  await page.getByRole('alert').waitFor();
  const reload = page.getByRole('button', { name: 'Reload page', exact: true });
  await reload.waitFor();
  assert(
    (await reload.getAttribute('data-slot')) === 'button',
    'document reload action uses HeroUI Button'
  );
  await page.unroute('**/assets/content-*.js');
  await reload.click();
  await page.locator('.docs-prose h2[id]').first().waitFor();
  assert((await page.getByRole('alert').count()) === 0, 'reload recovers');
  await context.close();
}

async function verifyFindReplaceFields(browser, baseUrl) {
  const context = await browser.newContext({
    viewport: { width: 1296, height: 900 },
  });
  const page = await context.newPage();
  await page.goto(`${baseUrl}/docs/toolbar`, { waitUntil: 'domcontentloaded' });
  const toolbar = page
    .locator('[role="toolbar"][aria-label="Formatting"]')
    .first();
  await toolbar.waitFor();
  await toolbar
    .getByRole('button', { name: 'Find and replace', exact: true })
    .click();
  const search = page.locator('search[aria-label="Find in document"]').first();
  await search.waitFor();
  const findInput = search.getByRole('textbox', { name: 'Find' });
  await findInput.waitFor();
  assert(
    await findInput.evaluate(
      (node) =>
        node.getAttribute('data-slot') === 'input' &&
        node.closest('[data-slot="textfield"]') !== null
    ),
    'find input uses HeroUI TextField/Input'
  );
  await findInput.fill('Bold');
  await search
    .getByRole('button', { name: 'Toggle replace', exact: true })
    .click();
  const replaceInput = search.locator('input[aria-label="Replace with"]');
  await replaceInput.waitFor();
  assert(
    await replaceInput.evaluate(
      (node) =>
        node.getAttribute('data-slot') === 'input' &&
        node.closest('[data-slot="textfield"]') !== null
    ),
    'replace input uses HeroUI TextField/Input'
  );
  await replaceInput.fill('Strong');
  await replaceInput.press('Enter');
  await page.keyboard.press('Escape');
  await search.waitFor({ state: 'detached' });
  await context.close();
}

async function openImageDialog(page, root) {
  await root.getByRole('button', { name: 'Insert image', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Insert image' });
  await dialog.waitFor();
  return dialog;
}

async function chooseWithKey(page, dialog, key) {
  const choose = dialog.getByRole('button', {
    name: 'Or choose a file',
    exact: true,
  });
  await choose.waitFor();
  assert(
    (await choose.getAttribute('data-slot')) === 'button',
    'image file trigger uses HeroUI Button'
  );
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    (async () => {
      await choose.focus();
      await page.keyboard.press(key);
    })(),
  ]);
  return chooser;
}

async function assertHiddenFileInput(dialog) {
  const fileInput = dialog.locator('input[type="file"]');
  assert((await fileInput.count()) === 1, 'one native file input');
  assert(
    await fileInput.evaluate(
      (node) =>
        node.getAttribute('aria-hidden') === 'true' &&
        node.getAttribute('tabindex') === '-1' &&
        node.getAttribute('accept') === 'image/*'
    ),
    'file input stays hidden and image-only'
  );
}

async function verifyImagePicker(browser, baseUrl) {
  const context = await browser.newContext({
    viewport: { width: 1296, height: 900 },
  });
  const page = await context.newPage();
  await page.goto(`${baseUrl}/docs/blocks`, { waitUntil: 'domcontentloaded' });
  const root = page.locator('[data-example="images"]');
  await root.locator('[contenteditable="true"]').waitFor();

  let dialog = await openImageDialog(page, root);
  await assertHiddenFileInput(dialog);
  let chooser = await chooseWithKey(page, dialog, 'Enter');
  await chooser.setFiles({
    name: 'too-big.png',
    mimeType: 'image/png',
    buffer: Buffer.alloc(2 * 1024 * 1024 + 1),
  });
  await dialog.getByText('too-big.png').waitFor();
  await dialog.getByRole('button', { name: 'Insert', exact: true }).click();
  await dialog.waitFor({ state: 'detached' });
  const uploadError = root.locator('figure').getByRole('alert');
  await uploadError.waitFor();
  assert(
    (await uploadError.innerText()).includes('Upload failed'),
    'oversized image reports the upload failure'
  );
  await uploadError.getByRole('button', { name: 'Remove image' }).click();
  await uploadError.waitFor({ state: 'detached' });

  dialog = await openImageDialog(page, root);
  chooser = await chooseWithKey(page, dialog, 'Space');
  await chooser.setFiles({
    name: 'pixel.png',
    mimeType: 'image/png',
    buffer: pixelPng,
  });
  await dialog.getByText('pixel.png').waitFor();
  await dialog.getByRole('button', { name: 'Insert', exact: true }).click();
  await dialog.waitFor({ state: 'detached' });
  const inserted = root
    .locator('[contenteditable="true"] figure img[src^="data:image/"]')
    .first();
  await inserted.waitFor();
  assert(
    (await inserted.getAttribute('src'))?.startsWith('data:image/png;base64,'),
    'small image upload inserts a data URL image'
  );

  dialog = await openImageDialog(page, root);
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  await dialog.waitFor({ state: 'detached' });
  await context.close();
}

async function verifyInlineNodeTriggers(browser, baseUrl) {
  const context = await browser.newContext({
    viewport: { width: 1296, height: 900 },
  });
  const page = await context.newPage();
  await page.goto(`${baseUrl}/docs/blocks`, { waitUntil: 'domcontentloaded' });
  const annotations = page.locator('[data-example="annotations"]');
  await annotations.locator('[contenteditable="true"]').waitFor();
  const rubyButton = annotations
    .locator('ruby')
    .first()
    .locator('xpath=ancestor::button[@data-slot="button"]');
  await rubyButton.waitFor();
  const rubyShape = await rubyButton.evaluate((button) => {
    const style = getComputedStyle(button);
    return { radius: style.borderRadius, display: style.display };
  });
  assert(
    rubyShape.radius === '6px' && rubyShape.display === 'inline-block',
    `ruby trigger keeps compact inline Button (${JSON.stringify(rubyShape)})`
  );
  await rubyButton.click();
  const rubyDialog = page.getByRole('dialog', { name: 'Ruby annotation' });
  await rubyDialog.waitFor();
  await rubyDialog
    .getByRole('button', { name: 'Remove reading', exact: true })
    .click();
  await rubyDialog.waitFor({ state: 'detached' });
  assert(
    (await annotations.locator('ruby').count()) === 0 &&
      (
        await annotations.locator('[contenteditable="true"]').innerText()
      ).includes('東京'),
    'ruby edit entry removes the reading and keeps base text'
  );

  const equations = page.locator('[data-example="equations"]');
  await equations.locator('[contenteditable="true"]').waitFor();
  const equationButtons = equations.locator('button[aria-label^="Equation:"]');
  assert((await equationButtons.count()) === 2, 'inline and block equations');
  const equationShapes = await equationButtons.evaluateAll((buttons) =>
    buttons.map((button) => {
      const style = getComputedStyle(button);
      return {
        slot: button.getAttribute('data-slot'),
        radius: style.borderRadius,
        display: style.display,
      };
    })
  );
  assert(
    equationShapes.every(
      (shape) => shape.slot === 'button' && shape.radius === '6px'
    ) &&
      equationShapes[0]?.display === 'inline-block' &&
      equationShapes[1]?.display === 'block',
    `equation triggers use HeroUI Button (${JSON.stringify(equationShapes)})`
  );
  await equationButtons.first().click();
  await page.getByRole('dialog', { name: 'Equation' }).waitFor();
  await page.keyboard.press('Escape');
  await page
    .getByRole('dialog', { name: 'Equation' })
    .waitFor({ state: 'detached' });
  await context.close();
}

export async function verifyResidualControlsFlow(browser, baseUrl) {
  await verifyLoadingReload(browser, baseUrl);
  await verifyFindReplaceFields(browser, baseUrl);
  await verifyImagePicker(browser, baseUrl);
  await verifyInlineNodeTriggers(browser, baseUrl);
}
