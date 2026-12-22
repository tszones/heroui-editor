import { assert } from './support.mjs';

export async function waitForExample(page, title) {
  await page.locator('.docs-article > section h1').waitFor();
  await page.locator('.docs-example-card').waitFor();
  if (title) {
    assert(
      (await page.locator('.docs-article > section h1').innerText()) === title,
      `example heading is ${title}`
    );
  }
}

const bottomPagerLocator = (page) =>
  page.locator('.docs-article > nav[data-pager="examples"]');
const headerPagerLocator = (page) =>
  page.locator('.docs-page-actions nav[data-pager="examples"]');

function pagerLink(pager, direction) {
  return pager.locator(`a[aria-label^="${direction}"]`);
}

function bottomLink(page, direction) {
  return pagerLink(bottomPagerLocator(page), direction);
}

function headerLink(page, direction) {
  return pagerLink(headerPagerLocator(page), direction);
}

async function verifyFirstAndNext(page, baseUrl, pass) {
  await page.goto(`${baseUrl}/examples/basic-editor`, {
    waitUntil: 'domcontentloaded',
  });
  await waitForExample(page, 'Editor');
  assert(
    (await bottomPagerLocator(page).count()) === 1,
    'example pager below prose'
  );
  const headerPager = headerPagerLocator(page);
  assert(
    (await headerPager.count()) === 1 &&
      (await headerPager.getAttribute('aria-label')) === 'Example navigation',
    'example header pager rendered beside the title'
  );
  assert(
    (await bottomLink(page, 'Previous example').count()) === 0,
    'first example has no bottom Previous link'
  );
  assert(
    (await headerLink(page, 'Previous example').count()) === 0,
    'first example has no header Previous link'
  );
  const next = bottomLink(page, 'Next example');
  assert((await next.count()) === 1, 'first example has Next link');
  assert(
    (await next.getAttribute('href')) === '/examples/seeded-editor' &&
      (await next.getAttribute('aria-label')) ===
        'Next example: Seeded document' &&
      (await next.innerText()).trim() === 'Seeded document',
    'Next from basic-editor points to seeded-editor'
  );
  const headerNext = headerLink(page, 'Next example');
  assert(
    (await headerNext.count()) === 1 &&
      (await headerNext.getAttribute('href')) === '/examples/seeded-editor' &&
      (await headerNext.getAttribute('aria-label')) ===
        'Next example: Seeded document' &&
      (await headerNext.innerText()).trim() === '' &&
      (await headerNext.evaluate(
        (node) =>
          node.classList.contains('docs-pill') &&
          node.classList.contains('docs-icon-button')
      )),
    'header Next from basic-editor is an icon-only seeded-editor link'
  );
  await headerNext.focus();
  assert(
    await headerNext.evaluate((node) => node === document.activeElement),
    'header Next accepts keyboard focus'
  );
  await page.keyboard.press('Enter');
  await page.waitForURL('**/examples/seeded-editor');
  await waitForExample(page, 'Seeded document');
  assert(
    (await headerLink(page, 'Previous example').getAttribute('href')) ===
      '/examples/basic-editor' &&
      (await headerLink(page, 'Next example').getAttribute('href')) ===
        '/examples/writing-tools',
    'header pager follows sidebar order around seeded-editor'
  );
  const prev = bottomLink(page, 'Previous example');
  assert(
    (await prev.getAttribute('href')) === '/examples/basic-editor' &&
      (await prev.getAttribute('aria-label')) === 'Previous example: Editor',
    'seeded-editor Previous points to basic-editor'
  );
  const seededNext = bottomLink(page, 'Next example');
  assert(
    (await seededNext.getAttribute('href')) === '/examples/writing-tools',
    'seeded-editor Next points to writing-tools'
  );
  await seededNext.focus();
  await page.keyboard.press('Enter');
  await page.waitForURL('**/examples/writing-tools');
  await waitForExample(page, 'Mentions and suggestions');
  pass(
    'example header and bottom pagers use sidebar order and keyboard activation'
  );
}

async function verifyCategoryBoundary(page, baseUrl, pass) {
  await page.goto(`${baseUrl}/examples/toolbar-bottom`, {
    waitUntil: 'domcontentloaded',
  });
  await waitForExample(page, 'Toolbar bottom');
  const next = bottomLink(page, 'Next example');
  const headerNext = headerLink(page, 'Next example');
  assert(
    (await next.getAttribute('href')) === '/examples/annotations' &&
      (await next.getAttribute('aria-label')) ===
        'Next example: Ruby annotations' &&
      (await headerNext.getAttribute('href')) === '/examples/annotations' &&
      (await headerNext.getAttribute('aria-label')) ===
        'Next example: Ruby annotations',
    'Writing last example links to Formatting first example'
  );
  assert(
    (await bottomLink(page, 'Previous example').getAttribute('href')) ===
      '/examples/toolbar-top' &&
      (await headerLink(page, 'Previous example').getAttribute('href')) ===
        '/examples/toolbar-top',
    'Writing last example Previous stays inside Writing'
  );
  await next.click();
  await page.waitForURL('**/examples/annotations');
  await waitForExample(page, 'Ruby annotations');
  assert(
    (await bottomLink(page, 'Previous example').getAttribute('href')) ===
      '/examples/toolbar-bottom' &&
      (await headerLink(page, 'Previous example').getAttribute('href')) ===
        '/examples/toolbar-bottom',
    'Formatting first example Previous returns to Writing last example'
  );
  pass('example pager crosses category boundary toolbar-bottom -> annotations');
}

async function verifyMiddleExample(page, baseUrl, pass) {
  await page.goto(`${baseUrl}/examples/tables`, {
    waitUntil: 'domcontentloaded',
  });
  await waitForExample(page, 'Tables');
  assert(
    (await headerLink(page, 'Previous example').getAttribute('href')) ===
      '/examples/feedback' &&
      (await headerLink(page, 'Previous example').getAttribute(
        'aria-label'
      )) === 'Previous example: Polls and reviews',
    'en tables header Previous points to feedback'
  );
  const next = headerLink(page, 'Next example');
  assert(
    (await next.getAttribute('href')) === '/examples/images' &&
      (await next.getAttribute('aria-label')) === 'Next example: Images',
    'en tables header Next points to images'
  );
  await next.click();
  await page.waitForURL('**/examples/images');
  await waitForExample(page, 'Images');
  const prev = headerLink(page, 'Previous example');
  assert(
    (await prev.getAttribute('href')) === '/examples/tables',
    'en images header Previous returns to tables'
  );
  await prev.click();
  await page.waitForURL('**/examples/tables');
  await waitForExample(page, 'Tables');
  pass('en example header pager navigates previous and next');
}

async function verifyLastExample(page, baseUrl, pass) {
  await page.goto(`${baseUrl}/examples/custom-composition`, {
    waitUntil: 'domcontentloaded',
  });
  await waitForExample(page, 'Custom composition');
  assert(
    (await bottomLink(page, 'Next example').count()) === 0,
    'last example has no bottom Next link'
  );
  assert(
    (await headerLink(page, 'Next example').count()) === 0,
    'last example has no header Next link'
  );
  assert(
    (await bottomLink(page, 'Previous example').getAttribute('href')) ===
      '/examples/commands' &&
      (await headerLink(page, 'Previous example').getAttribute('href')) ===
        '/examples/commands' &&
      (await headerLink(page, 'Previous example').getAttribute(
        'aria-label'
      )) === 'Previous example: Commands',
    'last example Previous points to commands'
  );
  pass('last example has Previous only');
}

async function verifyZhPager(page, baseUrl, pass) {
  await page.goto(`${baseUrl}/zh-CN/examples/tables`, {
    waitUntil: 'domcontentloaded',
  });
  await waitForExample(page, '表格');
  const pager = bottomPagerLocator(page);
  const headerPager = headerPagerLocator(page);
  assert(
    (await pager.getAttribute('aria-label')) === '示例导航' &&
      (await headerPager.getAttribute('aria-label')) === '示例导航',
    'zh pagers have Chinese navigation label'
  );
  const prev = pager.locator('a[aria-label^="上一个示例"]');
  const next = pager.locator('a[aria-label^="下一个示例"]');
  assert(
    (await prev.getAttribute('href')) === '/zh-CN/examples/feedback' &&
      (await prev.getAttribute('aria-label')) === '上一个示例：投票与评分' &&
      (await prev.innerText()).trim() === '投票与评分',
    'zh Previous is localized with /zh-CN example path'
  );
  assert(
    (await next.getAttribute('href')) === '/zh-CN/examples/images' &&
      (await next.getAttribute('aria-label')) === '下一个示例：图片' &&
      (await next.innerText()).trim() === '图片',
    'zh Next is localized with /zh-CN example path'
  );
  const headerPrev = headerLink(page, '上一个示例');
  const headerNext = headerLink(page, '下一个示例');
  assert(
    (await headerPrev.getAttribute('href')) === '/zh-CN/examples/feedback' &&
      (await headerPrev.getAttribute('aria-label')) ===
        '上一个示例：投票与评分' &&
      (await headerNext.getAttribute('href')) === '/zh-CN/examples/images' &&
      (await headerNext.getAttribute('aria-label')) === '下一个示例：图片',
    'zh header pager links use localized titles and /zh-CN paths'
  );
  await headerNext.click();
  await page.waitForURL('**/zh-CN/examples/images');
  await waitForExample(page, '图片');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await waitForExample(page, '图片');
  assert(
    new URL(page.url()).pathname === '/zh-CN/examples/images' &&
      (await bottomPagerLocator(page).count()) === 1 &&
      (await headerPagerLocator(page).count()) === 1,
    'zh example deep link and pagers survive reload'
  );
  pass('zh-CN example pagers use localized titles and links');
}

export async function verifyExamplePager(page, baseUrl, pass) {
  await verifyFirstAndNext(page, baseUrl, pass);
  await verifyCategoryBoundary(page, baseUrl, pass);
  await verifyMiddleExample(page, baseUrl, pass);
  await verifyLastExample(page, baseUrl, pass);
  await verifyZhPager(page, baseUrl, pass);
}

export async function assertMobileExamplePager(page) {
  const pager = bottomPagerLocator(page);
  await pager.scrollIntoViewIfNeeded();
  assert((await pager.count()) === 1, 'mobile example pager rendered');
  assert(
    (await headerPagerLocator(page).count()) === 1,
    'mobile example header pager rendered'
  );
  const pagerOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth
  );
  assert(pagerOverflow <= 1, `mobile pager overflow ${pagerOverflow}`);
  const pagerBoxes = await pager.locator('a').evaluateAll((links) =>
    links.map((link) => {
      const box = link.getBoundingClientRect();
      return { left: box.left, right: box.right };
    })
  );
  const viewportWidth = await page.evaluate(() => window.innerWidth);
  assert(
    pagerBoxes.every(
      (box) => box.left >= 0 && box.right <= viewportWidth + 0.5
    ),
    'mobile pager links stay inside viewport'
  );
}
