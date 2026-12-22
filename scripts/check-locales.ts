import { checkLocales, formatLocaleReport } from './locale-check.ts';

// Lists the labels each shipped language still shows in English. A mistake
// fails; a missing translation fails only with --strict.
const strict = process.argv.includes('--strict');
const reports = await checkLocales();
process.stdout.write(`${formatLocaleReport(reports)}\n`);
if (
  reports.some(
    ({ problems, untranslated }) =>
      problems.length > 0 || (strict && untranslated.length > 0)
  )
)
  process.exitCode = 1;
