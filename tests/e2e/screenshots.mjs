import { join } from 'node:path';
import {
  applyStoredTheme,
  assert,
  checkOverflow,
  MODES,
  openCommentComposer,
  PRESETS,
  SIZES,
  selectParagraph,
  trackErrors,
} from './support.mjs';

async function prepareCommentThread(page, root) {
  await root.locator('[contenteditable="true"]').waitFor();
  await selectParagraph(page, root, 'The draft is ready for review.');
  const input = await openCommentComposer(page, root);
  await input.fill('Tighten the opening.');
  await input.press('Enter');
  await page.waitForTimeout(220);
  const reply = root.locator('input[aria-label="Reply"]');
  await reply.fill('Updated in the next draft.');
  await reply.press('Enter');
  await page.waitForTimeout(200);
}

async function shootCommentsMatrix(page, root, outputDir) {
  for (const preset of PRESETS) {
    for (const mode of MODES) {
      for (const size of SIZES) {
        await page.setViewportSize({ width: size.width, height: size.height });
        await applyStoredTheme(page, preset, mode);
        await root.locator('[contenteditable="true"]').waitFor();
        await page.waitForTimeout(200);
        assert(
          (await root.locator('[data-comment-thread-id]').count()) === 1,
          'comments screenshot thread present'
        );
        await checkOverflow(page, `comments ${preset} ${mode} ${size.name}`);
        await root.screenshot({
          path: join(outputDir, `comments-${preset}-${mode}-${size.name}.jpg`),
          type: 'jpeg',
          quality: 78,
        });
      }
    }
  }
}

export async function captureCommentsShots(browser, baseUrl, outputDir) {
  const context = await browser.newContext({
    viewport: { width: 1296, height: 900 },
  });
  const page = await context.newPage();
  const errors = trackErrors(page);
  await page.goto(baseUrl + '/docs/comments', {
    waitUntil: 'domcontentloaded',
  });
  const root = page.locator('[data-example="comments"]');
  await prepareCommentThread(page, root);
  await shootCommentsMatrix(page, root, outputDir);
  assert(
    errors.length === 0,
    'comments screenshot console errors: ' + errors.join('; ')
  );
  await context.close();
}

async function shootDiffMatrix(page, root, outputDir) {
  for (const preset of PRESETS) {
    for (const mode of MODES) {
      for (const size of SIZES) {
        await page.setViewportSize({ width: size.width, height: size.height });
        await applyStoredTheme(page, preset, mode);
        await root.locator('[contenteditable="true"]').waitFor();
        await root.locator('[data-demo-action="suggest"]').click();
        await page.waitForTimeout(260);
        assert(
          (await root
            .locator('[data-suggestion-panel]')
            .getAttribute('data-pending-count')) === '5',
          'diff screenshot suggestions present'
        );
        await checkOverflow(page, `diff ${preset} ${mode} ${size.name}`);
        await root.screenshot({
          path: join(outputDir, `ai-diff-${preset}-${mode}-${size.name}.jpg`),
          type: 'jpeg',
          quality: 78,
        });
      }
    }
  }
}

export async function captureThemeShots(browser, baseUrl, outputDir) {
  const context = await browser.newContext({
    viewport: { width: 1296, height: 900 },
  });
  const page = await context.newPage();
  const errors = trackErrors(page);
  await page.goto(baseUrl + '/docs/comments', {
    waitUntil: 'domcontentloaded',
  });
  await page.waitForTimeout(400);
  for (const preset of PRESETS) {
    for (const mode of MODES) {
      for (const size of SIZES) {
        await page.setViewportSize({ width: size.width, height: size.height });
        await applyStoredTheme(page, preset, mode);
        const trigger = page.locator(
          size.name === 'mobile'
            ? '.docs-mobile-bar .theme-trigger'
            : '.docs-controls .theme-trigger'
        );
        await trigger.click();
        const popover = page.locator('.theme-popover');
        await popover.waitFor();
        await page.waitForTimeout(200);
        await checkOverflow(page, `theme ${preset} ${mode} ${size.name}`);
        await page.screenshot({
          path: join(outputDir, `${preset}-${mode}-${size.name}-switcher.jpg`),
          type: 'jpeg',
          quality: 80,
        });
        if (preset === 'default' && mode === 'light') {
          await page.screenshot({
            path: join(outputDir, `theme-switcher-${size.name}.png`),
            type: 'png',
          });
        }
        await page.keyboard.press('Escape');
        await page.waitForTimeout(120);
      }
    }
  }
  assert(
    errors.length === 0,
    'theme screenshot console errors: ' + errors.join('; ')
  );
  await context.close();
}

export async function capturePageShots(browser, baseUrl, outputDir) {
  const targets = [
    { name: 'landing', path: '/' },
    { name: 'docs', path: '/docs/introduction' },
    { name: 'not-found', path: '/404.html' },
  ];
  const context = await browser.newContext({
    viewport: { width: 1296, height: 900 },
  });
  const page = await context.newPage();
  const errors = trackErrors(page);
  await page.goto(baseUrl + '/', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(400);
  for (const preset of PRESETS) {
    for (const mode of MODES) {
      for (const size of SIZES) {
        await page.setViewportSize({ width: size.width, height: size.height });
        await page.evaluate(
          ({ preset, mode }) => {
            localStorage.setItem(
              'heroui-editor-theme',
              JSON.stringify({ preset, mode })
            );
          },
          { preset, mode }
        );
        for (const target of targets) {
          await page.goto(baseUrl + target.path, {
            waitUntil: 'domcontentloaded',
          });
          await page.waitForTimeout(400);
          await checkOverflow(
            page,
            `${target.name} ${preset} ${mode} ${size.name}`
          );
          await page.screenshot({
            path: join(
              outputDir,
              `${preset}-${mode}-${size.name}-${target.name}.jpg`
            ),
            type: 'jpeg',
            quality: 78,
          });
        }
      }
    }
  }
  assert(
    errors.length === 0,
    'page screenshot console errors: ' + errors.join('; ')
  );
  await context.close();
}

export async function captureDiffShots(browser, baseUrl, outputDir) {
  const context = await browser.newContext({
    viewport: { width: 1296, height: 900 },
  });
  const page = await context.newPage();
  const errors = trackErrors(page);
  await page.goto(baseUrl + '/docs/ai-diff', {
    waitUntil: 'domcontentloaded',
  });
  const root = page.locator('[data-example="ai-diff"]');
  await root.locator('[contenteditable="true"]').waitFor();
  await shootDiffMatrix(page, root, outputDir);
  assert(
    errors.length === 0,
    'diff screenshot console errors: ' + errors.join('; ')
  );
  await context.close();
}
