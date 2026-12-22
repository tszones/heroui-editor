import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { apiModel } from '../scripts/generate-api.ts';
import { type Locale, locales } from '../site/i18n/config.ts';
import { messages } from '../site/i18n/messages/index.ts';
import { examplesOn } from '../site/lib/api-examples.ts';
import { apiPageNames } from '../site/lib/api-pages.ts';
import {
  apiModelFile,
  apiReference,
  componentOf,
  readModel,
  renamedNames,
} from '../site/lib/api-reference.ts';
import {
  apiWords,
  entryText,
  memberDefault,
  memberDescription,
  usedKeys,
} from '../site/lib/api-text.ts';
import type { ApiEntry } from '../site/lib/api-types.ts';
import { docSource } from '../site/lib/recipe-files.ts';

const model = readModel();
const current = [...model.values()].filter(
  ({ deprecated }) => deprecated === undefined
);
/** `FindPanelProps` is described by the table of `FindPanel`. */
const described = current.filter(({ name }) => !componentOf(name, model));
const examples = apiPageNames.flatMap((page) =>
  examplesOn(page).map((example) => ({ page, ...example }))
);

const members = (entry: ApiEntry) =>
  (entry.members ?? []).filter(({ deprecated }) => deprecated === undefined);

const linesByName = (text: string) =>
  new Map(
    text
      .trim()
      .split('\n')
      .map((line) => [(JSON.parse(line) as ApiEntry).name, line])
  );

describe('API reference', () => {
  test('matches the type definitions: after a change, `bun run api`', () => {
    const now = linesByName(apiModel());
    const saved = linesByName(readFileSync(apiModelFile, 'utf8'));
    const names = [...new Set([...now.keys(), ...saved.keys()])];
    expect(names.filter((name) => now.get(name) !== saved.get(name))).toEqual(
      []
    );
  }, 120_000);

  test('every public name has one example', () => {
    const shown = examples.flatMap(({ names }) => names);
    expect(
      current.map(({ name }) => name).filter((name) => !shown.includes(name))
    ).toEqual([]);
    expect(shown.filter((name, at) => shown.indexOf(name) !== at)).toEqual([]);
  });

  test('an example uses the name it is for', () => {
    const unused = examples.filter(
      ({ names, code }) => !code.includes(names[0])
    );
    expect(unused.map(({ names }) => names[0])).toEqual([]);
  });

  test.each([...locales])('nothing is left without words: %s', (locale) => {
    expect(
      described.flatMap((entry) => [
        ...(entryText(entry, locale) ? [] : [entry.name]),
        ...members(entry)
          .filter((member) => !memberDescription(entry, member, locale))
          .map((member) => `${entry.name}.${member.name}`),
      ])
    ).toEqual([]);
  });

  test('every optional prop says what happens without it', () => {
    expect(
      described
        .filter(({ kind }) => kind === 'component')
        .flatMap((entry) =>
          members(entry)
            .filter((member) => member.optional)
            .filter((member) => memberDefault(entry, member) === undefined)
            .map((member) => `${entry.name}.${member.name}`)
        )
    ).toEqual([]);
  });

  test('no words are left over from names that are gone', () => {
    const used = usedKeys([...model.values()]);
    for (const words of [apiWords.en, apiWords.zh, apiWords.defaults])
      expect(Object.keys(words).filter((key) => !used.has(key))).toEqual([]);
  });

  test('pages list every name and its members', () => {
    const pages = (locale: Locale) =>
      apiPageNames.map((page) => apiReference(page, locale)).join('\n\n');
    for (const locale of locales) {
      const text = pages(locale);
      const headings = [...text.matchAll(/^###? (.+)$/gm)].map(
        ([, name]) => name
      );
      const old = renamedNames(model);
      expect(headings.toSorted()).toEqual(
        [
          ...current.map(({ name }) => name),
          ...(old.length > 0 ? [messages[locale].apiReference.renamed] : []),
        ].toSorted()
      );
    }
  });
});

test.each([...locales])('the upgrade page has every old name: %s', (locale) => {
  const page = docSource(locale, 'upgrade-0-9');
  const names = renamedNames(model).map(([name]) => name.replace(/^.*\./, ''));
  expect(
    names.filter(
      (name) => !new RegExp(`(?<![\\w$])${RegExp.escape(name)}\\b`).test(page)
    )
  ).toEqual([]);
});
