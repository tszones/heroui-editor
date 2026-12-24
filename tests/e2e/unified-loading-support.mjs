import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { assert, trackErrors } from './support.mjs';

export const REPORT = { base: '', checks: [], screenshots: [], errors: [] };

export const forbiddenVisible = [
  'Loading…',
  'Loading playground…',
  'Signing in…',
  'Creating account…',
  'Redirecting…',
  'Preparing download…',
  'Uploading…',
  'Preparing document output…',
  '正在加载…',
  '正在加载 Playground…',
  '正在登录…',
  '正在创建账号…',
  '正在跳转…',
  '正在准备下载…',
  '上传中…',
  '正在生成文档输出…',
];

export const sampleOrder = {
  orderId: 'e2e-order-available',
  version: '0.3.0',
  terms: 'blocks-pro-commercial-1',
  cents: 2900,
  currency: 'usd',
  status: 'available',
  createdAt: '2026-12-16T10:00:00.000Z',
};

export const pixelPng = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9ZQmcAAAAASUVORK5CYII=',
  'base64'
);

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function check(name, ok, detail = '') {
  REPORT.checks.push({ name, ok: Boolean(ok), detail: String(detail) });
  if (!ok) throw new Error(`${name}: ${detail}`);
}

export async function shot(page, outputDir, name) {
  const path = join(outputDir, `${name}.jpg`);
  await page.screenshot({ path, type: 'jpeg', quality: 80 });
  REPORT.screenshots.push(`${name}.jpg`);
}

export async function visibleText(page) {
  return page.evaluate(() => {
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT
    );
    let text = '';
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const el = node.parentElement;
      if (!el) continue;
      if (el.closest('script,style,noscript,.sr-only,[hidden]')) continue;
      const style = getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') continue;
      if (style.opacity === '0' || el.getClientRects().length === 0) continue;
      const value = node.textContent?.trim();
      if (value) text += `${value} `;
    }
    return text;
  });
}

export async function assertNoVisibleCopy(page, label) {
  const text = await visibleText(page);
  for (const phrase of forbiddenVisible) {
    assert(
      !text.includes(phrase),
      `${label} exposes visible loading copy: ${phrase}`
    );
  }
  return text;
}

export async function assertSpinnerVisible(scope, label) {
  const spinner = scope.locator('[data-slot="spinner"]:visible').first();
  await spinner.waitFor({ timeout: 8000 });
  const box = await spinner.boundingBox();
  assert(
    Boolean(box && box.width >= 12 && box.height >= 12),
    `${label} spinner box`
  );
  return spinner;
}

export async function assertSkeletonVisible(scope, label) {
  const skeleton = scope.locator('.docs-loading-lines:visible').first();
  await skeleton.waitFor({ timeout: 8000 });
  assert(
    (await scope.locator('.docs-loading-lines').count()) === 1,
    `${label} has exactly one skeleton`
  );
  const box = await skeleton.boundingBox();
  assert(
    Boolean(box && box.width > 0 && box.height > 0),
    `${label} skeleton box`
  );
  assert(
    (await skeleton.locator(':scope > span').count()) === 3,
    `${label} keeps three placeholder lines`
  );
  assert(
    (await scope.locator('[data-slot="spinner"]').count()) === 0,
    `${label} has no spinner alongside the skeleton`
  );
  return skeleton;
}

export async function newThemePage(browser, preset, mode, options = {}) {
  const context = await browser.newContext({
    viewport: options.viewport ?? { width: 1296, height: 900 },
    reducedMotion: options.reducedMotion ?? 'no-preference',
  });
  await context.addInitScript(
    ({ preset, mode, locale }) => {
      localStorage.setItem(
        'heroui-editor-theme',
        JSON.stringify({ preset, mode })
      );
      if (locale) localStorage.setItem('heroui-editor-locale', locale);
    },
    { preset, mode, locale: options.locale ?? null }
  );
  const page = await context.newPage();
  const errors = trackErrors(page);
  return { context, page, errors };
}

export async function closeContext(context, errors, label) {
  assert(errors.length === 0, `${label} console errors: ${errors.join(' ; ')}`);
  await context.close();
}

export async function installReviewLoadingProbe(page) {
  await page.addInitScript(() => {
    window.__reviewLoadingSeen = false;
    window.__reviewLoadingText = '';
    const record = (node) => {
      if (window.__reviewLoadingSeen || !node || node.nodeType !== 1) return;
      const grid = node.matches?.('.playground-review-grid')
        ? node
        : (node.closest?.('.playground-review-grid') ??
          node.parentElement?.closest?.('.playground-review-grid'));
      if (!grid || !grid.querySelector('[data-slot="spinner"]')) return;
      window.__reviewLoadingSeen = true;
      const clone = grid.cloneNode(true);
      for (const hidden of clone.querySelectorAll('.sr-only')) hidden.remove();
      window.__reviewLoadingText = clone.textContent.trim();
    };
    const appendChild = Node.prototype.appendChild;
    Node.prototype.appendChild = function (node) {
      const result = appendChild.call(this, node);
      record(node);
      return result;
    };
    const insertBefore = Node.prototype.insertBefore;
    Node.prototype.insertBefore = function (node, reference) {
      const result = insertBefore.call(this, node, reference);
      record(node);
      return result;
    };
  });
}

export function writeReport(outputDir, base) {
  const passed = REPORT.checks.filter((item) => item.ok).length;
  const report = {
    ...REPORT,
    summary: { passed, total: REPORT.checks.length },
  };
  writeFileSync(
    join(outputDir, 'report.json'),
    JSON.stringify(report, null, 2)
  );
  const lines = [
    '# Unified loading verification',
    '',
    `Base: ${base}`,
    `Checks: ${passed} / ${REPORT.checks.length} passed`,
    `Screenshots: ${REPORT.screenshots.length}`,
    '',
    ...REPORT.checks.map(
      (item) =>
        `- ${item.ok ? 'PASS' : 'FAIL'} — ${item.name}${item.detail ? ` (${item.detail})` : ''}`
    ),
    '',
  ];
  writeFileSync(join(outputDir, 'REPORT.md'), lines.join('\n'));
  process.stdout.write(
    `Verified unified loading states; ${passed}/${REPORT.checks.length} checks, ${REPORT.screenshots.length} screenshots in ${outputDir}\n`
  );
}
