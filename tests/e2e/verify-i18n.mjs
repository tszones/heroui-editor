import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { verifyI18nBehavior } from './i18n-behavior.mjs';
import { verifyI18nRoutes } from './i18n-routes.mjs';
import { captureI18nShots } from './i18n-screenshots.mjs';
import { launchBrowser } from './support.mjs';

const args = Object.fromEntries(
  process.argv.slice(2).map((arg) => {
    const [key, value] = arg.replace(/^--/, '').split('=');
    return [key, value ?? 'true'];
  })
);
const baseUrl =
  args['base-url'] ?? process.env.BASE_URL ?? 'http://127.0.0.1:5373';
const outputDir = fileURLToPath(
  new URL(args.out ?? '../../artifacts/i18n/', import.meta.url)
);
mkdirSync(outputDir, { recursive: true });

const browser = await launchBrowser();
try {
  await verifyI18nRoutes(browser, baseUrl);
  await verifyI18nBehavior(browser, baseUrl);
  await captureI18nShots(baseUrl, outputDir);
  process.stdout.write(
    'Verified en/zh-CN routes, search, language switch, theme matrix and screenshots in ' +
      outputDir +
      '\n'
  );
} finally {
  await browser.close();
}
