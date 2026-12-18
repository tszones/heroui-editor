import { assert } from './support.mjs';

async function waitForExample(page, title) {
  await page.locator('.docs-article > section h1').waitFor();
  await page.locator('.docs-example-card').waitFor();
  if (title) {
    assert(
      (await page.locator('.docs-article > section h1').innerText()) === title,
      `example heading is ${title}`
    );
  }
}

const pagerLocator = (page) =>
  page.locator('.docs-article nav[data-pager="examples"]');

function pagerLink(page, direction) {
  return pagerLocator(page).locator(`a[aria-label^="${direction}"]`);
}

async function verifyFirstAndNext(page, baseUrl, pass) {
  await page.goto(`${baseUrl}/examples/basic-editor`, {
    waitUntil: 'domcontentloaded',
  });
  await waitForExample(page, 'Editor');
  assert((await pagerLocator(page).count()) === 1, 'example pager below prose');
  assert(
    (await pagerLink(page, 'Previous example').count()) === 0,
    'first example has no Previous link'
  );
  const next = pagerLink(page, 'Next example');
  assert((await next.count()) === 1, 'first example has Next link');
  assert(
    (await next.getAttribute('href')) === '/examples/seeded-editor' &&
      (await next.getAttribute('aria-label')) ===
        'Next example: Seeded document' &&
      (await next.innerText()).trim() === 'Seeded document',
    'Next from basic-editor points to seeded-editor'
  );
  await next.click();
  await page.waitForURL('**/examples/seeded-editor');
  await waitForExample(page, 'Seeded document');
  const prev = pagerLink(page, 'Previous example');
  assert(
    (await prev.getAttribute('href')) === '/examples/basic-editor' &&
      (await prev.getAttribute('aria-label')) === 'Previous example: Editor',
    'seeded-editor Previous points to basic-editor'
  );
  const seededNext = pagerLink(page, 'Next example');
  assert(
    (await seededNext.getAttribute('href')) === '/examples/writing-tools',
    'seeded-editor Next points to writing-tools'
  );
  await seededNext.focus();
  await page.keyboard.press('Enter');
  await page.waitForURL('**/examples/writing-tools');
  await waitForExample(page, 'Mentions and suggestions');
  pass(
    'example pager Next/Previous uses sidebar order and keyboard activation'
  );
}

async function verifyCategoryBoundary(page, baseUrl, pass) {
  await page.goto(`${baseUrl}/examples/compact-editor`, {
    waitUntil: 'domcontentloaded',
  });
  await waitForExample(page, 'Compact editor');
  const next = pagerLink(page, 'Next example');
  assert(
    (await next.getAttribute('href')) === '/examples/annotations' &&
      (await next.getAttribute('aria-label')) ===
        'Next example: Ruby annotations',
    'Writing last example links to Formatting first example'
  );
  assert(
    (await pagerLink(page, 'Previous example').getAttribute('href')) ===
      '/examples/plain-editor',
    'Writing last example Previous stays inside Writing'
  );
  await next.click();
  await page.waitForURL('**/examples/annotations');
  await waitForExample(page, 'Ruby annotations');
  assert(
    (await pagerLink(page, 'Previous example').getAttribute('href')) ===
      '/examples/compact-editor',
    'Formatting first example Previous returns to Writing last example'
  );
  pass('example pager crosses category boundary compact-editor -> annotations');
}

async function verifyLastExample(page, baseUrl, pass) {
  await page.goto(`${baseUrl}/examples/custom-composition`, {
    waitUntil: 'domcontentloaded',
  });
  await waitForExample(page, 'Custom composition');
  assert(
    (await pagerLink(page, 'Next example').count()) === 0,
    'last example has no Next link'
  );
  assert(
    (await pagerLink(page, 'Previous example').getAttribute('href')) ===
      '/examples/commands',
    'last example Previous points to commands'
  );
  pass('last example has Previous only');
}

async function verifyZhPager(page, baseUrl, pass) {
  await page.goto(`${baseUrl}/zh-CN/examples/tables`, {
    waitUntil: 'domcontentloaded',
  });
  await waitForExample(page, '表格');
  const pager = pagerLocator(page);
  assert(
    (await pager.getAttribute('aria-label')) === '示例导航',
    'zh pager has Chinese navigation label'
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
  await next.click();
  await page.waitForURL('**/zh-CN/examples/images');
  await waitForExample(page, '图片');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await waitForExample(page, '图片');
  assert(
    new URL(page.url()).pathname === '/zh-CN/examples/images' &&
      (await pagerLocator(page).count()) === 1,
    'zh example deep link and pager survive reload'
  );
  pass('zh-CN example pager uses localized titles and links');
}

export async function verifyExamplePager(page, baseUrl, pass) {
  await verifyFirstAndNext(page, baseUrl, pass);
  await verifyCategoryBoundary(page, baseUrl, pass);
  await verifyLastExample(page, baseUrl, pass);
  await verifyZhPager(page, baseUrl, pass);
}

export async function assertMobileExamplePager(page) {
  const pager = pagerLocator(page);
  await pager.scrollIntoViewIfNeeded();
  assert((await pager.count()) === 1, 'mobile example pager rendered');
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
