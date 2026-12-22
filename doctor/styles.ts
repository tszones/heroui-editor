import { type CssImport, parseCss } from './css.ts';
import { packageOf, resolveImport, type SourceFile } from './modules.ts';
import { type Project, readText } from './project.ts';

/** One `@import` of a package, in the order the browser would apply it. */
export type StyleImport = CssImport & { file: string };
export type StyleSheet = {
  /** The file a page or script loads. */
  file: string;
  imports: StyleImport[];
  /** Every project file behind it, itself included. */
  files: string[];
  /** Those of them that end up in a cascade layer. */
  layered: string[];
  /** Imports this could not follow, so nothing may be called missing. */
  unknown: string[];
};
export type Styles = {
  loaded: StyleSheet[];
  /** Stylesheets that no page or script loads. */
  unused: StyleSheet[];
  /** Package styles that a script imports instead of a stylesheet. */
  inScripts: { path: string; file: string; line: number }[];
};

const packages = /^(tailwindcss|@heroui\/styles|heroui-editor)(\/|$)/;

/** Which of the three required styles an import brings in. */
export function styleRole(path: string) {
  const { name, file } = packageOf(path);
  if (name === 'tailwindcss') return 'tailwind';
  if (name === '@heroui/styles') return 'heroui';
  if (name === 'heroui-editor')
    return file === 'reader.css' ? 'reader' : 'editor';
}

export function readStyleSheet(project: Project, start: string): StyleSheet {
  const sheet: StyleSheet = {
    file: start,
    imports: [],
    files: [],
    layered: [],
    unknown: [],
  };
  const visit = (file: string, layered: boolean) => {
    if (sheet.files.includes(file)) return;
    sheet.files.push(file);
    if (layered) sheet.layered.push(file);
    for (const found of parseCss(readText(file)).imports) {
      if (packages.test(found.path)) {
        sheet.imports.push({ ...found, file });
        continue;
      }
      if (/^(https?:)?\/\//.test(found.path)) continue;
      // CSS allows `@import "base.css"` for a file next to this one.
      const next =
        resolveImport(project, file, found.path) ??
        resolveImport(project, file, `./${found.path}`);
      if (next) visit(next, layered || /\blayer\b/.test(found.options));
      else sheet.unknown.push(found.path);
    }
  };
  visit(start, false);
  return sheet;
}

export function readStyles(
  project: Project,
  scripts: readonly SourceFile[]
): Styles {
  const loaded = new Map<string, StyleSheet>();
  const inScripts: Styles['inScripts'] = [];
  for (const { file, imports } of scripts)
    for (const { path, line } of imports) {
      if (!/\.css(\?|$)/.test(path) && !packages.test(path)) continue;
      if (packages.test(path)) {
        if (/\.css$/.test(path) || path === '@heroui/styles')
          inScripts.push({ path, file, line });
        continue;
      }
      const target = resolveImport(project, file, path);
      if (target?.endsWith('.css') && !loaded.has(target))
        loaded.set(target, readStyleSheet(project, target));
    }
  const reached = new Set([...loaded.values()].flatMap(({ files }) => files));
  const unused = project.files
    .filter((file) => file.endsWith('.css') && !reached.has(file))
    .map((file) => readStyleSheet(project, file));
  return { loaded: [...loaded.values()], unused, inScripts };
}
