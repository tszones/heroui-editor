/**
 * Isolated Chrome verification for the /themes Design System editor.
 * Run after `bun run build`: `bun run verify:themes`.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { createContext, type Result } from './verify-design-system/helpers.ts';
import { verifyCheckboxes } from './verify-themes-editor/checkbox.ts';
import { verifyContrast } from './verify-themes-editor/contrast.ts';
import { verifyDesktopSuite } from './verify-themes-editor/desktop.ts';
import { verifyNoFlash } from './verify-themes-editor/flash.ts';
import { verifyImportExportSuite } from './verify-themes-editor/import-export.ts';
import { verifyLayout } from './verify-themes-editor/layout.ts';
import { verifyLocalizationAndMobile } from './verify-themes-editor/localization.ts';
import { verifyStage } from './verify-themes-editor/stage.ts';
import { base } from './verify-themes-editor/support.ts';
import { verifyThemeEntry } from './verify-themes-editor/theme-entry.ts';
import { verifyThemeCompatibility } from './verify-themes-editor/themes-compat.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function writeReport(artifacts: string, results: Result[]): number {
  const passed = results.filter((result) => result.ok).length;
  const failed = results.length - passed;
  writeFileSync(
    join(artifacts, 'report.json'),
    JSON.stringify(
      {
        checkedAt: new Date().toISOString(),
        url: base,
        passed,
        failed,
        results,
      },
      null,
      2
    )
  );
  const lines = [
    '# Themes editor verification',
    '',
    `Passed: ${passed} / ${results.length}`,
    '',
    ...results.map(
      (result) =>
        `- ${result.ok ? 'PASS' : 'FAIL'} — ${result.name}${result.value ? ` (\`${result.value}\`)` : ''}`
    ),
    '',
  ];
  writeFileSync(join(artifacts, 'report.md'), lines.join('\n'));
  return failed;
}

const artifacts = join(root, '../../artifacts/themes-editor');
mkdirSync(artifacts, { recursive: true });
const ctx = createContext(artifacts);
const server = process.env.THEMES_URL
  ? null
  : await preview({
      configFile: join(root, 'vite.config.ts'),
      preview: { host: '127.0.0.1', port: 5275, strictPort: true },
    });
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome',
  headless: true,
  // Classic scrollbars take width, which is what overflow checks need.
  ignoreDefaultArgs: ['--hide-scrollbars'],
});

try {
  // Counts single frames, so nothing else may compete for the machine.
  await verifyNoFlash(browser, ctx);
  // Each suite has its own browser context, so they can share the wait.
  const suites = [
    verifyDesktopSuite,
    verifyThemeEntry,
    verifyImportExportSuite,
    verifyThemeCompatibility,
    verifyLocalizationAndMobile,
    verifyStage,
    verifyLayout,
    verifyCheckboxes,
    verifyContrast,
  ];
  await Promise.all(suites.map((suite) => suite(browser, ctx)));
} finally {
  await browser.close();
  if (server)
    await new Promise<void>((resolve) =>
      server.httpServer.close(() => resolve())
    );
}

const failed = writeReport(artifacts, ctx.results);
process.stdout.write(
  `Themes editor verification: ${ctx.results.length - failed}/${ctx.results.length} checks passed\n`
);
if (failed > 0) process.exit(1);
