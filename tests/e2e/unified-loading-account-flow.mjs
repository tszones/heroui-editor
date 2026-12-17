import { checkOverflow } from './support.mjs';
import {
  assertNoVisibleCopy,
  assertSpinnerVisible,
  check,
  closeContext,
  newThemePage,
  pixelPng,
  sampleOrder,
  shot,
  sleep,
} from './unified-loading-support.mjs';

export async function verifyPurchasesLoading(browser, base, outputDir) {
  const { context, page, errors } = await newThemePage(
    browser,
    'default',
    'light'
  );
  await page.route('**/api/auth/get-session', async (route) => {
    await sleep(900);
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        user: { id: 'user-1', email: 'reader@example.test', name: 'Reader' },
      }),
    });
  });
  await page.route('**/api/purchases', async (route) => {
    await sleep(1700);
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([sampleOrder]),
    });
  });
  await page.goto(`${base}/purchases`, { waitUntil: 'domcontentloaded' });
  await assertSpinnerVisible(
    page.locator('.site-container'),
    'account loading'
  );
  await assertNoVisibleCopy(page, 'purchases account loading');
  await checkOverflow(page, 'purchases account loading');
  await shot(page, outputDir, '07-purchases-account-loading');
  await page.getByRole('heading', { name: 'Purchases', level: 1 }).waitFor();
  await assertSpinnerVisible(page.locator('main'), 'purchases list loading');
  await assertNoVisibleCopy(page, 'purchases list loading');
  await shot(page, outputDir, '08-purchases-list-loading');
  await closeContext(context, errors, 'purchases loading');
}

export async function verifyDownloadBusy(browser, base, outputDir) {
  const { context, page, errors } = await newThemePage(
    browser,
    'default',
    'light'
  );
  await page.route('**/api/auth/get-session', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        user: { id: 'user-1', email: 'reader@example.test', name: 'Reader' },
      }),
    })
  );
  await page.route('**/api/purchases', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([sampleOrder]),
    })
  );
  await page.route('**/api/purchases/*/ticket', async (route) => {
    await sleep(1500);
    await route
      .fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ticket: 'e2e-ticket' }),
      })
      .catch(() => {});
  });
  await page.goto(`${base}/purchases`, { waitUntil: 'domcontentloaded' });
  const download = page.getByRole('button', {
    name: 'Download archive',
    exact: true,
  });
  await download.waitFor();
  await download.click();
  await assertSpinnerVisible(download, 'download busy');
  check(
    'download busy keeps stable label',
    (await download.innerText()).includes('Download archive')
  );
  check(
    'download busy aria-busy',
    (await download.getAttribute('aria-busy')) === 'true'
  );
  check('download busy disabled', (await download.isDisabled()) === true);
  const status = page.locator('output.sr-only[aria-live="polite"]');
  check(
    'download busy sr-only status',
    (await status.innerText()).includes('Preparing download…'),
    await status.innerText()
  );
  await assertNoVisibleCopy(page, 'download busy');
  await checkOverflow(page, 'download busy');
  await shot(page, outputDir, '09-purchases-download-busy');
  await closeContext(context, errors, 'download busy');
}

export async function verifyImageDialog(browser, base, outputDir) {
  const { context, page, errors } = await newThemePage(
    browser,
    'default',
    'light'
  );
  await page.addInitScript(() => {
    const original = FileReader.prototype.readAsDataURL;
    FileReader.prototype.readAsDataURL = function delayedRead(blob) {
      setTimeout(() => original.call(this, blob), 1200);
    };
  });
  await page.goto(`${base}/docs/blocks`, { waitUntil: 'domcontentloaded' });
  const root = page.locator('[data-example="images"]');
  await root.locator('[contenteditable="true"]').waitFor();
  await root.getByRole('button', { name: 'Insert image', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Insert image' });
  await dialog.waitFor();
  await dialog.locator('input[type="file"]').setInputFiles({
    name: 'pixel.png',
    mimeType: 'image/png',
    buffer: pixelPng,
  });
  const submit = dialog.getByRole('button', { name: 'Insert', exact: true });
  await submit.waitFor();
  await submit.click();
  await assertSpinnerVisible(submit, 'image dialog busy');
  check(
    'image dialog busy keeps stable label',
    (await submit.innerText()).includes('Insert')
  );
  check(
    'image dialog busy aria-busy',
    (await submit.getAttribute('aria-busy')) === 'true'
  );
  check(
    'image dialog busy pending',
    (await submit.getAttribute('data-pending')) === 'true'
  );
  check(
    'image dialog busy disabled',
    (await submit.getAttribute('aria-disabled')) === 'true'
  );
  const uploadStatus = dialog.locator('.sr-only[id]');
  check(
    'image dialog sr-only upload status',
    (await uploadStatus.innerText()).includes('Uploading…')
  );
  await assertNoVisibleCopy(page, 'image dialog busy');
  await checkOverflow(page, 'image dialog busy');
  await shot(page, outputDir, '10-image-dialog-busy');
  await dialog.waitFor({ state: 'detached' });
  await closeContext(context, errors, 'image dialog');
}
