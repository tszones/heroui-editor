import { expect, test } from 'bun:test';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { localizedPath } from './e2e/site-patrol-pages.mjs';
import { compareReports } from './e2e/site-patrol-report.mjs';
import { findFlash } from './e2e/site-patrol-theme.mjs';

test('a theme switch passes only when the new look stays on screen', () => {
  expect(findFlash([240, 240, 180, 90, 20, 20])).toBeNull();
  expect(findFlash([240, 120, 20, 20, 238, 20])).toContain('old theme');
  expect(findFlash([240, 240, 240])).toContain('did not change');
});

test('a baseline separates new problems from known and fixed ones', () => {
  const report = (...issues) => ({
    results: [{ name: '/ en desktop', issues }],
  });
  const directory = mkdtempSync(join(tmpdir(), 'patrol-test-'));
  const baseline = join(directory, 'report.json');
  try {
    writeFileSync(
      baseline,
      JSON.stringify(
        report(
          ['overflow', '16px: header'],
          ['http', '404 /assets/a-B1c2D3e4.js']
        )
      )
    );
    const result = compareReports(
      report(['overflow', '15px: header'], ['http', '404 /missing.png']),
      baseline
    );
    expect(result.known).toEqual(['/ en desktop | overflow | Npx: header']);
    expect(result.added).toEqual(['/ en desktop | http | 404 /missing.png']);
    expect(result.fixed).toEqual(['/ en desktop | http | 404 /assets/a.js']);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test('the home page has no trailing slash in Chinese', () => {
  expect(localizedPath({ prefix: '' }, '/')).toBe('/');
  expect(localizedPath({ prefix: '/zh-CN' }, '/')).toBe('/zh-CN');
  expect(localizedPath({ prefix: '/zh-CN' }, '/themes')).toBe('/zh-CN/themes');
});
