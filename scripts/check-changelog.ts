import {
  checkChangelog,
  formatChangelogReport,
} from '../site/lib/changelog-page.ts';

// Lists the changelog entries the Chinese page still shows in English. They
// fail only with --strict, so a release never waits for a translation.
const report = checkChangelog();
process.stdout.write(`${formatChangelogReport(report)}\n`);
if (
  report.wrongCode.length > 0 ||
  (process.argv.includes('--strict') &&
    report.untranslated.length + report.unused.length > 0)
)
  process.exitCode = 1;
