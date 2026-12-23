import { expect, test } from 'bun:test';
import { headerRules, headersFor } from './support/static-headers.ts';

test('/r/* responses allow cross-origin reads without weakening other routes', () => {
  for (const path of ['/r/registry.json', '/r/basic-editor.json']) {
    const headers = headersFor(path);
    expect(headers.get('Access-Control-Allow-Origin')).toBe('*');
    expect(headers.get('Content-Security-Policy')).toContain(
      "frame-ancestors 'self'"
    );
  }
  for (const path of ['/', '/docs/introduction', '/examples/basic-editor'])
    expect(headersFor(path).has('Access-Control-Allow-Origin')).toBe(false);
});

test('_headers stays below the Cloudflare 100-rule limit', () => {
  const rules = headerRules();
  // Leave headroom below Cloudflare Workers Static Assets' 100-rule ceiling.
  expect(rules.size).toBeLessThanOrEqual(60);
  expect(rules.size).toBeLessThanOrEqual(100);
  for (const [pattern, lines] of rules) {
    expect(pattern).not.toMatch(/^\/docs\/\*$/);
    for (const line of [pattern, ...lines])
      expect(line.length).toBeLessThan(2000);
  }
});

test('every static response carries the site-wide headers once', () => {
  const rules = headerRules();
  const names = (rules.get('/*') ?? []).map((line) => line.split(':')[0]);
  expect(names).toContain('Strict-Transport-Security');
  for (const path of ['/', '/cli', '/zh-CN/login', '/docs/introduction']) {
    const headers = headersFor(path);
    const csp = headers.get('Content-Security-Policy');
    expect(csp).toContain("frame-ancestors 'self'");
    expect(csp).toContain("base-uri 'self'");
    // The footer signup form posts cross-origin to the newsletter list.
    expect(csp).toContain("form-action 'self' https://lists.tszones.com");
    expect(csp).toContain("object-src 'none'");
    expect(headers.get('X-Content-Type-Options')).toBe('nosniff');
  }
  // Cloudflare joins repeated headers with a comma.
  for (const [pattern, lines] of rules)
    if (pattern !== '/*')
      for (const line of lines) expect(names).not.toContain(line.split(':')[0]);
});

test('only files with a hash in their name are cached for long', () => {
  expect(headersFor('/assets/index-BbviJpr8.js').get('Cache-Control')).toBe(
    'public, max-age=31536000, immutable'
  );
  for (const path of ['/', '/docs/blocks', '/404', '/share/home-en.png'])
    expect(headersFor(path).has('Cache-Control')).toBe(false);
});

test('static agent resources declare exact Content-Type and nosniff', () => {
  for (const path of [
    '/docs/introduction.md',
    '/zh-CN/docs/blocks.md',
    '/examples/basic-editor.md',
    '/blocks/click-to-edit.md',
    '/skills/heroui-editor/SKILL.md',
  ]) {
    expect(headersFor(path).get('Content-Type')).toBe(
      'text/markdown; charset=utf-8'
    );
    expect(headersFor(path).get('X-Content-Type-Options')).toBe('nosniff');
  }
  for (const path of ['/llms.txt', '/llms-full.txt', '/robots.txt']) {
    expect(headersFor(path).get('Content-Type')).toBe(
      'text/plain; charset=utf-8'
    );
    expect(headersFor(path).get('X-Content-Type-Options')).toBe('nosniff');
  }
  for (const path of [
    '/r/registry.json',
    '/.well-known/agent-skills/index.json',
  ]) {
    expect(headersFor(path).get('Content-Type')).toBe(
      'application/json; charset=utf-8'
    );
    expect(headersFor(path).get('X-Content-Type-Options')).toBe('nosniff');
  }
  expect(headersFor('/sitemap.xml').get('Content-Type')).toBe(
    'application/xml; charset=utf-8'
  );
  // Extension rules must not turn HTML routes into Markdown responses.
  for (const path of ['/docs/introduction', '/zh-CN/docs/blocks', '/']) {
    expect(headersFor(path).get('Content-Type')).toBeUndefined();
  }
});
