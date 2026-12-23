import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import {
  assert,
  checkOverflow,
  launchBrowser,
  trackErrors,
} from './support.mjs';

const base = process.env.BASE_URL ?? 'http://127.0.0.1:5273';
const output = fileURLToPath(
  new URL(
    process.env.SITE_QUALITY_ARTIFACTS ?? '../../artifacts/site-quality/',
    import.meta.url
  )
);
await mkdir(output, { recursive: true });

const browser = await launchBrowser();

async function readHead(page) {
  return page.evaluate(() => {
    const meta = (selector) =>
      document.querySelector(selector)?.getAttribute('content') ?? '';
    return {
      title: document.title,
      lang: document.documentElement.lang,
      description: meta('meta[name="description"]'),
      canonical:
        document.querySelector('link[rel="canonical"]')?.getAttribute('href') ??
        '',
      robots: meta('meta[name="robots"]'),
      ogTitle: meta('meta[property="og:title"]'),
      ogUrl: meta('meta[property="og:url"]'),
      ogDescription: meta('meta[property="og:description"]'),
      jsonLd: (() => {
        const data = JSON.parse(
          document.querySelector('script[type="application/ld+json"]')
            ?.textContent ?? '{}'
        );
        return Array.isArray(data['@graph'])
          ? (data['@graph'][0] ?? data)
          : data;
      })(),
    };
  });
}

async function verifySeoDirect(page) {
  await page.goto(base + '/login?next=%2Fpricing', {
    waitUntil: 'domcontentloaded',
  });
  await page.getByRole('heading', { name: 'Sign in', level: 1 }).waitFor();
  let head = await readHead(page);
  assert(head.title === 'Sign in | HeroUI Editor', 'login title');
  assert(
    head.canonical === base + '/login',
    'login canonical: ' + head.canonical
  );
  assert(head.ogUrl === base + '/login', 'login og:url');
  assert(head.robots === 'noindex', 'login robots noindex');
  assert(head.jsonLd.url === base + '/login', 'login JSON-LD URL');
  await page.screenshot({ path: output + 'login-en-1296.png' });

  await page.goto(base + '/zh-CN/login?next=%2Fpricing', {
    waitUntil: 'domcontentloaded',
  });
  await page.getByRole('heading', { name: '登录', level: 1 }).waitFor();
  head = await readHead(page);
  assert(head.lang === 'zh-CN', 'zh login lang');
  assert(head.title === '登录 | HeroUI Editor', 'zh login title');
  assert(head.canonical === base + '/zh-CN/login', 'zh login canonical');
  assert(head.robots === 'noindex', 'zh login robots noindex');
  assert(/购买记录/.test(head.description), 'zh login description localized');
  assert(/登录|购买记录/.test(head.ogTitle), 'zh login og title localized');
  assert(head.jsonLd.inLanguage === 'zh-CN', 'zh login JSON-LD lang');

  await page.goto(base + '/zh-CN/register', { waitUntil: 'domcontentloaded' });
  await page.getByRole('heading', { name: '创建账号', level: 1 }).waitFor();
  head = await readHead(page);
  assert(head.canonical === base + '/zh-CN/register', 'zh register canonical');
  assert(head.robots === 'noindex', 'register robots noindex');

  await page.goto(base + '/zh-CN/purchases', { waitUntil: 'domcontentloaded' });
  await page.waitForURL((url) => url.pathname === '/zh-CN/login');
  await page.getByRole('heading', { name: '登录', level: 1 }).waitFor();
  head = await readHead(page);
  assert(
    new URL(page.url()).searchParams.get('next') === '/purchases',
    'zh purchases redirect keeps next'
  );
  assert(
    head.canonical === base + '/zh-CN/login',
    'zh purchases redirect canonical'
  );
  assert(head.robots === 'noindex', 'zh purchases redirect noindex');

  await page.goto(base + '/zh-CN/admin', { waitUntil: 'domcontentloaded' });
  await page.waitForURL((url) => url.pathname === '/zh-CN/login');
  assert(
    new URL(page.url()).searchParams.get('next') === '/zh-CN/admin',
    'zh admin redirect keeps localized next'
  );
  await page.getByRole('heading', { name: '登录', level: 1 }).waitFor();

  // Simulated invalid sign-in surfaces translated error copy.
  await page.goto(base + '/zh-CN/login', { waitUntil: 'domcontentloaded' });
  await page.getByLabel('邮箱').fill('not-a-user@example.com');
  await page.getByLabel('密码').fill('wrong-password');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  const alert = page.getByRole('alert');
  await alert.waitFor({ timeout: 15000 });
  assert(
    (await alert.innerText()).includes('邮箱或密码不正确'),
    'zh login error is translated: ' + (await alert.innerText())
  );
}

async function verifySeoNavigation(page) {
  await page.goto(base + '/docs/introduction', {
    waitUntil: 'domcontentloaded',
  });
  await page.locator('.docs-article > section h1').first().waitFor();
  let head = await readHead(page);
  assert(head.canonical === base + '/docs/introduction', 'docs canonical');
  assert(head.robots === '', 'docs has no noindex');
  assert(head.jsonLd['@type'] === 'TechArticle', 'docs JSON-LD article');

  await page
    .locator('.docs-sidebar-brand a:visible, .docs-mobile-bar a:visible')
    .first()
    .click();
  await page.waitForURL((url) => url.pathname === '/');
  await page.locator('.landing-hero').waitFor();
  head = await readHead(page);
  assert(head.canonical === base + '/', 'home canonical after docs');
  assert(head.robots === '', 'home clears stale docs metadata');

  await page.getByRole('link', { name: 'Sign in', exact: true }).click();
  await page.waitForURL((url) => url.pathname === '/login');
  await page.getByRole('heading', { name: 'Sign in', level: 1 }).waitFor();
  head = await readHead(page);
  assert(head.canonical === base + '/login', 'SPA login canonical');
  assert(head.robots === 'noindex', 'SPA login robots noindex');
  assert(head.ogUrl === base + '/login', 'SPA login og:url');
  assert(head.jsonLd['@type'] === 'WebSite', 'SPA login JSON-LD refreshed');

  await page.getByRole('link', { name: 'Create an account' }).click();
  await page.waitForURL((url) => url.pathname === '/register');
  await page
    .getByRole('heading', { name: 'Create account', level: 1 })
    .waitFor();
  head = await readHead(page);
  assert(head.canonical === base + '/register', 'SPA register canonical');
  assert(head.robots === 'noindex', 'SPA register noindex');

  await page.getByRole('link', { name: 'Docs', exact: true }).first().click();
  await page.waitForURL((url) => url.pathname === '/docs/introduction');
  await page.locator('.docs-article > section h1').first().waitFor();
  head = await readHead(page);
  assert(
    head.canonical === base + '/docs/introduction',
    'return docs canonical'
  );
  assert(head.robots === '', 'leaving account page removes noindex');
  assert(head.jsonLd['@type'] === 'TechArticle', 'return docs JSON-LD');

  await page.goto(base + '/does-not-exist', { waitUntil: 'domcontentloaded' });
  await page
    .getByRole('heading', { name: 'This page could not be found.' })
    .waitFor();
  head = await readHead(page);
  assert(
    head.canonical === '' || head.canonical === base + '/does-not-exist',
    '404 canonical: ' + head.canonical
  );
  assert(head.robots === 'noindex', '404 robots noindex');
  await page.getByRole('link', { name: 'Home', exact: true }).click();
  await page.waitForURL((url) => url.pathname === '/');
  await page.locator('.landing-hero').waitFor();
  head = await readHead(page);
  assert(head.canonical === base + '/', 'home canonical after 404');
  assert(head.robots === '', 'home clears 404 noindex');
}

async function verifyStaticNotFoundTheme() {
  for (const [preset, mode, width] of [
    ['sky', 'dark', 1296],
    ['lavender', 'light', 390],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height: 900 },
      colorScheme: 'light',
    });
    await context.addInitScript(
      ({ preset, mode }) => {
        localStorage.setItem(
          'heroui-editor-theme',
          JSON.stringify({ preset, mode })
        );
      },
      { preset, mode }
    );
    const page = await context.newPage();
    const errors = trackErrors(page);
    await page.goto(base + '/404.html', { waitUntil: 'domcontentloaded' });
    const info = await page.evaluate(() => {
      const root = document.documentElement;
      const style = getComputedStyle(root);
      return {
        preset: root.dataset.themePreset,
        resolved: root.dataset.themeResolved,
        theme: root.dataset.theme,
        hasResolvedClass: root.classList.contains(root.dataset.themeResolved),
        background: style.getPropertyValue('--background').trim(),
        alias: style.getPropertyValue('--bg').trim(),
        bodyBackground: getComputedStyle(document.body).backgroundColor,
      };
    });
    assert(
      info.preset === preset,
      '404 preset applied: ' + JSON.stringify(info)
    );
    assert(
      info.resolved === mode,
      '404 mode resolved: ' + JSON.stringify(info)
    );
    assert(info.hasResolvedClass, '404 resolved class');
    assert(info.background.length > 0, '404 palette token defined');
    assert(info.alias === info.background, '404 alias maps palette');
    assert(info.theme === preset + '-' + mode, '404 data-theme');
    await checkOverflow(page, `404 ${preset} ${mode} ${width}`);
    assert(errors.length === 0, '404 errors: ' + errors.join('\n'));
    await page.screenshot({
      path: `${output}404-${preset}-${mode}-${width}.png`,
    });
    await context.close();
  }
}

async function verifyLocaleAndThemeMatrix(page) {
  for (const locale of ['en', 'zh-CN']) {
    const prefix = locale === 'en' ? '' : '/zh-CN';
    for (const [preset, mode] of [
      ['default', 'light'],
      ['sky', 'dark'],
      ['rabbit', 'light'],
    ]) {
      for (const width of [1296, 390]) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(base + (prefix || '/'), {
          waitUntil: 'domcontentloaded',
        });
        await page.evaluate(
          ({ preset, mode, locale }) => {
            localStorage.setItem(
              'heroui-editor-theme',
              JSON.stringify({ preset, mode })
            );
            localStorage.setItem('heroui-editor-locale', locale);
          },
          { preset, mode, locale }
        );
        await page.reload({ waitUntil: 'domcontentloaded' });
        await page.locator('.landing-hero').waitFor();
        await checkOverflow(
          page,
          `landing ${locale} ${preset} ${mode} ${width}`
        );
        const state = await page.evaluate(() => ({
          preset: document.documentElement.dataset.themePreset,
          resolved: document.documentElement.dataset.themeResolved,
          overflow: document.documentElement.scrollWidth - window.innerWidth,
        }));
        assert(state.preset === preset, `landing preset ${preset}`);
        assert(state.resolved === mode, `landing resolved ${mode}`);
        assert(state.overflow <= 1, `landing overflow ${locale} ${width}`);
        const playground = page.locator(
          '.landing-closing a[href$="/playground"]'
        );
        assert((await playground.count()) === 1, 'one playground link');
        assert(
          new URL(await playground.getAttribute('href'), base).pathname ===
            prefix + '/playground',
          'localized playground link'
        );
        if (preset === 'default' && mode === 'light' && width === 1296) {
          await playground.click();
          await page.waitForURL(
            (url) => url.pathname === prefix + '/playground'
          );
          await page.locator('h1').first().waitFor();
          await page.goBack();
          await page.locator('.landing-hero').waitFor();
        }
        await page.screenshot({
          path: `${output}landing-${locale}-${preset}-${mode}-${width}.png`,
        });
      }
    }
  }
}

try {
  const context = await browser.newContext({
    viewport: { width: 1296, height: 900 },
  });
  const page = await context.newPage();
  const errors = trackErrors(page);
  await verifySeoDirect(page);
  await verifySeoNavigation(page);
  await verifyLocaleAndThemeMatrix(page);
  const unexpected = errors.filter(
    (message) => !/status of (?:401|404)/.test(message)
  );
  assert(
    unexpected.length === 0,
    'site quality browser errors: ' + unexpected.join('\n')
  );
  await context.close();
  await verifyStaticNotFoundTheme();
  process.stdout.write(
    `Verified site quality SEO/i18n/404 flows in ${output}\n`
  );
} finally {
  await browser.close();
}
