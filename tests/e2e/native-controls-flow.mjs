import { writeFileSync } from 'node:fs';
import { verifyComments } from './native-controls-comments.mjs';
import {
  verifySlashInteractions,
  verifySlashScroll,
  verifySlashThemeMatrix,
} from './native-controls-slash.mjs';
import { verifySuggestionAndFloatingToolbar } from './native-controls-suggestion.mjs';
import {
  baseUrl,
  LOCALES,
  outputDir,
  SIZES,
} from './native-controls-support.mjs';
import { launchBrowser } from './support.mjs';

const browser = await launchBrowser();
const report = [];
try {
  for (const locale of LOCALES) {
    for (const size of SIZES) {
      await verifySlashInteractions(browser, locale, size, report);
      await verifySuggestionAndFloatingToolbar(browser, locale, size, report);
      await verifyComments(browser, locale, size, report);
    }
  }
  await verifySlashScroll(browser, report);
  await verifySlashThemeMatrix(browser, report);
  writeFileSync(
    `${outputDir}results.json`,
    JSON.stringify({ baseUrl, cases: report }, null, 2)
  );
  process.stdout.write(
    `Passed ${report.length} native-control editor E2E cases; artifacts in ${outputDir}\n`
  );
} finally {
  await browser.close();
}
