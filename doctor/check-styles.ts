import { join } from 'node:path';
import { checkPageRules, checkSharedNames } from './check-rules.ts';
import { checkTailwindRuns } from './check-tailwind.ts';
import { findColorOverrides, withoutStarterColors } from './color-overrides.ts';
import { lineAt, parseCss } from './css.ts';
import type { SourceFile } from './modules.ts';
import type { Problem } from './problem.ts';
import { findInstalled, type Project, readText, shortPath } from './project.ts';
import { checkStarterStyles } from './starter-styles.ts';
import { type StyleRole, withStyleImports } from './style-imports.ts';
import {
  readStyles,
  type StyleImport,
  type StyleSheet,
  type Styles,
  styleRole,
} from './styles.ts';

const lines: Record<StyleRole, string> = {
  tailwind: '@import "tailwindcss";',
  heroui: '@import "@heroui/styles";',
  editor: '@import "heroui-editor/styles.css";',
};

function importLine({ file, start }: StyleImport) {
  return lineAt(readText(file), start);
}

function rolesOf(sheet: StyleSheet) {
  return new Set(sheet.imports.map(({ path }) => styleRole(path)));
}

/** The stylesheet that already has most of the three imports. */
function mainSheet(sheets: readonly StyleSheet[]) {
  const score = (sheet: StyleSheet) => {
    const roles = rolesOf(sheet);
    return (
      (roles.has('editor') || roles.has('reader') ? 4 : 0) +
      (roles.has('heroui') ? 2 : 0) +
      (roles.has('tailwind') ? 1 : 0)
    );
  };
  return [...sheets].sort((a, b) => score(b) - score(a))[0];
}

/** `@heroui/styles` imports Tailwind CSS itself, so one line may be enough. */
function herouiBringsTailwind({ directory }: Project) {
  const heroui = findInstalled(directory, '@heroui/styles');
  const css = heroui && readText(join(heroui.directory, 'dist/index.css'));
  return parseCss(css ?? '').imports.some(({ path }) => path === 'tailwindcss');
}

function checkImports(
  sheet: StyleSheet,
  readerOnly: boolean,
  bringsTailwind: boolean
): Problem[] {
  const roles = rolesOf(sheet);
  const missing = (['tailwind', 'heroui', 'editor'] as const).filter(
    (role) =>
      !roles.has(role) &&
      !(role === 'tailwind' && roles.has('heroui') && bringsTailwind) &&
      !(role === 'editor' && readerOnly && roles.has('reader'))
  );
  const own = sheet.imports.filter(({ file }) => file === sheet.file);
  const together = own.length === sheet.imports.length;
  const repair = together ? withStyleImports : undefined;
  if (missing.length) {
    if (sheet.unknown.length) return [];
    return [
      {
        id: 'styles-missing',
        severity: 'error',
        file: sheet.file,
        line: own[0] ? importLine(own[0]) : 1,
        values: { lines: missing.map((role) => lines[role]).join('\n') },
        repair,
      },
    ];
  }
  const position = (role: StyleRole) =>
    sheet.imports.findIndex(({ path }) => styleRole(path) === role);
  const editor = sheet.imports[position('editor')];
  const heroui = sheet.imports[position('heroui')];
  const wrong =
    editor && position('heroui') > position('editor')
      ? editor
      : position('tailwind') > position('heroui')
        ? heroui
        : undefined;
  if (!wrong) return [];
  return [
    {
      id: 'styles-order',
      // Pixel for pixel the same in a plain app; see the message.
      severity: 'warning',
      file: wrong.file,
      line: importLine(wrong),
      values: { lines: Object.values(lines).join('\n') },
      repair,
    },
  ];
}

/** No page loads the editor's stylesheet: say where it is instead. */
function checkLoaded(project: Project, styles: Styles): Problem[] {
  const inScript = styles.inScripts.find(
    ({ path }) => styleRole(path) === 'editor'
  );
  if (inScript)
    return [
      {
        id: 'styles-in-script',
        severity: 'error',
        file: inScript.file,
        line: inScript.line,
        values: { lines: Object.values(lines).join('\n') },
      },
    ];
  const unused = styles.unused.find((sheet) => rolesOf(sheet).has('editor'));
  if (unused)
    return [
      {
        id: 'styles-not-loaded',
        severity: 'error',
        file: unused.file,
        line: 1,
        values: { path: shortPath(project.directory, unused.file) },
      },
    ];
  return [];
}

function checkPrefix(sheet: StyleSheet): Problem[] {
  const found = sheet.imports.find(
    ({ path, options }) =>
      styleRole(path) === 'tailwind' && /\bprefix\(/.test(options)
  );
  if (!found) return [];
  return [
    {
      id: 'styles-prefix',
      severity: 'error',
      file: found.file,
      line: importLine(found),
      values: { option: found.options.match(/prefix\([^)]*\)/)?.[0] ?? '' },
    },
  ];
}

function checkColors(file: string, darkClasses: boolean): Problem[] {
  const found = findColorOverrides(readText(file));
  const [first] = found;
  if (!first) return [];
  const certain = !darkClasses && found.every(({ starter }) => starter);
  return [
    {
      id: 'colors-overridden',
      severity: 'error',
      file,
      line: first.line,
      values: { names: found.map(({ name }) => name).join(', ') },
      repair: certain ? withoutStarterColors : undefined,
    },
  ];
}

function onlyReads(sources: readonly SourceFile[]) {
  const used = sources.flatMap(({ imports }) =>
    imports.filter(({ path }) => /^heroui-editor(\/|$)/.test(path))
  );
  return (
    used.length > 0 &&
    used.every(({ path }) => /^heroui-editor\/(reader|migrate)/.test(path))
  );
}

export function checkStyles(
  project: Project,
  sources: readonly SourceFile[]
): Problem[] {
  const styles = readStyles(project, sources);
  const main = mainSheet(styles.loaded);
  const roles = main ? rolesOf(main) : new Set();
  const found =
    roles.has('editor') || roles.has('reader')
      ? []
      : checkLoaded(project, styles);
  const contents = checkContents(styles, sources);
  // Replacing a starter's file brings the imports too.
  const starter = contents.some(({ id }) => id === 'starter-styles');
  const imports =
    found.length || !main || starter
      ? found
      : checkImports(main, onlyReads(sources), herouiBringsTailwind(project));
  return [
    ...checkTailwindRuns(project),
    ...imports,
    ...(main ? checkPrefix(main) : []),
    ...contents,
  ];
}

/** What the project's own rules do to the editor. */
function checkContents(styles: Styles, sources: readonly SourceFile[]) {
  const files = [...new Set(styles.loaded.flatMap((sheet) => sheet.files))];
  const [only = ''] = files;
  // Other stylesheets may build on the starter's, so then it has to stay.
  const starter = files.length === 1 ? checkStarterStyles(only) : [];
  if (starter.length) return starter;
  const layered = new Set(styles.loaded.flatMap((sheet) => sheet.layered));
  const darkClasses = sources.some(({ file }) =>
    /[\s"'`]dark:[\w[-]/.test(readText(file))
  );
  return files.flatMap((file) => [
    ...checkColors(file, darkClasses),
    ...checkSharedNames(file),
    ...(layered.has(file) ? [] : checkPageRules(file)),
  ]);
}
