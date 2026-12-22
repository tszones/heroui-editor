/** Checks the languages the package ships against the English labels. */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  defaultEditorMessages,
  type EditorMessagesOverride,
} from '../src/editor-messages.tsx';

const root = join(import.meta.dirname, '..');

type Groups = { [group: string]: { [key: string]: string } };

export type LocaleReport = {
  locale: string;
  /** Labels that show English until somebody translates them. */
  untranslated: string[];
  /** Mistakes that would show a wrong label. */
  problems: string[];
};

/** Every `./locales/*` entry of the package with the language it exports. */
export async function shippedLocales(): Promise<
  { tag: string; messages: EditorMessagesOverride }[]
> {
  const manifest = JSON.parse(
    readFileSync(join(root, 'package.json'), 'utf8')
  ) as { exports: Record<string, { import: string }> };
  const entries = Object.entries(manifest.exports);
  return Promise.all(
    entries
      .filter(([key]) => key.startsWith('./locales/'))
      .map(async ([key, entry]) => {
        const exported = Object.values(await import(join(root, entry.import)));
        if (exported.length !== 1)
          throw new Error(`${entry.import} must export one language`);
        return {
          tag: key.slice('./locales/'.length),
          messages: exported[0] as EditorMessagesOverride,
        };
      })
  );
}

/** Language files without an entry in package.json, so nobody can import them. */
export function unlistedLocaleFiles(tags: readonly string[]): string[] {
  const known = new Set(tags.map((tag) => tag.toLowerCase()));
  return readdirSync(join(root, 'src/locales')).filter((file) => {
    const name = file.replace(/\.ts$/, '');
    return !known.has(name) && !known.has(name.replace(/-[a-z]+$/, ''));
  });
}

/** English gives a bare noun and the editor adds the number in front. */
const counted = new Set([
  'writing.words',
  'writing.characters',
  'suggestions.pending',
]);

const placeholders = (text: string) =>
  [...new Set([...text.matchAll(/\{(\w+)[},]/g)].map(([, name]) => name))]
    .sort()
    .join(', ');

/** Plural forms a label must have. Romance `many` is only for millions. */
function missingForms(text: string, locale: string): string[] {
  if (!text.includes(', plural,')) return [];
  const { pluralCategories } = new Intl.PluralRules(locale).resolvedOptions();
  const romance = /^(es|fr|it|pt|ca)\b/.test(locale);
  return pluralCategories.filter(
    (form) =>
      !(romance && form === 'many') &&
      !new RegExp(`(^|[\\s,])${form} \\{`).test(text)
  );
}

function checkLabel(
  key: string,
  english: string,
  text: string,
  locale: string
): string[] {
  const problems: string[] = [];
  if (!text.trim()) problems.push(`${key} is empty`);
  const needed = placeholders(english);
  const used = placeholders(text);
  if (used !== needed && !(counted.has(key) && used === 'count'))
    problems.push(`${key} needs {${needed}}, has {${used}}`);
  const forms = missingForms(text, locale);
  if (forms.length)
    problems.push(`${key} has no plural form for ${forms.join(', ')}`);
  return problems;
}

function checkTag(tag: string, locale: string | undefined): string[] {
  if (locale !== tag) return [`locale is "${locale}", the entry is "${tag}"`];
  return Intl.getCanonicalLocales(tag)[0] === tag
    ? []
    : [`"${tag}" is not a canonical language tag`];
}

export function checkLocale(
  tag: string,
  messages: EditorMessagesOverride
): LocaleReport {
  const { locale, ...groups } = messages;
  const english: Groups = Object.fromEntries(
    Object.entries(defaultEditorMessages).map(([group, labels]) => [
      group,
      { ...labels },
    ])
  );
  const translated = groups as Groups;
  const problems = checkTag(tag, locale);
  const untranslated: string[] = [];
  for (const [group, labels] of Object.entries(english)) {
    for (const [key, label] of Object.entries(labels)) {
      const text = translated[group]?.[key];
      if (text === undefined) untranslated.push(`${group}.${key}`);
      else problems.push(...checkLabel(`${group}.${key}`, label, text, tag));
    }
  }
  for (const [group, labels] of Object.entries(translated))
    for (const key of Object.keys(labels))
      if (english[group]?.[key] === undefined)
        problems.push(`${group}.${key} is not an editor label`);
  return { locale: tag, untranslated, problems };
}

export async function checkLocales(): Promise<LocaleReport[]> {
  const shipped = await shippedLocales();
  const unlisted = unlistedLocaleFiles(shipped.map(({ tag }) => tag));
  if (unlisted.length)
    throw new Error(`No package entry for ${unlisted.join(', ')}`);
  return shipped.map(({ tag, messages }) => checkLocale(tag, messages));
}

/** One line per language, then the labels that still show English. */
export function formatLocaleReport(reports: readonly LocaleReport[]): string {
  return reports
    .flatMap(({ locale, untranslated, problems }) => [
      `${locale}: ${untranslated.length || 'nothing'} untranslated`,
      ...untranslated.map((key) => `  ${key} shows English`),
      ...problems.map((problem) => `  wrong: ${problem}`),
    ])
    .join('\n');
}
