import { assert } from './support.mjs';

export async function assertExamplePage(page, url, heading) {
  await page.waitForURL(url);
  await page.locator('.docs-example-card').waitFor();
  assert(
    (await page.locator('.docs-shell').count()) === 1 &&
      (await page
        .locator('.docs-sidebar nav[data-section="examples"]')
        .count()) === 1 &&
      (await page.locator('.docs-article > section h1').innerText()) ===
        heading,
    `Examples destination renders ${heading} inside DocsShell`
  );
  assert(
    (await page.locator('.docs-toc').count()) === 0 &&
      (await page.locator('.docs-toc-bar').count()) === 0,
    'Examples destination omits the empty TOC column and bar'
  );
}
