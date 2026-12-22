import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { verifyChecklistCompositionFlow } from './checklist-composition-flow.mjs';
import { verifyChecklistFlow } from './checklist-flow.mjs';
import { verifyCommentsFlow } from './comments-flow.mjs';
import { verifyDiffFlow } from './diff-flow.mjs';
import { captureDocsCopyShots, verifyDocsCopyFlow } from './docs-copy-flow.mjs';
import { verifyFloatingToolbarPositionFlow } from './floating-toolbar-position-flow.mjs';
import { verifyResidualControlsFlow } from './residual-controls-flow.mjs';
import {
  captureCommentsShots,
  captureDiffShots,
  capturePageShots,
  captureThemeShots,
} from './screenshots.mjs';
import { verifySectionMenuFlow } from './section-menu-flow.mjs';
import { launchBrowser } from './support.mjs';
import { verifyThemeSwitcherFlow } from './theme-flow.mjs';
import { verifyToolbarFlow } from './toolbar-flow.mjs';

const args = Object.fromEntries(
  process.argv.slice(2).map((arg) => {
    const [key, value] = arg.replace(/^--/, '').split('=');
    return [key, value ?? 'true'];
  })
);
const baseUrl =
  args['base-url'] ?? process.env.BASE_URL ?? 'http://127.0.0.1:5274';
const outputDir = fileURLToPath(
  new URL(args.out ?? '../../artifacts/comments-diff/', import.meta.url)
);
const themeOutputDir = fileURLToPath(
  new URL(
    args['theme-out'] ?? '../../../../artifacts/heroui-theme/verify/',
    import.meta.url
  )
);
mkdirSync(outputDir, { recursive: true });
mkdirSync(themeOutputDir, { recursive: true });

const browser = await launchBrowser();
try {
  await verifyDocsCopyFlow(browser, baseUrl);
  await verifyToolbarFlow(browser, baseUrl);
  await verifyChecklistFlow(browser, baseUrl);
  await verifyChecklistCompositionFlow(browser, baseUrl);
  await verifyCommentsFlow(browser, baseUrl);
  await verifyFloatingToolbarPositionFlow(browser, baseUrl, outputDir);
  await verifyDiffFlow(browser, baseUrl);
  await verifyThemeSwitcherFlow(browser, baseUrl);
  await verifySectionMenuFlow(browser, baseUrl);
  await verifyResidualControlsFlow(browser, baseUrl);
  await captureDocsCopyShots(browser, baseUrl, outputDir);
  await captureCommentsShots(browser, baseUrl, outputDir);
  await captureDiffShots(browser, baseUrl, outputDir);
  await captureThemeShots(browser, baseUrl, themeOutputDir);
  await capturePageShots(browser, baseUrl, themeOutputDir);
  process.stdout.write(
    'Verified docs copy, toolbar, comments, suggestions, theme switcher and screenshot matrices in ' +
      outputDir +
      ' and ' +
      themeOutputDir +
      '\n'
  );
} finally {
  await browser.close();
}
