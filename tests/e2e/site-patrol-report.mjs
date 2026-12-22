import { readFileSync } from 'node:fs';

/** Hashed asset names and pixel counts change per build; the problem does not. */
export function issueKey(result, [kind, detail]) {
  const stable = detail
    .split('\n')[0]
    .replace(/-[\w-]{8}\.(js|css|woff2?)/g, '.$1')
    .replace(/\d+(\.\d+)?(ms|px)/g, 'N$2')
    .replace(/: [\d ]+$/, '')
    .slice(0, 160);
  return [result.name, kind, stable].join(' | ');
}

function keysOf(report) {
  return new Map(
    report.results.flatMap((result) =>
      result.issues.map((issue) => [issueKey(result, issue), issue[1]])
    )
  );
}

export function compareReports(current, baselinePath) {
  const now = keysOf(current);
  const before = baselinePath
    ? keysOf(JSON.parse(readFileSync(baselinePath, 'utf8')))
    : new Map();
  return {
    added: [...now.keys()].filter((key) => !before.has(key)),
    known: [...now.keys()].filter((key) => before.has(key)),
    fixed: [...before.keys()].filter((key) => !now.has(key)),
  };
}

export function printSummary(report, diff) {
  const flaky = report.results.filter((result) => result.retried);
  const lines = [
    `${report.origin}: ${report.results.length} checks in ${report.seconds}s`,
    ...diff.added.map((key) => `  NEW    ${key}`),
    ...diff.known.map((key) => `  KNOWN  ${key}`),
    ...diff.fixed.map((key) => `  FIXED  ${key}`),
    ...flaky.map((r) => `  RETRY  ${r.name}: ${r.firstIssues.join('; ')}`),
    diff.added.length ? `FAILED: ${diff.added.length} new` : 'PASSED',
  ];
  process.stdout.write(lines.join('\n') + '\n');
}
