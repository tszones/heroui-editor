/**
 * Browser verification for the official HeroUI Design System compatibility.
 * Run after `bun run build`: `bun run verify:design-system`.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { verifyDefault } from './verify-design-system/default.ts';
import { verifyGlass } from './verify-design-system/glass.ts';
import { verifyHeader } from './verify-design-system/header.ts';
import { createContext, type Result } from './verify-design-system/helpers.ts';
import { verifyMobileAnd404 } from './verify-design-system/mobile.ts';
import {
  verifyRoutes,
  verifyThemeSwitcher,
} from './verify-design-system/routes.ts';
import { verifyOtherThemes } from './verify-design-system/themes.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const artifacts = join(root, '../../artifacts/design-system-compat');
const fixtureDefault = readFileSync(
  join(root, 'tests/fixtures/default-export.css'),
  'utf8'
);
const fixtureGlass = readFileSync(
  join(root, 'tests/fixtures/pro-glass-export.css'),
  'utf8'
);

function writeReport(ctx: ReturnType<typeof createContext>): number {
  const passed = ctx.results.filter((result: Result) => result.ok).length;
  const failed = ctx.results.length - passed;
  writeFileSync(
    join(artifacts, 'report.json'),
    JSON.stringify(
      {
        checkedAt: new Date().toISOString(),
        url: 'http://127.0.0.1:5274',
        passed,
        failed,
        results: ctx.results,
      },
      null,
      2
    )
  );
  const lines = [
    '# Design System compatibility verification',
    '',
    `Passed: ${passed} / ${ctx.results.length}`,
    '',
    ...ctx.results.map(
      (result) =>
        `- ${result.ok ? 'PASS' : 'FAIL'} — ${result.name}${result.value ? ` (\`${result.value}\`)` : ''}`
    ),
    '',
  ];
  writeFileSync(join(artifacts, 'report.md'), lines.join('\n'));
  return failed;
}

const ctx = createContext(artifacts);
const server = await preview({
  configFile: join(root, 'vite.config.ts'),
  preview: { host: '127.0.0.1', port: 5274, strictPort: true },
});
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome',
  headless: true,
});

try {
  await verifyDefault(browser, ctx, fixtureDefault);
  await verifyGlass(browser, ctx, fixtureGlass);
  await verifyOtherThemes(browser, ctx);
  await verifyRoutes(browser, ctx);
  await verifyThemeSwitcher(browser, ctx);
  await verifyHeader(browser, ctx, fixtureDefault, fixtureGlass);
  await verifyMobileAnd404(browser, ctx, fixtureGlass);
} finally {
  await browser.close();
  await new Promise<void>((resolve) =>
    server.httpServer.close(() => resolve())
  );
}

const failed = writeReport(ctx);
process.stdout.write(
  `Design System verification: ${ctx.results.length - failed}/${ctx.results.length} checks passed\n`
);
if (failed > 0) process.exit(1);
