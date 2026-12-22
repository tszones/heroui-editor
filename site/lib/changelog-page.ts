import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';
import type { Locale } from '../i18n/config.ts';
import {
  type ChangelogUnit,
  changelogMarkdown,
  changelogUnits,
  releasedUnits,
} from './changelog.ts';

type Translations = Record<string, string>;

/** Where the page shows CHANGELOG.md. */
const placeholder = '<Changelog />';
const sourcePath = fileURLToPath(
  new URL('../../CHANGELOG.md', import.meta.url)
);
const translationPaths: Partial<Record<Locale, string>> = {
  'zh-CN': fileURLToPath(
    new URL('../i18n/changelog.zh-CN.json', import.meta.url)
  ),
};

function readTranslations(locale: Locale): Translations | undefined {
  const path = translationPaths[locale];
  if (path) return JSON.parse(readFileSync(path, 'utf8')) as Translations;
}

const readUnits = () => changelogUnits(readFileSync(sourcePath, 'utf8'));

/** Outside of code, MDX reads `<` as a tag and `{` as an expression. */
function escapeMdx(text: string) {
  return text
    .split(/(`+[^`]+`+)/)
    .map((part, index) => (index % 2 ? part : part.replace(/[<{}]/g, '\\$&')))
    .join('');
}

function mdxUnit(
  unit: ChangelogUnit,
  translations: Translations | undefined
): ChangelogUnit {
  if (unit.kind === 'version')
    return {
      kind: 'version',
      text: `${unit.text} \\{#v${unit.text.replaceAll('.', '-')}}`,
    };
  const translated = translations?.[unit.text];
  const english = translations && !translated;
  const text = escapeMdx(translated ?? unit.text);
  // Tags keep "Added" and "Fixed" of every version out of the contents list.
  if (unit.kind === 'section')
    return {
      kind: 'text',
      text: `<h3${english ? ' lang="en"' : ''}>${text}</h3>`,
    };
  return {
    kind: unit.kind,
    text: english ? `<span lang="en">${text}</span>` : text,
  };
}

/** MDX for the page. An entry without a translation stays in English. */
export function changelogMdx(
  locale: Locale,
  units = readUnits(),
  translations = readTranslations(locale)
): string {
  return changelogMarkdown(
    releasedUnits(units).map((unit) => mdxUnit(unit, translations))
  );
}

/** Plain Markdown for the `.md` page and llms-full.txt. */
export function changelogText(locale: Locale): string {
  const translations = readTranslations(locale);
  return changelogMarkdown(
    releasedUnits(readUnits()).map(({ kind, text }) => ({
      kind,
      text: translations?.[text] ?? text,
    }))
  );
}

const codeSpans = (text: string) =>
  [...new Set(text.match(/`[^`]+`/g))].sort().join(' ');

/** What the translation of the changelog still lacks, and what is left over. */
export function checkChangelog(
  units = readUnits(),
  translations = readTranslations('zh-CN') ?? {}
) {
  const entries = new Set(
    units.filter(({ kind }) => kind !== 'version').map(({ text }) => text)
  );
  return {
    untranslated: [...entries].filter((text) => !translations[text]),
    unused: Object.keys(translations).filter((text) => !entries.has(text)),
    /** A code name got lost or changed in the translation. */
    wrongCode: [...entries].filter(
      (text) =>
        translations[text] && codeSpans(text) !== codeSpans(translations[text])
    ),
  };
}

export function formatChangelogReport({
  untranslated,
  unused,
  wrongCode,
}: ReturnType<typeof checkChangelog>): string {
  const list = (title: string, entries: string[]) =>
    entries.length
      ? [`${title}: ${entries.length}`, ...entries.map((text) => `  ${text}`)]
      : [];
  const lines = [
    ...list('Changelog entries without Chinese', untranslated),
    ...list('Chinese for entries that are gone or reworded', unused),
    ...list('Chinese with other code names than the English', wrongCode),
  ];
  return lines.length
    ? [...lines, 'Edit site/i18n/changelog.zh-CN.json'].join('\n')
    : 'Changelog: every entry has Chinese';
}

/** Puts CHANGELOG.md into the page before the MDX loader reads it. */
export function changelogPlugin(): Plugin {
  return {
    name: 'editor-changelog',
    enforce: 'pre',
    transform(code, id) {
      const folder = id.match(/\/docs\/(?:([\w-]+)\/)?changelog\.mdx$/);
      if (!folder) return;
      const locale = (folder[1] ?? 'en') as Locale;
      this.addWatchFile(sourcePath);
      const translations = translationPaths[locale];
      if (translations) this.addWatchFile(translations);
      if (!code.includes(placeholder))
        throw new Error(`${id} needs a ${placeholder} line`);
      return {
        code: code.replace(placeholder, () => changelogMdx(locale)),
        map: null,
      };
    },
  };
}
