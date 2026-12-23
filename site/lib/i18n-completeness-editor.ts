import { stat } from 'node:fs/promises';
import { join } from 'node:path';

import { blockSpecs } from '../../src/block-registry.ts';
import { defaultEditorMessages } from '../../src/editor-messages.tsx';
import { emojiItems } from '../../src/emoji-data.ts';
import { slashItems } from '../../src/slash-menu-items.ts';
import { defaultLocale, type Locale, locales } from '../i18n/config.ts';
import {
  editorMessageSources,
  editorMessagesFor,
} from '../i18n/editor-messages.ts';
import {
  compareLocaleValues,
  type I18nIssue,
} from './i18n-completeness-compare.ts';
import {
  type EditorPackageLayout,
  editorIssuePath,
} from './i18n-completeness-paths.ts';

const EDITOR_DEFAULTS = 'src/editor-message-defaults.ts';
const EDITOR_INSERT = 'src/editor-message-insert.ts';
const EDITOR_INDEX = 'site/i18n/editor-messages.ts';

/** The English emoji names are in the emoji themselves. */
const english = {
  ...defaultEditorMessages,
  emojiNames: Object.fromEntries(emojiItems.map(({ id, name }) => [id, name])),
};

export async function checkEditorMessageCompleteness(
  layout: EditorPackageLayout
): Promise<I18nIssue[]> {
  return [
    ...checkEditorCoverage(layout),
    ...checkBlockLocales(layout),
    ...(await missingEditorMessageFiles(layout)),
  ];
}

function checkEditorCoverage(layout: EditorPackageLayout): I18nIssue[] {
  const issues: I18nIssue[] = [];
  for (const locale of locales) {
    if (locale === defaultLocale) continue;
    const override = editorMessagesFor(locale);
    const file = editorMessageFile(layout, locale);
    if (!override) {
      issues.push({
        file: editorIssuePath(layout, EDITOR_INDEX),
        key: locale,
        message: 'missing EditorMessages override',
      });
      continue;
    }
    const { locale: _tag, ...labels } = override;
    issues.push(
      ...compareLocaleValues({
        file,
        expected: english,
        actual: labels,
      })
    );
  }
  return issues;
}

function checkBlockLocales(layout: EditorPackageLayout): I18nIssue[] {
  const issues: I18nIssue[] = [];
  for (const item of slashItems) {
    if (!defaultEditorMessages.slash[item.id]?.trim())
      issues.push(missingAlias(layout, `slash.${item.id}`, 'slash alias'));
    if (hasWords(item.hint) && !hintAlias(item.id))
      issues.push(
        missingAlias(layout, `slashHints.${item.id}`, 'slash hint alias')
      );
    for (const locale of locales) {
      if (locale === defaultLocale) continue;
      issues.push(...localizedSlashIssues(layout, locale, item.id, item.hint));
    }
  }
  for (const spec of blockSpecs)
    issues.push(...localizedBlockIssues(layout, spec.id));
  return issues;
}

function localizedSlashIssues(
  layout: EditorPackageLayout,
  locale: Locale,
  id: string,
  hint: string
): I18nIssue[] {
  const file = editorMessageFile(layout, locale);
  const override = editorMessagesFor(locale);
  const issues: I18nIssue[] = [];
  if (!override?.slash?.[id]?.trim())
    issues.push({
      file,
      key: `slash.${id}`,
      message: 'missing localized slash label',
    });
  if (hasWords(hint) && !override?.slashHints?.[id]?.trim())
    issues.push({
      file,
      key: `slashHints.${id}`,
      message: 'missing localized slash hint',
    });
  return issues;
}

function localizedBlockIssues(
  layout: EditorPackageLayout,
  id: string
): I18nIssue[] {
  const issues: I18nIssue[] = [];
  const blocks = defaultEditorMessages.blocks as Record<
    string,
    string | undefined
  >;
  if (!blocks[id]?.trim())
    issues.push({
      file: editorIssuePath(layout, EDITOR_DEFAULTS),
      key: `blocks.${id}`,
      message: 'missing English block label',
    });
  for (const locale of locales) {
    if (locale === defaultLocale) continue;
    if (editorMessagesFor(locale)?.blocks?.[id]?.trim()) continue;
    issues.push({
      file: editorMessageFile(layout, locale),
      key: `blocks.${id}`,
      message: 'missing localized block label',
    });
  }
  return issues;
}

async function missingEditorMessageFiles(
  layout: EditorPackageLayout
): Promise<I18nIssue[]> {
  const issues: I18nIssue[] = [];
  for (const locale of locales) {
    if (locale === defaultLocale) continue;
    const rel = editorMessageSources[locale];
    if (!rel) {
      issues.push({
        file: editorIssuePath(layout, EDITOR_INDEX),
        key: locale,
        message: 'missing EditorMessages source file',
      });
      continue;
    }
    if (!(await pathExists(join(layout.packageRoot, rel))))
      issues.push({
        file: editorIssuePath(layout, rel),
        key: locale,
        message: 'missing EditorMessages file',
      });
  }
  return issues;
}

function editorMessageFile(
  layout: EditorPackageLayout,
  locale: Locale
): string {
  return editorIssuePath(layout, editorMessageSources[locale] ?? EDITOR_INDEX);
}

function hintAlias(id: string): string | undefined {
  return defaultEditorMessages.slashHints[id]?.trim();
}

function missingAlias(
  layout: EditorPackageLayout,
  key: string,
  kind: string
): I18nIssue {
  return {
    file: editorIssuePath(layout, EDITOR_INSERT),
    key,
    message: `missing English ${kind}`,
  };
}

function hasWords(hint: string): boolean {
  return /[A-Za-z]/.test(hint);
}

async function pathExists(path: string): Promise<boolean> {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}
