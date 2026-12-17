import { launchBrowser } from './support.mjs';
import {
  verifyBaseline,
  verifyPropSwitch,
} from './table-hover-interactions.mjs';
import {
  captureMobileMatrix,
  captureThemeMatrix,
  captureWideTable,
  verifyBoundaries,
} from './table-hover-matrix.mjs';
import { saveReport } from './table-hover-support.mjs';

const report = { checks: [], screenshots: [], consoleErrors: [] };
const browser = await launchBrowser();
try {
  await verifyBaseline(browser, report);
  await verifyPropSwitch(browser, report);
  await verifyBoundaries(browser, report);
  await captureThemeMatrix(browser, report);
  await captureMobileMatrix(browser, report);
  await captureWideTable(browser, report);
  await saveReport(report);
  process.stdout.write(JSON.stringify(report) + '\n');
} finally {
  await browser.close();
}
