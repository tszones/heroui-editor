import { join } from 'node:path';
import {
  applyStoredTheme,
  assert,
  checkOverflow,
  MODES,
  PRESETS,
  SIZES,
  trackErrors,
} from './support.mjs';

function pageMenu(page) {
  return page.getByRole('menu', { name: 'Page actions' });
}

function pageTrigger(page) {
  return page.locator('.docs-page-actions .docs-page-trigger');
}

async function checkMenuContent(page, menu, baseUrl) {
  for (const text of [
    'Copy page',
    'View as Markdown',
    'Open in ChatGPT',
    'Open in Claude',
  ]) {
    assert(
      (await menu.innerText()).includes(text),
      'page actions menu shows ' + text
    );
  }
  for (const text of [
    'Copy as Markdown for LLMs',
    'Open the raw Markdown page',
    'Ask questions about this page',
  ]) {
    assert(
      !(await menu.innerText()).includes(text),
      'page actions menu omits repeated explanation ' + text
    );
  }
  const menuText = await menu.innerText();
  assert(
    !/Cursor|VS Code/i.test(menuText),
    'page actions menu omits unavailable Cursor and VS Code links'
  );

  const markdownLink = menu.locator('a[href="/docs/introduction.md"]');
  assert((await markdownLink.count()) === 1, 'View as Markdown links to .md');
  assert(
    (await markdownLink.getAttribute('target')) === '_blank',
    'View as Markdown opens in a new tab'
  );

  for (const [label, origin, pathname] of [
    ['ChatGPT', 'https://chatgpt.com', '/'],
    ['Claude', 'https://claude.ai', '/new'],
  ]) {
    const link = menu.locator(`a[href^="${origin}${pathname}?q="]`);
    assert(
      (await link.count()) === 1,
      label + ' deep link has the expected origin and path'
    );
    const href = await link.getAttribute('href');
    assert(href && !href.includes(' '), label + ' URL is encoded');
    const url = new URL(href);
    const prompt = url.searchParams.get('q') ?? '';
    assert(
      prompt.includes('https://heroui-editor.tszones.com/docs/introduction'),
      label + ' prompt includes the public page URL'
    );
    assert(
      prompt.includes('Introduction'),
      label + ' prompt includes the page title'
    );
    assert(
      (await link.getAttribute('target')) === '_blank',
      label + ' opens in a new tab'
    );
  }

  const markdownResponse = await page.request.get(
    baseUrl + '/docs/introduction.md'
  );
  assert(markdownResponse.ok(), 'static Markdown route responds with 200');
  assert(
    (markdownResponse.headers()['content-type'] ?? '').includes(
      'text/markdown'
    ),
    'static Markdown route has text/markdown content type'
  );
}

async function verifyKeyboardAndFocus(page, trigger, menu) {
  await trigger.focus();
  await page.keyboard.press('Enter');
  await menu.waitFor();
  assert(
    (await trigger.getAttribute('aria-expanded')) === 'true',
    'trigger reports expanded state'
  );
  const focusBefore = await page.evaluate(() =>
    document.activeElement?.getAttribute('data-slot')
  );
  await page.keyboard.press('ArrowDown');
  const focusAfter = await page.evaluate(() => ({
    slot: document.activeElement?.getAttribute('data-slot'),
    text: document.activeElement?.textContent ?? '',
  }));
  assert(
    focusAfter.slot === 'menu-item' || focusBefore === 'menu-item',
    'arrow keys move focus inside the menu'
  );
  assert(focusAfter.text.length > 0, 'keyboard focus lands on a menu row');
  await page.keyboard.press('Escape');
  await menu.waitFor({ state: 'hidden' });
  await page.waitForTimeout(180);
  assert(
    await trigger.evaluate((element) => element === document.activeElement),
    'Escape closes the menu and restores focus to the trigger'
  );
}

async function verifyCopyFeedback(page, trigger, menu, baseUrl) {
  await page.route(
    '**/docs/introduction.md',
    (route) =>
      route.fulfill({
        status: 200,
        contentType: 'text/html',
        body: '<!doctype html><title>Fallback</title>',
      }),
    { times: 1 }
  );
  await trigger.click();
  await menu.getByRole('menuitem', { name: /Copy page/ }).click();
  await page.waitForTimeout(220);
  assert(
    (await trigger.innerText()).includes('Copy failed'),
    'failed fetch shows Copy failed feedback'
  );

  await trigger.click();
  await menu.getByRole('menuitem', { name: /Copy page/ }).click();
  await page.waitForTimeout(260);
  assert(
    (await trigger.innerText()).includes('Copied'),
    'successful copy shows Copied feedback'
  );
  const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  const expected = await (
    await page.request.get(baseUrl + '/docs/introduction.md')
  ).text();
  assert(
    clipboard === expected && clipboard.startsWith('# Introduction'),
    'Copy page writes the complete static Markdown to the clipboard'
  );
  assert(
    (await trigger.getAttribute('aria-label')) === 'Copied to clipboard',
    'trigger exposes copied feedback to assistive technology'
  );
}

export async function verifyDocsCopyFlow(browser, baseUrl) {
  const context = await browser.newContext({
    viewport: { width: 1296, height: 900 },
    permissions: ['clipboard-read', 'clipboard-write'],
  });
  const page = await context.newPage();
  const errors = trackErrors(page);
  await page.goto(baseUrl + '/docs/introduction', {
    waitUntil: 'domcontentloaded',
  });
  const trigger = pageTrigger(page);
  await trigger.waitFor();

  assert(
    (await trigger.getAttribute('aria-haspopup')) === 'true',
    'Copy page trigger exposes menu semantics'
  );
  assert(
    (await page.locator('.docs-page-actions > a').count()) === 0,
    'page header has no separate Markdown link outside the menu'
  );

  const closedTitle = await page.locator('h1').boundingBox();
  const closedActions = await page.locator('.docs-page-actions').boundingBox();
  assert(
    closedTitle &&
      closedActions &&
      (closedActions.x >= closedTitle.x + closedTitle.width ||
        closedActions.y >= closedTitle.y + closedTitle.height),
    'page actions do not overlap the page title'
  );

  await trigger.click();
  const menu = pageMenu(page);
  await menu.waitFor();
  await checkMenuContent(page, menu, baseUrl);
  await page.keyboard.press('Escape');
  await menu.waitFor({ state: 'hidden' });
  await page.waitForTimeout(180);

  await verifyKeyboardAndFocus(page, trigger, menu);
  await verifyCopyFeedback(page, trigger, menu, baseUrl);

  assert(errors.length === 0, 'docs copy console errors: ' + errors.join('; '));
  await context.close();
}

export async function captureDocsCopyShots(browser, baseUrl, outputDir) {
  const context = await browser.newContext({
    viewport: { width: 1296, height: 900 },
  });
  const page = await context.newPage();
  const errors = trackErrors(page);
  await page.goto(baseUrl + '/docs/introduction', {
    waitUntil: 'domcontentloaded',
  });

  for (const preset of PRESETS) {
    for (const mode of MODES) {
      for (const size of SIZES) {
        await page.setViewportSize({ width: size.width, height: size.height });
        await applyStoredTheme(page, preset, mode);
        const trigger = pageTrigger(page);
        await trigger.waitFor();
        await page.waitForTimeout(180);

        const titleBox = await page.locator('h1').boundingBox();
        const actionsBox = await page
          .locator('.docs-page-actions')
          .boundingBox();
        assert(
          titleBox &&
            actionsBox &&
            (actionsBox.x >= titleBox.x + titleBox.width ||
              actionsBox.y >= titleBox.y + titleBox.height),
          `page actions overlap title in ${preset} ${mode} ${size.name}`
        );

        await trigger.click();
        const menu = pageMenu(page);
        await menu.waitFor();
        await page.waitForTimeout(220);
        assert(
          await menu.isVisible(),
          `page actions menu visible in ${preset} ${mode} ${size.name}`
        );
        const box = await menu.boundingBox();
        const viewport = page.viewportSize();
        assert(
          box &&
            viewport &&
            box.x >= -1 &&
            box.y >= -1 &&
            box.x + box.width <= viewport.width + 1 &&
            box.y + box.height <= viewport.height + 1,
          `page actions menu stays inside viewport in ${preset} ${mode} ${size.name}: ${JSON.stringify(box)}`
        );
        await checkOverflow(page, `docs copy ${preset} ${mode} ${size.name}`);
        await page.screenshot({
          path: join(outputDir, `docs-copy-${preset}-${mode}-${size.name}.jpg`),
          type: 'jpeg',
          quality: 78,
        });
        await page.keyboard.press('Escape');
        await menu.waitFor({ state: 'hidden' });
      }
    }
  }

  assert(
    errors.length === 0,
    'docs copy screenshot console errors: ' + errors.join('; ')
  );
  await context.close();
}
