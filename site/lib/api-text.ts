import * as blockEditor from '../api/text/block-editor.ts';
import * as blockItems from '../api/text/block-items.ts';
import * as blockStyles from '../api/text/block-styles.ts';
import * as blockTools from '../api/text/block-tools.ts';
import * as blocks from '../api/text/blocks.ts';
import * as composer from '../api/text/composer.ts';
import * as content from '../api/text/content.ts';
import * as contents from '../api/text/contents.ts';
import * as docx from '../api/text/docx.ts';
import * as editor from '../api/text/editor.ts';
import * as editorWords from '../api/text/editor-words.ts';
import * as extend from '../api/text/extend.ts';
import * as files from '../api/text/files.ts';
import * as images from '../api/text/images.ts';
import * as inline from '../api/text/inline.ts';
import * as languages from '../api/text/languages.ts';
import * as lexical from '../api/text/lexical.ts';
import * as listNumbering from '../api/text/list-numbering.ts';
import * as menus from '../api/text/menus.ts';
import * as migrate from '../api/text/migrate.ts';
import * as nodes from '../api/text/nodes.ts';
import * as reader from '../api/text/reader.ts';
import * as review from '../api/text/review.ts';
import * as saveState from '../api/text/save-state.ts';
import * as shared from '../api/text/shared.ts';
import * as tables from '../api/text/tables.ts';
import * as text from '../api/text/text.ts';
import * as toolbars from '../api/text/toolbars.ts';
import * as triggerMenus from '../api/text/trigger-menus.ts';
import * as window from '../api/text/window.ts';
import type { Locale } from '../i18n/config.ts';
import type { ApiEntry, ApiMember } from './api-types.ts';

type Words = Record<string, string>;
type WordFile = { en: Words; zh: Words; defaults: Words };

const wordFiles: Record<string, WordFile> = {
  extend,
  files,
  images,
  inline,
  listNumbering,
  window,
  blockEditor,
  blockItems,
  blockStyles,
  blockTools,
  blocks,
  composer,
  content,
  contents,
  docx,
  editorWords,
  editor,
  lexical,
  menus,
  nodes,
  reader,
  review,
  shared,
  text,
  languages,
  migrate,
  saveState,
  tables,
  triggerMenus,
  toolbars,
};

function merged(part: 'en' | 'zh' | 'defaults'): Words {
  const all: Words = {};
  for (const [file, words] of Object.entries(wordFiles))
    for (const [key, value] of Object.entries(words[part])) {
      if (key in all) throw new Error(`${file}: ${key} is described twice`);
      all[key] = value;
    }
  return all;
}

export const apiWords = {
  en: merged('en'),
  zh: merged('zh'),
  defaults: merged('defaults'),
};

/** Has the fields of another type, which describes them. */
const describedBy: Record<string, string> = {
  EditorMessagesOverride: 'EditorMessages',
  BlockEditor: 'Editor',
};

/** The most exact words first: this entry, the type it comes from, any. */
function memberKeys(owner: string, { name, from }: ApiMember): string[] {
  return [
    `${owner}.${name}`,
    ...(describedBy[owner] ? [`${describedBy[owner]}.${name}`] : []),
    ...(from ? [`${from}.${name}`] : []),
    `*.${name}`,
  ];
}

const first = (words: Words, keys: string[]) =>
  keys.map((key) => words[key]).find((value) => value !== undefined);

/** The comment in the source is the English text unless the site has its own. */
export function entryText(entry: ApiEntry, locale: Locale) {
  return locale === 'en'
    ? (apiWords.en[entry.name] ?? entry.text)
    : apiWords.zh[entry.name];
}

export function memberDescription(
  entry: ApiEntry,
  member: ApiMember,
  locale: Locale
) {
  const [own, ...others] = memberKeys(entry.name, member);
  return locale === 'en'
    ? (apiWords.en[own] ?? member.text ?? first(apiWords.en, others))
    : first(apiWords.zh, [own, ...others]);
}

/** An empty string means that nothing happens without it. */
export function memberDefault(entry: ApiEntry, member: ApiMember) {
  return (
    first(apiWords.defaults, memberKeys(entry.name, member)) ?? member.default
  );
}

/** Keys that describe something, so a leftover one can be found. */
export function usedKeys(entries: ApiEntry[]): Set<string> {
  return new Set(
    entries.flatMap((entry) => [
      entry.name,
      ...(entry.members ?? []).flatMap((member) =>
        memberKeys(entry.name, member)
      ),
    ])
  );
}
