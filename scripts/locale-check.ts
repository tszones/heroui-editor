/** Checks the languages the package ships against the English labels. */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  defaultEditorMessages,
  type EditorMessagesOverride,
} from '../src/editor-messages.tsx';
import { emojiItems } from '../src/emoji-data.ts';
import type { EmojiNames } from '../src/emoji-names.ts';
import { emojiNames as ar } from '../src/locales/ar-emoji.ts';
import { emojiNames as de } from '../src/locales/de-emoji.ts';
import { emojiNames as es } from '../src/locales/es-emoji.ts';
import { emojiNames as fr } from '../src/locales/fr-emoji.ts';
import { emojiNames as ja } from '../src/locales/ja-emoji.ts';
import { emojiNames as ko } from '../src/locales/ko-emoji.ts';
import { emojiNames as pt } from '../src/locales/pt-br-emoji.ts';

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

/**
 * Labels the editor fills with `formatMessage`. Any other label may be in a
 * copied component that only swaps `{count}`, and a plural would be on screen
 * as it is written. Add a label here when its code can fill a plural.
 */
const takesPlural = new Set([
  ...counted,
  'writing.blocksSelected',
  'announcements.blocksDeleted',
  'find.moreMatches',
  'comments.moreReplies',
]);

const plural = /\{(\w+), plural,(?:\s*(?:=\d+|\w+) \{[^{}]*\})+\s*\}/g;

/** What is left once a label has a number: `{count} lines`. */
const withoutPlural = (text: string) =>
  text.replace(plural, (whole, name: string) => {
    const other = /other \{([^{}]*)\}/.exec(whole)?.[1] ?? '';
    return other.replaceAll('#', `{${name}}`);
  });

/** Every placeholder, as often as it is there. */
const placeholders = (text: string) =>
  [...withoutPlural(text).matchAll(/\{(\w+)\}/g)]
    .map(([, name]) => name)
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
  if (/[{}]/.test(withoutPlural(text).replace(/\{\w+\}/g, '')))
    problems.push(`${key} has a brace that nothing fills`);
  if (text.includes(', plural,') && !takesPlural.has(key))
    problems.push(`${key} is filled without plurals, write it without one`);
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

/** Names that are downloaded later are not in the language file itself. */
const later: Record<string, EmojiNames> = {
  ar,
  de,
  es,
  fr,
  ja,
  ko,
  'pt-BR': pt,
};
const namesOf = (tag: string): EmojiNames | undefined => later[tag];

/** The English names are part of the emoji, not labels. */
function checkEmoji(names: EditorMessagesOverride['emojiNames'] = {}) {
  const known = emojiItems.map(({ id }) => id);
  return {
    untranslated: known.every((id) => !names[id])
      ? ['emojiNames']
      : known.filter((id) => !names[id]).map((id) => `emojiNames.${id}`),
    problems: Object.keys(names)
      .filter((id) => !known.includes(id))
      .map((id) => `emojiNames.${id} is not in the emoji menu`),
  };
}

export function checkLocale(
  tag: string,
  messages: EditorMessagesOverride
): LocaleReport {
  const { locale, emojiNames = namesOf(tag), ...groups } = messages;
  const english: Groups = Object.fromEntries(
    Object.entries(defaultEditorMessages).map(([group, labels]) => [
      group,
      { ...labels },
    ])
  );
  const translated = groups as Groups;
  const { problems, untranslated } = checkEmoji(emojiNames);
  problems.unshift(...checkTag(tag, locale));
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
