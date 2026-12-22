export type I18nIssue = {
  file: string;
  key: string;
  message: string;
};

export function compareLocaleValues(input: {
  file: string;
  expected: unknown;
  actual: unknown;
  key?: string;
}): I18nIssue[] {
  const issues: I18nIssue[] = [];
  walk(input.file, input.key ?? '', input.expected, input.actual, issues);
  return issues;
}

export function isLocaleRecord(
  value: unknown
): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function walk(
  file: string,
  key: string,
  expected: unknown,
  actual: unknown,
  issues: I18nIssue[]
): void {
  if (typeof expected === 'string') {
    if (typeof actual !== 'string' || actual.trim().length === 0)
      issues.push(issue(file, key, 'missing or empty string'));
    return;
  }
  if (Array.isArray(expected)) {
    walkArray(file, key, expected, actual, issues);
    return;
  }
  if (!isLocaleRecord(expected)) return;
  if (!isLocaleRecord(actual)) {
    issues.push(issue(file, key, 'expected an object'));
    return;
  }
  for (const child of Object.keys(expected)) {
    const childKey = joinKey(key, child);
    if (!(child in actual)) {
      issues.push(issue(file, childKey, 'missing key'));
      continue;
    }
    walk(file, childKey, expected[child], actual[child], issues);
  }
  for (const child of Object.keys(actual)) {
    if (child in expected) continue;
    issues.push(issue(file, joinKey(key, child), 'unexpected key'));
  }
}

function walkArray(
  file: string,
  key: string,
  expected: readonly unknown[],
  actual: unknown,
  issues: I18nIssue[]
): void {
  if (!Array.isArray(actual)) {
    issues.push(issue(file, key, 'expected an array'));
    return;
  }
  if (actual.length !== expected.length) {
    issues.push(
      issue(
        file,
        key,
        `expected ${expected.length} items, found ${actual.length}`
      )
    );
  }
  const length = Math.min(expected.length, actual.length);
  for (let index = 0; index < length; index += 1)
    walk(file, `${key}[${index}]`, expected[index], actual[index], issues);
}

function joinKey(key: string, child: string): string {
  return key ? `${key}.${child}` : child;
}

function issue(file: string, key: string, message: string): I18nIssue {
  return { file, key: key || '(root)', message };
}
