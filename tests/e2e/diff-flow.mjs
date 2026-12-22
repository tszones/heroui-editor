import { assert, trackErrors } from './support.mjs';

async function suggest(page, root) {
  await root.locator('[data-demo-action="suggest"]').click();
  await page.waitForTimeout(300);
}

const exportLabels = { markdown: 'Markdown', text: 'Plain text', html: 'HTML' };

async function exportDocument(page, root, kind) {
  await root.locator('[data-demo-action="export-menu"]').click();
  await page.getByRole('menuitem', { name: exportLabels[kind] }).click();
}

async function verifyGeneratedMarkers(page, root, panel) {
  const pending = () => panel.getAttribute('data-pending-count');
  await suggest(page, root);
  assert((await pending()) === '5', 'mock AI creates five suggestions');
  assert(
    (await root.locator('del.heroui-suggestion-mark').count()) > 0,
    'deletions render with del markers'
  );
  assert(
    (await root.locator('ins.heroui-suggestion-mark').count()) > 0,
    'insertions render with ins markers'
  );
  assert(
    (await root.locator('.heroui-suggestion-block').count()) === 2,
    'two block suggestions render'
  );
}

async function verifyItemResolution(page, root, panel) {
  const pending = () => panel.getAttribute('data-pending-count');
  const acceptButton = panel
    .locator('[data-suggestion-action="accept"]')
    .first();
  assert(
    await acceptButton.getAttribute('aria-label'),
    'accept button has aria-label'
  );
  await acceptButton.click();
  await page.waitForTimeout(180);
  await panel.locator('[data-suggestion-action="reject"]').first().click();
  await page.waitForTimeout(180);
  assert(
    (await pending()) === '3',
    'per-item accept and reject resolve two suggestions'
  );
  assert(
    (await root.locator('[contenteditable="true"]').innerText()).includes(
      'The final copy is ready for review.'
    ),
    'accepted replace and rejected delete keep expected text'
  );
}

async function verifyPendingExports(page, root) {
  await exportDocument(page, root, 'markdown');
  let output = await root.locator('[data-testid="diff-export"]').innerText();
  assert(
    output.includes('The final copy is ready for review.'),
    'pending export projects final'
  );
  assert(
    output.includes('### Publish on Friday'),
    'pending export materializes heading block'
  );
  assert(
    output.includes('- Share the final copy'),
    'pending export materializes list text'
  );
  assert(
    !/heroui-suggestion|suggestionId/.test(output),
    'export omits metadata'
  );
  await exportDocument(page, root, 'html');
  output = await root.locator('[data-testid="diff-export"]').innerText();
  assert(
    output.includes('<h3') && output.includes('Publish on Friday'),
    'final HTML materializes heading blocks'
  );
  assert(
    !/heroui-suggestion|suggestionId/.test(output),
    'HTML export omits suggestion metadata'
  );
}

async function verifyAcceptAllAndHistory(page, root, panel) {
  await panel.locator('[data-suggestion-action="accept-all"]').click();
  await page.waitForTimeout(250);
  assert(
    (await panel.getAttribute('data-pending-count')) === '0',
    'accept all clears pending count'
  );
  await exportDocument(page, root, 'markdown');
  const output = await root.locator('[data-testid="diff-export"]').innerText();
  assert(
    output.includes('The final copy is ready for review.'),
    'final export includes accepted copy'
  );
  assert(
    output.includes('- Announce the release'),
    'final export includes inserted list item'
  );
  assert(
    output.includes('### Publish on Friday'),
    'final export includes converted heading'
  );
  assert(
    !output.includes('The draft is ready'),
    'final export drops deleted old text'
  );
  assert(
    output.includes('for review'),
    'rejected deletion keeps original words'
  );
  assert(
    !output.includes('Share the draft'),
    'final export drops replaced list text'
  );
  assert(
    !output.includes('Publish on Friday.'),
    'final export drops replaced paragraph'
  );
  await root.locator('[data-demo-action="undo"]').click();
  await page.waitForTimeout(220);
  assert(
    (await panel.getAttribute('data-pending-count')) === '3',
    'undo restores accepted-all suggestions'
  );
  await root.locator('[data-demo-action="redo"]').click();
  await page.waitForTimeout(220);
  assert(
    (await panel.getAttribute('data-pending-count')) === '0',
    'redo resolves them again'
  );
  assert(
    (await root.locator('[contenteditable="true"]').innerText()).includes(
      'The final copy is ready for review.'
    ),
    'redo keeps final text'
  );
}

async function verifyRejectAllRun(page, root, panel, baseUrl) {
  await page.goto(baseUrl + '/docs/ai-diff', { waitUntil: 'domcontentloaded' });
  await root.locator('[contenteditable="true"]').waitFor();
  await page.waitForTimeout(250);
  await root.locator('[data-demo-action="suggest"]').click();
  await page.waitForTimeout(250);
  assert(
    (await panel.getAttribute('data-pending-count')) === '5',
    'second mock run proposes again'
  );
  await panel.locator('[data-suggestion-action="reject-all"]').click();
  await page.waitForTimeout(220);
  assert(
    (await panel.getAttribute('data-pending-count')) === '0',
    'reject all clears pending count'
  );
  await exportDocument(page, root, 'text');
  const text = await root.locator('[data-testid="diff-export"]').innerText();
  assert(
    text.includes('The draft is ready for review.'),
    'reject all keeps original text'
  );
  assert(text.includes('Share the draft'), 'reject all keeps original list');
  assert(
    text.includes('Publish on Friday.'),
    'reject all keeps original paragraph'
  );
  assert(!text.includes('final copy'), 'reject all removes inserted text');
  assert(
    !text.includes('Announce the release'),
    'reject all removes inserted block'
  );
}

export async function verifyDiffFlow(browser, baseUrl) {
  const context = await browser.newContext({
    viewport: { width: 1296, height: 900 },
  });
  const page = await context.newPage();
  const errors = trackErrors(page);
  await page.goto(baseUrl + '/docs/ai-diff', { waitUntil: 'domcontentloaded' });
  const root = page.locator('[data-example="ai-diff"]');
  await root.locator('[contenteditable="true"]').waitFor();
  const panel = root.locator('[data-suggestion-panel]');
  await verifyGeneratedMarkers(page, root, panel);
  await verifyItemResolution(page, root, panel);
  await verifyPendingExports(page, root);
  await verifyAcceptAllAndHistory(page, root, panel);
  await verifyRejectAllRun(page, root, panel, baseUrl);
  assert(errors.length === 0, 'diff console errors: ' + errors.join('; '));
  await context.close();
}
