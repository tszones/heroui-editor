import { readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import { defaultLocale, type Locale, locales } from '../i18n/config.ts';
import {
  compareLocaleValues,
  type I18nIssue,
  isLocaleRecord,
} from './i18n-completeness-compare.ts';
import { checkEditorMessageCompleteness } from './i18n-completeness-editor.ts';
import { checkExampleActionLiterals } from './i18n-completeness-examples.ts';
import {
  type EditorPackageLayout,
  editorIssuePath,
  MESSAGE_DIRECTORY,
  resolveEditorPackageLayout,
} from './i18n-completeness-paths.ts';

export type { I18nIssue } from './i18n-completeness-compare.ts';
export { compareLocaleValues } from './i18n-completeness-compare.ts';
export {
  type EditorPackageLayout,
  editorIssuePath,
  resolveEditorPackageLayout,
} from './i18n-completeness-paths.ts';

/**
 * Checks locales from site/i18n/config.ts against English catalogs and editor copy.
 * `root` may be the monorepo root or the editor package root.
 */
export async function checkEditorI18nCompleteness(
  root: string
): Promise<I18nIssue[]> {
  const layout = await resolveEditorPackageLayout(root);
  return [
    ...(await checkCatalogFiles(layout)),
    ...(await checkEditorMessageCompleteness(layout)),
    ...(await checkExampleActionLiterals(layout)),
  ];
}

async function checkCatalogFiles(
  layout: EditorPackageLayout
): Promise<I18nIssue[]> {
  const enFiles = await listTypeScript(
    join(layout.packageRoot, MESSAGE_DIRECTORY, 'en')
  );
  const issues: I18nIssue[] = [];
  for (const locale of locales) {
    if (locale === defaultLocale) continue;
    issues.push(...(await checkLocaleCatalog(layout, locale, enFiles)));
  }
  return issues;
}

async function checkLocaleCatalog(
  layout: EditorPackageLayout,
  locale: Locale,
  enFiles: string[]
): Promise<I18nIssue[]> {
  const relDir = `${MESSAGE_DIRECTORY}/${locale}`;
  const dir = join(layout.packageRoot, relDir);
  const displayDir = editorIssuePath(layout, relDir);
  if (!(await pathExists(dir))) {
    return [
      {
        file: displayDir,
        key: locale,
        message: 'missing locale message directory',
      },
    ];
  }
  const files = await listTypeScript(dir);
  const issues = fileSetIssues(displayDir, enFiles, files);
  for (const name of enFiles) {
    if (name === 'index.ts' || !files.includes(name)) continue;
    issues.push(...(await compareModule(layout, locale, name)));
  }
  return issues;
}

function fileSetIssues(
  relDir: string,
  enFiles: string[],
  files: string[]
): I18nIssue[] {
  const issues: I18nIssue[] = [];
  for (const name of enFiles) {
    if (files.includes(name)) continue;
    issues.push({
      file: `${relDir}/${name}`,
      key: name,
      message: 'missing message file',
    });
  }
  for (const name of files) {
    if (enFiles.includes(name)) continue;
    issues.push({
      file: `${relDir}/${name}`,
      key: name,
      message: 'unexpected message file',
    });
  }
  return issues;
}

async function compareModule(
  layout: EditorPackageLayout,
  locale: Locale,
  name: string
): Promise<I18nIssue[]> {
  const enMod = await importModule(
    join(layout.packageRoot, MESSAGE_DIRECTORY, 'en', name)
  );
  const locMod = await importModule(
    join(layout.packageRoot, MESSAGE_DIRECTORY, locale, name)
  );
  const file = editorIssuePath(
    layout,
    `${MESSAGE_DIRECTORY}/${locale}/${name}`
  );
  const issues: I18nIssue[] = [];
  for (const key of Object.keys(enMod)) {
    if (!isDataExport(enMod[key])) continue;
    issues.push(
      ...compareLocaleValues({
        file,
        key,
        expected: enMod[key],
        actual: locMod[key],
      })
    );
  }
  for (const key of Object.keys(locMod)) {
    if (!isDataExport(locMod[key]) || key in enMod) continue;
    issues.push({ file, key, message: 'unexpected export' });
  }
  return issues;
}

function isDataExport(value: unknown): boolean {
  return (
    typeof value === 'string' || Array.isArray(value) || isLocaleRecord(value)
  );
}

async function listTypeScript(dir: string): Promise<string[]> {
  const entries = await readdir(dir);
  return entries.filter((name) => name.endsWith('.ts')).sort();
}

async function pathExists(path: string): Promise<boolean> {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}

function importModule(path: string): Promise<Record<string, unknown>> {
  return import(pathToFileURL(path).href) as Promise<Record<string, unknown>>;
}
