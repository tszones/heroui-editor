import type { Plugin } from 'vite';
import { locales } from '../i18n/config.ts';
import { messages } from '../i18n/messages/index.ts';
import { legalMessages } from '../i18n/messages/legal.ts';
import { proMessages } from '../i18n/messages/pro.ts';

type Value = string | boolean | readonly Value[] | { [key: string]: Value };

function compare(
  path: string,
  expected: Value,
  actual: Value,
  errors: string[]
): void {
  if (typeof expected === 'boolean' || typeof actual === 'boolean') {
    if (expected !== actual) errors.push(`${path}: expected ${expected}`);
    return;
  }
  if (typeof expected === 'string') {
    if (typeof actual !== 'string' || actual.trim().length === 0)
      errors.push(`${path}: missing or empty string`);
    return;
  }
  if (Array.isArray(expected)) {
    if (!Array.isArray(actual)) {
      errors.push(`${path}: expected an array`);
      return;
    }
    if (actual.length !== expected.length)
      errors.push(
        `${path}: expected ${expected.length} items, found ${actual.length}`
      );
    const length = Math.min(expected.length, actual.length);
    for (let index = 0; index < length; index += 1)
      compare(
        `${path}[${index}]`,
        expected[index] as Value,
        actual[index] as Value,
        errors
      );
    return;
  }
  if (typeof actual !== 'object' || actual === null || Array.isArray(actual)) {
    errors.push(`${path}: expected an object`);
    return;
  }
  const expectedObject = expected as Record<string, Value>;
  const actualObject = actual as Record<string, Value>;
  const expectedKeys = Object.keys(expectedObject).sort();
  const actualKeys = Object.keys(actualObject).sort();
  for (const key of expectedKeys) {
    if (!(key in actualObject)) errors.push(`${path}.${key}: missing key`);
  }
  for (const key of actualKeys) {
    if (!(key in expectedObject)) errors.push(`${path}.${key}: unexpected key`);
  }
  for (const key of expectedKeys) {
    if (key in actualObject)
      compare(
        path ? `${path}.${key}` : key,
        expectedObject[key] as Value,
        actualObject[key] as Value,
        errors
      );
  }
}

/** Throws when any non-default locale differs from the English key structure. */
export function assertMessageParity(): void {
  const errors: string[] = [];
  for (const locale of locales) {
    if (locale === 'en') continue;
    compare('messages', messages.en, messages[locale], errors);
    compare('legal', legalMessages.en, legalMessages[locale], errors);
    compare('pro', proMessages.en, proMessages[locale], errors);
  }
  if (errors.length > 0)
    throw new Error(
      `Locale message parity failed:\n${errors.slice(0, 20).join('\n')}`
    );
}

export function i18nCheckPlugin(): Plugin {
  return {
    name: 'editor-i18n-check',
    buildStart() {
      assertMessageParity();
    },
  };
}
