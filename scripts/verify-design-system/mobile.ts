import type { Browser, Context } from './helpers.ts';
import { check, shot } from './helpers.ts';
import { assertStatic404Primary } from './not-found-contrast.ts';

const BASE = 'http://127.0.0.1:5274';

export async function verifyMobileAnd404(
  browser: Browser,
  ctx: Context,
  fixture: string
) {
  const mobile = await browser.newPage({
    viewport: { width: 390, height: 844 },
  });
  await mobile.goto(`${BASE}/examples?scheme=light`, {
    waitUntil: 'networkidle',
  });
  await mobile.locator('.docs-example-card').first().waitFor();
  check(
    ctx,
    'mobile examples render',
    (await mobile.locator('.docs-example-card').count()) > 0
  );
  await shot(mobile, ctx, 'default-light-examples-mobile');
  await mobile.goto(
    `${BASE}/docs/introduction?design-system=glass&scheme=light`,
    { waitUntil: 'networkidle' }
  );
  await mobile.addStyleTag({ content: fixture });
  check(
    ctx,
    'mobile glass docs data-theme',
    (await mobile.locator('html').getAttribute('data-theme')) === 'glass-light'
  );
  await shot(mobile, ctx, 'glass-light-docs-mobile');
  await mobile.close();

  const notFound = await browser.newPage({
    viewport: { width: 1280, height: 900 },
  });
  await notFound.goto(`${BASE}/404.html`, { waitUntil: 'load' });
  check(
    ctx,
    'static 404 uses official bootstrap',
    (await notFound.locator('html').getAttribute('data-theme')) === 'light'
  );
  await assertStatic404Primary(notFound, ctx, 'en light', 'Home');
  await notFound.emulateMedia({ colorScheme: 'dark' });
  await notFound.goto(`${BASE}/404.html`, { waitUntil: 'load' });
  await assertStatic404Primary(notFound, ctx, 'en dark', 'Home');
  await notFound.emulateMedia({ colorScheme: 'light' });
  await notFound.addInitScript(() => {
    localStorage.setItem('heroui-editor-locale', 'zh-CN');
  });
  await notFound.goto(`${BASE}/404.html`, { waitUntil: 'load' });
  await assertStatic404Primary(notFound, ctx, 'zh-CN light', '返回首页');
  await notFound.goto(`${BASE}/missing-page`, { waitUntil: 'networkidle' });
  check(
    ctx,
    'SPA not-found page',
    (await notFound.locator('h1').innerText()).includes('could not be found')
  );
  await shot(notFound, ctx, 'default-light-404-desktop');
  await notFound.close();
}
